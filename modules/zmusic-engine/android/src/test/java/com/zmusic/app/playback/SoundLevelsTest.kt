package com.zmusic.app.playback

import androidx.media3.common.C
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.sin
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SoundLevelsTest {
    private val second = 1_000_000_000L
    private val bands = FloatArray(SoundLevels.BANDS)
    private val levels = SoundLevels().apply {
        configure(RATE, 2, C.ENCODING_PCM_16BIT)
        read(bands, second)
    }

    /** A second of a tone in stereo. */
    private fun tone(hz: Double, volume: Double = 0.5): ByteBuffer {
        val pcm = ByteBuffer.allocateDirect(RATE * 4).order(ByteOrder.LITTLE_ENDIAN)
        for (i in 0 until RATE) {
            val sample = (sin(2 * PI * hz * i / RATE) * volume * 32_767).toInt().toShort()
            pcm.putShort(sample).putShort(sample)
        }
        pcm.flip()
        return pcm
    }

    private fun readAt(us: Long): Boolean {
        levels.hear(us, second)
        return levels.read(bands, second)
    }

    @Test
    fun aSoundShowsWhenYouHearIt() {
        levels.measure(tone(100.0, volume = 0.0), 0, second)
        levels.measure(tone(100.0), 1_000_000, second)
        assertTrue(readAt(900_000))
        assertEquals(0f, bands[0], 0.01f)
        assertTrue(readAt(1_500_000))
        assertTrue("bass ${bands[0]}", bands[0] > 0.8f)
    }

    @Test
    fun aQuietSongMovesAsMuchAsALoudOne() {
        levels.measure(tone(100.0, volume = 0.05), 0, second)
        assertTrue(readAt(500_000))
        assertTrue("bass ${bands[0]}", bands[0] > 0.8f)
    }

    @Test
    fun measuringLeavesTheAudioAsItWas() {
        val pcm = tone(440.0)
        levels.measure(pcm, 0, second)
        assertEquals(RATE * 4, pcm.remaining())
        assertEquals(0, pcm.position())
    }

    @Test
    fun aSeekForgetsTheOldPlace() {
        levels.measure(tone(100.0), 0, second)
        levels.clear()
        assertFalse(readAt(500_000))
    }

    @Test
    fun nothingIsMeasuredWhileNobodyLooks() {
        levels.measure(tone(100.0), 0, 10 * second)
        assertFalse(readAt(500_000))
    }

    private companion object {
        const val RATE = 44_100
    }
}
