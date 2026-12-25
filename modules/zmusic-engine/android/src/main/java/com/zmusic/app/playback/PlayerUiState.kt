package com.zmusic.app.playback

import androidx.media3.common.C
import androidx.media3.common.Player

data class PlayerUiState(
    val hasMedia: Boolean = false,
    val mediaId: String? = null,
    val title: String = "",
    val artist: String = "",
    val album: String = "",
    val isPlaying: Boolean = false,
    val shuffle: Boolean = false,
    val repeatMode: Int = Player.REPEAT_MODE_OFF,
    val durationMs: Long = 0L,
    /** MediaStore ids of the queued songs, in order. The same list object until the queue changes. */
    val queue: List<String> = emptyList(),
    val currentIndex: Int = -1,
    val upNext: List<UpNext> = emptyList(),
)

/** A song that plays after the current one, and where it is in the queue. */
data class UpNext(val index: Int, val id: String)

/** Up to [max] places after [start]. Ends with the queue, or when repeat brings it back round to [start]. */
fun follow(start: Int, max: Int, next: (Int) -> Int): List<Int> =
    generateSequence(start) { index -> next(index).takeIf { it != C.INDEX_UNSET && it != start } }.drop(1).take(max).toList()
