package com.zmusic.app.data

import com.zmusic.app.debug.BugLog
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.OutputStream

class LibraryRepository(
    private val dao: TrackDao,
    private val scanner: MediaStoreScanner,
    private val files: TrackFiles,
    private val laufey: LaufeyPicks,
) {
    private val mutex = Mutex()
    private var lastScanAt = 0L

    private val _scanning = MutableStateFlow(false)
    val scanning: StateFlow<Boolean> = _scanning.asStateFlow()

    private val _scanError = MutableStateFlow<String?>(null)
    val scanError: StateFlow<String?> = _scanError.asStateFlow()

    fun observeAll(): Flow<List<TrackEntity>> = dao.observeAll()

    /** Saves a new song and scans, so it's in the library when this returns. See [TrackFiles.add]. */
    suspend fun add(name: String, mime: String, write: suspend (OutputStream) -> Unit): Pair<Long, String> {
        val saved = files.add(name, mime, write)
        BugLog.i("Library", "Added \"${saved.second}\"")
        refresh(force = true)
        return saved
    }

    /**
     * Deletes the song's file. On [FileChange.Done] the song leaves the library at once instead of
     * waiting for the next scan. Other results say what Android needs first.
     */
    suspend fun delete(track: TrackEntity, approved: Boolean): FileChange {
        val result = files.delete(track, approved)
        when (result) {
            is FileChange.Done -> {
                dao.markMissing(listOf(track.mediaStoreId))
                BugLog.i("Library", "Deleted \"${track.title}\"")
            }
            is FileChange.Failed -> BugLog.w("Library", "Could not delete \"${track.title}\": ${result.reason}")
            else -> Unit
        }
        return result
    }

    /**
     * Renames the song's file to [input] (extension kept). On [FileChange.Done] the song is read
     * back from MediaStore so its name in the app changes with the file. MediaStore can still be
     * a beat behind, so the name the rename reported wins over a stale row. Returns the fresh row
     * alongside, or null if the song can no longer be read.
     */
    suspend fun rename(track: TrackEntity, input: String, approved: Boolean): Pair<FileChange, TrackEntity?> {
        val result = files.rename(track, input, approved)
        if (result is FileChange.Failed) BugLog.w("Library", "Could not rename \"${track.title}\": ${result.reason}")
        if (result !is FileChange.Done) return result to null
        val scanned = withContext(Dispatchers.IO) { scanner.scanOne(track.mediaStoreId) }
        val named = result.fileName
        val fresh = when {
            // MediaStore hasn't caught up: keep the row but give it the name the file now has.
            scanned != null && named != null && scanned.fileName != named ->
                scanned.copy(fileName = named, title = FileNames.titleFrom(named, scanned.title))
            scanned != null -> scanned
            // The song is gone from MediaStore; don't drop the rename on the floor.
            named != null -> track.copy(fileName = named, title = FileNames.titleFrom(named, track.title))
            else -> null
        }
        if (fresh != null && fresh != track) dao.upsertAll(listOf(fresh))
        BugLog.i("Library", "Renamed \"${track.fileName}\" to \"${fresh?.fileName ?: named}\"")
        return result to fresh
    }

    /** Gives a song Laufey's badge and name, or takes them away. Returns the fresh row, or null if the song is gone. */
    suspend fun setLaufey(track: TrackEntity, hers: Boolean): TrackEntity? {
        laufey.set(track.mediaStoreId, hers)
        // After a scan that is running, which may have read the old choice.
        return mutex.withLock {
            withContext(Dispatchers.IO) { scanner.scanOne(track.mediaStoreId) }?.also { dao.upsertAll(listOf(it)) }
        }
    }

    /** Throttled unless [force]. Serialized so overlapping calls can't run two scans. */
    suspend fun refresh(force: Boolean = false) {
        if (!force && System.currentTimeMillis() - lastScanAt < STALE_AFTER_MS) return
        mutex.withLock {
            _scanning.value = true
            try {
                withContext(Dispatchers.IO) {
                    val found = scanner.scan()
                    BugLog.i("Library", "Scan found ${found.size} audio files")
                    // Only what changed is written. Any write makes Room run every query that
                    // watches the table again and hand each screen a fresh copy of the whole
                    // library, so a scan that finds nothing new should write nothing at all.
                    val stored = dao.all().associateBy { it.mediaStoreId }
                    val changed = found.filter { stored[it.mediaStoreId] != it }
                    if (changed.isNotEmpty()) dao.upsertAll(changed)
                    val foundIds = found.mapTo(HashSet()) { it.mediaStoreId }
                    stored.values
                        .filter { it.available && it.mediaStoreId !in foundIds }
                        .map { it.mediaStoreId }
                        .chunked(500)
                        .forEach { dao.markMissing(it) }
                }
                lastScanAt = System.currentTimeMillis()
                _scanError.value = null
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _scanError.value = e.message ?: "Library scan failed"
                BugLog.e("Library", "Scan failed: ${e.message ?: e.javaClass.simpleName}", e)
            } finally {
                _scanning.value = false
            }
        }
    }

    private companion object {
        const val STALE_AFTER_MS = 30_000L
    }
}
