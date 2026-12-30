package com.zmusic.app

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.IntentSender
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.zmusic.app.data.FileChange
import com.zmusic.app.data.FileNames
import com.zmusic.app.data.Laufey
import com.zmusic.app.data.TrackEntity
import com.zmusic.app.debug.BugLog
import com.zmusic.app.extract.ExtractState
import com.zmusic.app.playback.SleepTimer
import com.zmusic.app.playback.eq.EQ_BAND_COUNT
import com.zmusic.app.playback.eq.EqPreset
import com.zmusic.app.playback.eq.EqSettings
import com.zmusic.app.playback.eq.eqBandLabel
import com.zmusic.app.update.AppRelease
import com.zmusic.app.update.UpdateState
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import java.util.concurrent.ConcurrentHashMap
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * What the React Native screens see of the player, the library, the equalizer and the updater.
 *
 * Everything that changes is an event carrying `{ value }`. The current value is sent as soon as
 * JS starts listening and again on each change (see [state]), so a screen never has to ask first.
 * Commands run on the main thread, where the player and the stores expect to be called.
 */
class ZmusicEngineModule : Module() {
    private val container get() = AppContainer.instance
    private val context: Context get() = requireNotNull(appContext.reactContext) { "No Android context" }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val observers = ConcurrentHashMap<String, Job>()

    /** The songs JS was last given, by id. Commands name songs by id and are resolved here. */
    @Volatile
    private var tracks: Map<String, TrackEntity> = emptyMap()

    /** The answer to Android's own "allow this change?" dialog, while one is open. */
    private var approval: CompletableDeferred<Boolean>? = null

    private var installScreens: Job? = null

    private val looks get() = context.getSharedPreferences("zmusic_look", Context.MODE_PRIVATE)

    /** Android's "install unknown apps" screen is open, and an update should start if it is allowed. */
    private var updateAfterPermission = false

