package com.zmusic.app.spotify

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import com.spotify.android.appremote.api.ConnectionParams
import com.spotify.android.appremote.api.Connector
import com.spotify.android.appremote.api.PlayerApi
import com.spotify.android.appremote.api.SpotifyAppRemote
import com.spotify.android.appremote.api.error.CouldNotFindSpotifyApp
import com.spotify.android.appremote.api.error.NotLoggedInException
import com.spotify.android.appremote.api.error.OfflineModeException
import com.spotify.android.appremote.api.error.UserNotAuthorizedException
import com.spotify.protocol.client.CallResult
import com.spotify.protocol.types.Empty
import com.spotify.protocol.types.PlayerState
import com.zmusic.app.debug.BugLog
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.security.MessageDigest
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout

/**
 * Plays Spotify songs through the Spotify app on this phone. Spotify offers no way to play them
 * inside another app, so this only sends commands and listens to what the Spotify app does.
 */
class SpotifyModule : Module() {
    private val context: Context get() = requireNotNull(appContext.reactContext) { "No Android context" }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    /** Two taps in a row share one connection. */
    private val connecting = Mutex()
    private var remote: SpotifyAppRemote? = null
    private var app: Pair<String, String>? = null

    /** The connection was up when the user left, so it comes back when they do. */
    private var resumes = false

    override fun definition() = ModuleDefinition {
        Name("ZmusicSpotify")
        Events("player")

        Constant("packageName") { context.packageName }
        // Spotify checks both against the app registered on its site before it takes commands.
        Constant("fingerprint") { fingerprint() }
        Function("isInstalled") { SpotifyAppRemote.isSpotifyInstalled(context) }

        Function("setApp") { clientId: String, redirectUri: String -> app = clientId to redirectUri }
        // Picks up what already plays. It never asks for anything, so a failure stays quiet.
        Function("watch") { scope.launch { runCatching { connect(ask = false) } } }
        AsyncFunction("play") Coroutine { uri: String, index: Int? ->
            call { if (index == null) it.play(uri) else it.skipToIndex(uri, index) }
        }
        AsyncFunction("pause") Coroutine { -> call { it.pause() } }
        AsyncFunction("resume") Coroutine { -> call { it.resume() } }
        AsyncFunction("next") Coroutine { -> call { it.skipNext() } }
        AsyncFunction("previous") Coroutine { -> call { it.skipPrevious() } }
        AsyncFunction("seek") Coroutine { ms: Double -> call { it.seekTo(ms.toLong()) } }
        Function("forget") {
            scope.launch {
                disconnect()
                app = null
                sendEvent("player", mapOf("value" to null))
            }
        }

        Function("copy") { text: String ->
            context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Zmusic", text))
        }

        // Spotify asks apps to hold the connection only while they are on screen. The music plays on.
        OnActivityEntersBackground { resumes = remote != null; disconnect() }
        OnActivityEntersForeground { if (resumes) scope.launch { runCatching { connect(ask = false) } } }
        OnDestroy { disconnect(); scope.cancel() }
    }

    private suspend fun call(command: (PlayerApi) -> CallResult<Empty>): Unit = withContext(Dispatchers.Main) {
        try {
            val api = connect(ask = true).playerApi
            withTimeout(COMMAND_MS) {
                suspendCancellableCoroutine<Unit> { answer ->
                    command(api)
                        .setResultCallback { if (answer.isActive) answer.resume(Unit) }
                        .setErrorCallback { if (answer.isActive) answer.resumeWithException(it) }
                }
            }
        } catch (e: TimeoutCancellationException) {
            throw failure(e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Throwable) {
            throw failure(e)
        }
    }

    /** With [ask], the Spotify app may open to let the user allow Zmusic. */
    private suspend fun connect(ask: Boolean): SpotifyAppRemote = connecting.withLock {
        remote?.takeIf { it.isConnected }?.let { return it }
        val (clientId, redirectUri) = requireNotNull(app) { "No Spotify account" }
        val params = ConnectionParams.Builder(clientId).setRedirectUri(redirectUri).showAuthView(ask).build()
        withTimeout(CONNECT_MS) {
            suspendCancellableCoroutine { answer ->
                SpotifyAppRemote.connect(context, params, object : Connector.ConnectionListener {
                    override fun onConnected(connected: SpotifyAppRemote) {
                        if (!answer.isActive) return SpotifyAppRemote.disconnect(connected)
                        remote = connected
                        // A song can still come in after Zmusic hung up.
                        connected.playerApi.subscribeToPlayerState().setEventCallback { if (remote === connected) send(it) }
                        answer.resume(connected)
                    }

                    // Spotify also calls this when a working connection ends.
                    override fun onFailure(error: Throwable) {
                        if (answer.isActive) return answer.resumeWithException(error)
                        remote = null
                        sendEvent("player", mapOf("value" to null))
                    }
                })
            }
        }
    }

    private fun disconnect() {
        remote?.let(SpotifyAppRemote::disconnect)
        remote = null
    }

    private fun send(state: PlayerState) {
        val track = state.track
        sendEvent(
            "player",
            mapOf(
                "value" to track?.let {
                    mapOf(
                        "uri" to it.uri,
                        "title" to it.name,
                        "artist" to it.artists.orEmpty().mapNotNull { artist -> artist.name }.joinToString(),
                        "album" to it.album?.name,
                        "image" to it.imageUri?.raw,
                        "durationMs" to it.duration,
                        "isPlaying" to !state.isPaused,
                        "positionMs" to state.playbackPosition,
                        "at" to System.currentTimeMillis(),
                        "canNext" to state.playbackRestrictions.canSkipNext,
                        "canPrevious" to state.playbackRestrictions.canSkipPrev,
                        "canSeek" to state.playbackRestrictions.canSeek,
                    )
                },
            ),
        )
    }

    private fun failure(e: Throwable): CodedException {
        val code = when (e) {
            is CouldNotFindSpotifyApp -> "NOT_INSTALLED"
            is NotLoggedInException -> "NOT_LOGGED_IN"
            is UserNotAuthorizedException -> "NOT_ALLOWED"
            is OfflineModeException -> "OFFLINE"
            is TimeoutCancellationException -> "NO_ANSWER"
            else -> "FAILED"
        }
        BugLog.w("Spotify", "The Spotify app refused a command ($code)", e)
        return CodedException(code, e.message, e)
    }

    /** The SHA-1 of the certificate this build is signed with, the way Spotify's site wants it. */
    private fun fingerprint(): String {
        val signers = if (Build.VERSION.SDK_INT >= 28) {
            context.packageManager
                .getPackageInfo(context.packageName, PackageManager.GET_SIGNING_CERTIFICATES)
                .signingInfo?.apkContentsSigners
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_SIGNATURES).signatures
        }
        val certificate = signers?.firstOrNull() ?: return ""
        return MessageDigest.getInstance("SHA-1").digest(certificate.toByteArray())
            .joinToString(":") { "%02X".format(it) }
    }

    private companion object {
        /** Long, because the user may be reading Spotify's permission screen. */
        const val CONNECT_MS = 60_000L
        const val COMMAND_MS = 10_000L
    }
}
