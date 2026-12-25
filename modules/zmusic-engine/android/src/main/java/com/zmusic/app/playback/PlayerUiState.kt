package com.zmusic.app.playback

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
    /** What plays after this song, following shuffle and repeat. */
    val nextId: String? = null,
)