    override fun definition() = ModuleDefinition {
        Name("ZmusicEngine")

        Events("tracks", "scan", "player", "sleepTimer", "volumeShortcuts", "equalizer", "update", "extraction", "bugLog")

        state("tracks") {
            combine(container.repository.observeAll(), container.laufey.picks) { list, picks ->
                tracks = list.associateBy { it.mediaStoreId.toString() }
                list.map { trackMap(it, picks[it.mediaStoreId]) }
            }
                .flowOn(Dispatchers.Default)
        }
        state("scan") {
            combine(container.repository.scanning, container.repository.scanError) { scanning, error ->
                mapOf("scanning" to scanning, "error" to error)
            }
        }
        state("player") { playerFlow() }
        state("sleepTimer") { container.player.sleepTimer.map(::sleepTimerMap) }
        state("volumeShortcuts") { container.volumeShortcuts.enabled }
        state("equalizer") { container.equalizer.settings.map(::equalizerMap) }
        state("update") { container.updater.state.map(::updateMap) }
        state("extraction") { container.extractor.state.map(::extractionMap) }
        state("bugLog") { BugLog.entries.map { list -> list.map(::logMap) } }

        Constant("eqBands") { List(EQ_BAND_COUNT, ::eqBandLabel) }
        Constant("eqPresets") { EqPreset.entries.map { mapOf("label" to it.label, "gainsDb" to it.gainsDb) } }

        // JS calls this when the app opens and each time it comes back to the front.
        command("wake") {
            if (canReadMusic()) scope.launch { container.repository.refresh() }
            if (updateAfterPermission) {
                updateAfterPermission = false
                if (container.updater.canInstall()) container.updater.install()
            }
            container.updater.checkIfDue()
            showInstallScreens()
        }
        command("rescan") { container.repository.refresh(force = true) }

        Function("play") { ids: List<String>, start: Int, shuffle: Boolean ->
            main {
                val songs = ids.mapNotNull { tracks[it] }
                // A song deleted a moment ago shifts the ones after it, so find the start by id.
                val at = songs.indexOfFirst { it.mediaStoreId.toString() == ids.getOrNull(start) }
                container.player.setShuffle(shuffle)
                container.player.playQueue(songs, at)
            }
        }
        command("togglePlay") { container.player.togglePlayPause() }
        command("next") { container.player.next() }
        command("previous") { container.player.previous() }
        command("toggleShuffle") { container.player.toggleShuffle() }
        command("cycleRepeat") { container.player.cycleRepeat() }
        Function("seek") { ms: Double -> main { container.player.seekTo(ms.toLong()) } }
        Function("skipTo") { index: Int -> main { container.player.skipTo(index) } }
        Function("removeFromQueue") { index: Int, id: String ->
            main {
                // The queue may have moved on since JS drew the row.
                if (container.player.state.value.queue.getOrNull(index) == id) container.player.removeAt(index)
            }
        }
        Function("playNext") { id: String -> main { tracks[id]?.let(container.player::playNext) } }
        Function("addToQueue") { id: String -> main { tracks[id]?.let(container.player::addToQueue) } }
        AsyncFunction("getPosition") Coroutine { -> withContext(Dispatchers.Main) { container.player.positionMs } }
        AsyncFunction("getQueue") Coroutine { -> withContext(Dispatchers.Main) { container.player.state.value.queue } }

        Function("sleepIn") { minutes: Int -> main { container.player.sleepIn(minutes) } }
        command("sleepAtEndOfSong") { container.player.sleepAtEndOfSong() }
        command("cancelSleepTimer") { container.player.cancelSleepTimer() }
        // How the app looks and how the library is sorted. Only JS knows what the names mean, and it
        // needs them for its first frame.
        Function("getLook") { -> looks.all }
        Function("setLook") { look: Map<String, String> ->
            looks.edit().apply { look.forEach(::putString) }.apply()
        }

        Function("setVolumeShortcuts") { on: Boolean -> main { container.volumeShortcuts.setEnabled(on) } }

        // Any edit switches the equalizer on, so moving a slider is always heard.
        Function("setEqEnabled") { on: Boolean -> equalize { it.copy(enabled = on) } }
        Function("setEqPreset") { label: String ->
            val preset = EqPreset.entries.first { it.label == label }
            equalize { it.copy(enabled = true, gainsDb = preset.gainsDb) }
        }
        Function("setEqBand") { band: Int, db: Float ->
            equalize { it.copy(enabled = true, gainsDb = it.gainsDb.mapIndexed { i, g -> if (i == band) db else g }) }
        }
        Function("setEqPreamp") { db: Float -> equalize { it.copy(enabled = true, preampDb = db) } }
        Function("setEqBass") { db: Float -> equalize { it.copy(enabled = true, bassDb = db) } }
        command("resetEq") { container.equalizer.update { EqSettings(enabled = it.enabled) } }

        Function("share") { id: String -> main { tracks[id]?.let(::share) } }
        Function("setLaufey") { id: String, hers: Boolean ->
            main { tracks[id]?.let { container.repository.setLaufey(it, hers) }?.let(container.player::updateTrack) }
        }
        Function("nameProblem") { input: String, fileName: String -> FileNames.problem(input, fileName) }
        AsyncFunction("rename") Coroutine { id: String, name: String ->
            changeFile(id) { track, approved ->
                val (change, fresh) = container.repository.rename(track, name, approved)
                if (change is FileChange.Done && fresh != null) container.player.updateTrack(fresh)
                change
            }
        }
        AsyncFunction("delete") Coroutine { id: String ->
            changeFile(id) { track, approved ->
                container.repository.delete(track, approved).also {
                    if (it is FileChange.Done) container.player.removeTrack(track.mediaStoreId)
                }
            }
        }

        command("installUpdate") { installUpdate() }
        command("cancelUpdate") { container.updater.cancelDownload() }
        command("postponeUpdate") { container.updater.later() }

        Function("extract") { link: String, cover: Boolean -> main { container.extractor.start(link, cover) } }
        command("clearExtraction") { container.extractor.clear() }

        command("clearBugLog") { BugLog.clear() }
        Function("copyBugLog") { levels: List<String> ->
            main {
                val text = BugLog.dump(BugLog.entries.value.filter { it.level.name in levels })
                context.getSystemService(ClipboardManager::class.java)
                    .setPrimaryClip(ClipData.newPlainText("Zmusic log", text))
            }
        }

        OnActivityResult { _, payload ->
            if (payload.requestCode == APPROVE_CHANGE) approval?.complete(payload.resultCode == Activity.RESULT_OK)
        }
        OnActivityEntersBackground { installScreens?.cancel() }
        OnDestroy { scope.cancel() }
    }

