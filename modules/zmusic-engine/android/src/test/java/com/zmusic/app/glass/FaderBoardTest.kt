package com.zmusic.app.glass

import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Test

class FaderBoardTest {
    private fun stroke(fromX: Float, fromY: Float, x: Float, y: Float) = buildList {
        eachBand(fromX, fromY, x, y, width = 100f, bands = 10) { band, at -> add(band to at.roundToInt()) }
    }

    @Test
    fun `a fast stroke sets the faders it jumped over`() {
        assertEquals(listOf(1 to 10, 2 to 20, 3 to 33), stroke(5f, 0f, 38f, 33f))
        assertEquals(listOf(2 to 20, 1 to 10, 0 to 0), stroke(35f, 30f, 5f, 0f))
    }

    @Test
    fun `a finger beside the board sets its last fader`() {
        assertEquals(listOf(9 to 7), stroke(95f, 5f, 140f, 7f))
        assertEquals(listOf(0 to 7), stroke(-20f, 5f, -30f, 7f))
    }

    @Test
    fun `height becomes half decibels and stops at the ends`() {
        assertEquals(12f, decibelsAt(-50f, highest = 0f, lowest = 240f))
        assertEquals(0f, decibelsAt(121f, highest = 0f, lowest = 240f))
        assertEquals(-3.5f, decibelsAt(155f, highest = 0f, lowest = 240f))
        assertEquals(-12f, decibelsAt(900f, highest = 0f, lowest = 240f))
    }
}
