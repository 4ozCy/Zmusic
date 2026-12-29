package com.zmusic.app.extract

import android.webkit.MimeTypeMap
import com.zmusic.app.data.FileNames
import com.zmusic.app.data.LibraryRepository
import com.zmusic.app.debug.BugLog
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

sealed interface ExtractState {
    data object Idle : ExtractState

    /** [progress] is 0..1, or -1 while the server works on it. */
    data class Working(val progress: Float) : ExtractState

    data class Done(val mediaStoreId: Long, val fileName: String) : ExtractState

    data class Failed(val message: String) : ExtractState
}

/**
 * Asks the zpull API for the audio behind a YouTube or SoundCloud link and saves it in Music/Zmusic.
 *
 * shortcut: runs in the app's process, so Android may stop it while Zmusic is in the background.
 * Move it into a foreground service if long videos get lost that way.
 */
class Extractor(private val repository: LibraryRepository) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var job: Job? = null

    @Volatile
    private var connection: HttpURLConnection? = null

    private val _state = MutableStateFlow<ExtractState>(ExtractState.Idle)
    val state: StateFlow<ExtractState> = _state.asStateFlow()

    fun start(link: String, cover: Boolean) {
        if (job?.isActive == true) return
        _state.value = ExtractState.Working(-1f)
        job = scope.launch {
            val result = try {
                withContext(Dispatchers.IO) { download(link, cover) }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Refused) {
                BugLog.w("Extract", "No audio: ${e.message}")
                ExtractState.Failed(e.message)
            } catch (e: IOException) {
                BugLog.w("Extract", "Download failed", e)
                ExtractState.Failed("The download didn't finish. Check your connection and free space, then try again.")
            } catch (e: Exception) {
                BugLog.e("Extract", "Saving failed", e)
                ExtractState.Failed("Zmusic couldn't save the file. The bug log in Settings has the details.")
            }
            // Stopped, and only the closed connection noticed.
            ensureActive()
            _state.value = result
        }
    }

    /** Stops a download, or clears the result of the last one. */
    fun clear() {
        job?.cancel()
        job = null
        // Ends a read that waits for the server.
        connection?.let { scope.launch(Dispatchers.IO) { it.disconnect() } }
        _state.value = ExtractState.Idle
    }

    private suspend fun download(link: String, cover: Boolean): ExtractState {
        val query = "url=${URLEncoder.encode(link, "UTF-8")}" + if (cover) "&cover=1" else ""
        val conn = (URL("$API?$query").openConnection() as HttpURLConnection).apply {
            connectTimeout = 15_000
            // The server answers once it has the whole song. Cloudflare stops waiting for it after 100 seconds.
            readTimeout = 120_000
            setRequestProperty("User-Agent", "Zmusic-Android")
        }
        connection = conn
        try {
            val code = conn.responseCode
            val name = FileNames.fromHeader(conn.getHeaderField("Content-Disposition"))
            // No file name: the host answers 200 with a web page when the API is down or fails on a link.
            if (code != HttpURLConnection.HTTP_OK || name == null) throw Refused(reason(conn))
            val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(FileNames.extension(name).lowercase())
                ?: conn.contentType.orEmpty().substringBefore(';').trim()
            val (id, saved) = repository.add(name, mime) { out ->
                conn.inputStream.use { copy(it, out, conn.contentLengthLong) }
            }
            return ExtractState.Done(id, saved)
        } finally {
            if (connection === conn) connection = null
            conn.disconnect()
        }
    }

    private suspend fun copy(input: InputStream, out: OutputStream, total: Long) {
        val buf = ByteArray(64 * 1024)
        var done = 0L
        var shown = -1
        while (true) {
            currentCoroutineContext().ensureActive()
            val n = input.read(buf)
            if (n < 0) break
            out.write(buf, 0, n)
            done += n
            val pct = if (total > 0) (done * 100 / total).toInt() else -1
            if (pct == shown) continue
            shown = pct
            // On the main thread, where clear() runs, so it can't overwrite what that sets.
            withContext(Dispatchers.Main) { _state.value = ExtractState.Working(pct / 100f) }
        }
    }

    /** The API explains itself as {"error": "..."}. */
    private fun reason(conn: HttpURLConnection): String {
        val said = runCatching {
            JSONObject(conn.errorStream.bufferedReader().use { it.readText() }).optString("error")
        }.getOrNull()
        return when {
            said.isNullOrBlank() -> "The server couldn't get this one. Check the link, or try again later."
            said.startsWith("url must be") -> "That isn't a YouTube or SoundCloud link."
            else -> said.take(200)
        }
    }

    private class Refused(override val message: String) : Exception()

    private companion object {
        const val API = "https://zpull-api-ver-0-0-0-1.wispbyte.app/audio"
    }
}