    private fun ModuleDefinitionBuilder.state(name: String, values: () -> Flow<Any?>) {
        OnStartObserving(name) {
            observers.put(name, scope.launch { values().collect { sendEvent(name, mapOf("value" to it)) } })?.cancel()
        }
        OnStopObserving(name) { observers.remove(name)?.cancel() }
    }

    private fun ModuleDefinitionBuilder.command(name: String, block: suspend () -> Unit) {
        Function(name) { main(block) }
    }

    private fun main(block: suspend () -> Unit) {
        scope.launch { block() }
    }

    private fun equalize(transform: (EqSettings) -> EqSettings) = main { container.equalizer.update(transform) }

    private fun canReadMusic(): Boolean {
        val permission =
            if (Build.VERSION.SDK_INT >= 33) Manifest.permission.READ_MEDIA_AUDIO else Manifest.permission.READ_EXTERNAL_STORAGE
        return ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED
    }

    /**
     * The player's state without the queue itself, which can hold thousands of ids. `queueVersion`
     * goes up when the queue changes, and the queue screen fetches it then.
     */
    private fun playerFlow(): Flow<Map<String, Any?>> = flow {
        var queue: List<String>? = null
        var version = 0
        combine(container.player.state, container.laufey.picks, ::Pair).collect { (s, picks) ->
            if (s.queue !== queue) {
                queue = s.queue
                version++
            }
            emit(
                mapOf(
                    "id" to s.mediaId,
                    "title" to s.title,
                    "artist" to s.artist,
                    "laufey" to Laufey.badge(picks[s.mediaId?.toLongOrNull()], s.title, s.artist),
                    "album" to s.album,
                    "isPlaying" to s.isPlaying,
                    "shuffle" to s.shuffle,
                    "repeatMode" to REPEAT_NAMES[s.repeatMode],
                    "durationMs" to s.durationMs,
                    "index" to s.currentIndex,
                    "upNext" to s.upNext.map { mapOf("index" to it.index, "id" to it.id) },
                    "queueLength" to s.queue.size,
                    "queueVersion" to version,
                ),
            )
        }
    }.distinctUntilChanged()

    private fun trackMap(t: TrackEntity, pick: Boolean?) = mapOf(
        "id" to t.mediaStoreId.toString(),
        "title" to t.title,
        "artist" to t.artist,
        "laufey" to Laufey.badge(pick, t.title, t.artist),
        "album" to t.album,
        "albumId" to t.albumId.toString(),
        "trackNumber" to t.trackNumber,
        "durationMs" to t.durationMs,
        "dateAdded" to t.dateAdded,
        "fileName" to t.fileName,
    )

    private fun sleepTimerMap(t: SleepTimer) = when (t) {
        SleepTimer.Off -> mapOf("kind" to "off")
        SleepTimer.EndOfSong -> mapOf("kind" to "endOfSong")
        // JS has no boot clock, so it gets the wall-clock time.
        is SleepTimer.At -> mapOf(
            "kind" to "at",
            "endsAt" to System.currentTimeMillis() + t.endsAtElapsedMs - SystemClock.elapsedRealtime(),
        )
    }

    private fun equalizerMap(s: EqSettings) = mapOf(
        "enabled" to s.enabled,
        "gainsDb" to s.gainsDb,
        "preampDb" to s.preampDb,
        "bassDb" to s.bassDb,
        "preset" to s.preset?.label,
    )

    private fun updateMap(s: UpdateState): Map<String, Any?> = when (s) {
        UpdateState.Idle -> mapOf("status" to "idle")
        is UpdateState.Available -> releaseMap("available", s.release)
        is UpdateState.Downloading -> releaseMap("downloading", s.release) + ("progress" to s.progress)
        is UpdateState.Installing -> releaseMap("installing", s.release)
        is UpdateState.Failed -> releaseMap("failed", s.release) + ("message" to s.message)
    }

