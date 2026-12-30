package com.zmusic.app.data

import android.content.ContentUris
import android.content.Context
import android.os.Build
import android.os.Environment
import android.provider.MediaStore

/** Reads audio from MediaStore. Only reads: adding, renaming and deleting live in [TrackFiles]. */
class MediaStoreScanner(private val context: Context, private val laufey: LaufeyPicks) {

    private val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
    } else {
        MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
    }

    /** Before Android 10 there's only the whole path. */
    @Suppress("DEPRECATION")
    private val pathColumn =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) MediaStore.Audio.Media.RELATIVE_PATH else MediaStore.Audio.Media.DATA

    fun scan(): List<TrackEntity> = query(extraSelection = null, extraArgs = emptyArray())

    /** Reads one song again, for example after its file was renamed. Null if it is gone. */
    fun scanOne(mediaStoreId: Long): TrackEntity? =
        query("${MediaStore.Audio.Media._ID} = ?", arrayOf(mediaStoreId.toString())).firstOrNull()

    private fun query(extraSelection: String?, extraArgs: Array<String>): List<TrackEntity> {
        val projection = buildList {
            add(MediaStore.Audio.Media._ID)
            add(MediaStore.Audio.Media.TITLE)
            add(MediaStore.Audio.Media.ARTIST)
            add(MediaStore.Audio.Media.ALBUM)
            add(MediaStore.Audio.Media.ALBUM_ID)
            add(MediaStore.Audio.Media.TRACK)
            add(MediaStore.Audio.Media.DURATION)
            add(MediaStore.Audio.Media.DATE_ADDED)
            add(MediaStore.Audio.Media.SIZE)
            add(MediaStore.Audio.Media.MIME_TYPE)
            add(MediaStore.Audio.Media.DISPLAY_NAME)
            add(pathColumn)
        }.toTypedArray()

        val base = "${MediaStore.Audio.Media.IS_MUSIC} != 0 AND ${MediaStore.Audio.Media.DURATION} >= ?"
        val selection = if (extraSelection == null) base else "$base AND $extraSelection"
        val args = arrayOf(MIN_DURATION_MS.toString(), *extraArgs)
        val out = ArrayList<TrackEntity>()

        context.contentResolver.query(collection, projection, selection, args, null)?.use { c ->
            val idCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media._ID)
            val titleCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE)
            val artistCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST)
            val albumCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM)
            val albumIdCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID)
            val trackCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.TRACK)
            val durCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION)
            val addedCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_ADDED)
            val sizeCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE)
            val mimeCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.MIME_TYPE)
            val nameCol = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DISPLAY_NAME)
            val pathCol = c.getColumnIndexOrThrow(pathColumn)

            while (c.moveToNext()) {
                val id = c.getLong(idCol)
                val fileName = c.getString(nameCol)
                val path = c.getString(pathCol)
                // The file's name is what the app shows, so a renamed file shows its new name.
                val title = FileNames.titleFrom(fileName, cleanOr(c.getString(titleCol), "Unknown title"))
                val artist = cleanOr(c.getString(artistCol), UNKNOWN_ARTIST)
                val durationMs = c.getLong(durCol)
                // In a song you extracted, the artist is whichever channel it came from.
                val loose = artist == UNKNOWN_ARTIST || path.orEmpty().contains("$MUSIC_FOLDER/")
                out += TrackEntity(
                    mediaStoreId = id,
                    uri = ContentUris.withAppendedId(collection, id).toString(),
                    title = title,
                    artist = Laufey.artist(laufey.picks.value[id], loose, title, artist, durationMs),
                    album = cleanOr(c.getString(albumCol), "Unknown album"),
                    albumId = c.getLong(albumIdCol),
                    durationMs = durationMs,
                    dateAdded = c.getLong(addedCol),
                    sizeBytes = c.getLong(sizeCol),
                    mimeType = c.getString(mimeCol),
                    relativePath = path.takeIf { Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q },
                    fileName = fileName,
                    trackNumber = c.getInt(trackCol),
                )
            }
        }
        return out
    }

    private fun cleanOr(value: String?, fallback: String): String {
        val v = value?.trim()
        return if (v.isNullOrEmpty() || v == "<unknown>") fallback else v
    }

    private companion object {
        const val UNKNOWN_ARTIST = "Unknown artist"
        val MUSIC_FOLDER = "${Environment.DIRECTORY_MUSIC}/${TrackFiles.FOLDER}"
        const val MIN_DURATION_MS = 10_000L
    }
}
