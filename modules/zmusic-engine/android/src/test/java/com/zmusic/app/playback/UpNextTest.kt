package com.zmusic.app.playback

import org.junit.Assert.assertEquals
import org.junit.Test

class UpNextTest {
    @Test
    fun `stops at the end of the queue`() {
        assertEquals(listOf(3, 4), follow(2, 6) { if (it < 4) it + 1 else -1 })
        assertEquals(emptyList<Int>(), follow(4, 6) { -1 })
    }

    @Test
    fun `with repeat, wraps round and leaves out the current song`() {
        assertEquals(listOf(4, 0, 1, 2), follow(3, 6) { (it + 1) % 5 })
        assertEquals(emptyList<Int>(), follow(0, 6) { 0 })
    }

    @Test
    fun `keeps to the limit`() {
        assertEquals(listOf(1, 2), follow(0, 2) { it + 1 })
    }
}