    private fun releaseMap(status: String, r: AppRelease) = mapOf(
        "status" to status,
        "version" to r.versionName,
        "notes" to r.notes,
        "sizeBytes" to r.apkSize,
        "needsPermission" to !container.updater.canInstall(),
    )

    private fun extractionMap(s: ExtractState): Map<String, Any?> = when (s) {
        ExtractState.Idle -> mapOf("status" to "idle")
        is ExtractState.Working -> mapOf("status" to "working", "progress" to s.progress)
        is ExtractState.Done -> mapOf("status" to "done", "id" to s.mediaStoreId.toString(), "fileName" to s.fileName)
        is ExtractState.Failed -> mapOf("status" to "failed", "message" to s.message)
    }

    private fun logMap(e: BugLog.Entry) = mapOf(
        "id" to e.id,
        "timeMs" to e.timeMs,
        "level" to e.level.name,
        "source" to e.source,
        "message" to e.message,
        "detail" to e.detail,
    )

    /**
     * Runs a rename or delete, showing Android's own confirmation in between when it asks for one.
     * JS gets `done`, `cancelled` (the user said no) or `failed` with a sentence to show.
     */
    private suspend fun changeFile(
        id: String,
        change: suspend (track: TrackEntity, approved: Boolean) -> FileChange,
    ): Map<String, Any?> = withContext(Dispatchers.Main) {
        val track = tracks[id] ?: return@withContext failed("That song is no longer in the library.")
        try {
            var result = change(track, false)
            if (result is FileChange.NeedsApproval) {
                if (!askToApprove(result.request)) return@withContext mapOf("status" to "cancelled")
                result = change(track, true)
            }
            when (result) {
                is FileChange.Done -> mapOf("status" to "done", "fileName" to result.fileName)
                is FileChange.Failed -> failed(result.reason)
                is FileChange.NeedsPermission -> failed("Zmusic needs storage access to change files.")
                is FileChange.NeedsApproval -> failed("Android didn't allow the change.")
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            BugLog.e("Files", "Changing \"${track.title}\" failed", e)
            failed("Something went wrong. The bug log in Settings has the details.")
        }
    }

    private fun failed(message: String) = mapOf("status" to "failed", "message" to message)

    private suspend fun askToApprove(request: IntentSender): Boolean {
        val activity = appContext.currentActivity ?: return false
        approval?.complete(false)
        val answer = CompletableDeferred<Boolean>().also { approval = it }
        return try {
            activity.startIntentSenderForResult(request, APPROVE_CHANGE, null, 0, 0, 0)
            answer.await()
        } catch (e: IntentSender.SendIntentException) {
            BugLog.w("Files", "Could not show Android's confirmation", e)
            false
        }
    }

    /** Hands the song's file to another app (messages, Drive, Bluetooth) through the share sheet. */
    private fun share(track: TrackEntity) {
        val uri = Uri.parse(track.uri)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = track.mimeType ?: "audio/*"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_TITLE, track.title)
            clipData = ClipData.newRawUri(track.title, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        open(Intent.createChooser(send, "Share “${track.title}”"))
    }

    private fun installUpdate() {
        if (container.updater.canInstall()) return container.updater.install()
        val settings = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
        updateAfterPermission = open(settings)
        // No such screen on this phone: Android's install screen asks for the permission itself.
        if (!updateAfterPermission) container.updater.install()
    }

    /**
     * Android's "Update this app?" screen, started from the visible activity so the
     * background-start rules never swallow it.
     */
    private fun showInstallScreens() {
        if (installScreens?.isActive == true) return
        installScreens = scope.launch {
            container.updater.confirm.filterNotNull().collect {
                open(it)
                container.updater.onConfirmShown()
            }
        }
    }

    private fun open(intent: Intent): Boolean {
        val activity = appContext.currentActivity ?: return false
        return try {
            activity.startActivity(intent)
            true
        } catch (e: ActivityNotFoundException) {
            BugLog.w("App", "No app could open ${intent.action}", e)
            false
        }
    }

    private companion object {
        const val APPROVE_CHANGE = 4107

        /** Indexed by Player.REPEAT_MODE_OFF, ONE and ALL. */
        val REPEAT_NAMES = listOf("off", "one", "all")
    }
}
