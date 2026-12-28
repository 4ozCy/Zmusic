package com.zmusic.app.playback

import androidx.media3.common.C
import androidx.media3.common.Format
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.audio.AudioSink
import androidx.media3.exoplayer.audio.ForwardingAudioSink
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sqrt

/**
 * How strong each band of the music is at this moment, for what moves to it on screen.
 *
 * It comes from the app's own audio on its way to the speaker, so it needs no microphone. The audio
 * arrives up to a second before you hear it, which is why each value is kept with its time.
 */
class SoundLevels {
    private val times = LongArray(SLOTS)
    private val slots = Array(SLOTS) { FloatArray(BANDS) }
    private var written = 0
    private var heardUs = 0L
    private var heardAt = 0L

    @Volatile
    private var lastRead = 0L

    // Only the playback thread uses these.
    private var rate = 0
    private var channels = 0
    private var encoding = C.ENCODING_INVALID
    private val follow = FloatArray(BANDS)
    private val low = FloatArray(BANDS)
    private val sums = FloatArray(BANDS)
    private val peaks = FloatArray(BANDS) { QUIET }

    fun configure(sampleRate: Int, channelCount: Int, pcmEncoding: Int) {
        rate = sampleRate
        channels = channelCount
        encoding = pcmEncoding
        for (i in 0 until BANDS) follow[i] = 1 - exp(-2 * PI * EDGES_HZ[i] / sampleRate.coerceAtLeast(1)).toFloat()
    }

    /** Measures audio that starts at [timeUs], in steps of a fiftieth of a second. Free while nobody looks. */
    fun measure(audio: ByteBuffer, timeUs: Long, nanos: Long = System.nanoTime()) {
        val sampleBytes = when (encoding) {
            C.ENCODING_PCM_16BIT -> 2
            C.ENCODING_PCM_FLOAT -> 4
            else -> return
        }
        if (nanos - lastRead > UNWATCHED_NS || rate <= 0 || channels <= 0) return
        val pcm = audio.duplicate().order(ByteOrder.LITTLE_ENDIAN)
        val frames = pcm.remaining() / (sampleBytes * channels)
        val step = rate / 50
        var frame = 0
        while (frame < frames) {
            val end = minOf(frame + step, frames)
            sums.fill(0f)
            for (f in frame until end) {
                // One channel is enough to dance to.
                val at = pcm.position() + f * sampleBytes * channels
                val sample = if (sampleBytes == 2) pcm.getShort(at) / 32_768f else pcm.getFloat(at)
                var below = 0f
                for (i in 0 until BANDS) {
                    low[i] += follow[i] * (sample - low[i])
                    val band = low[i] - below
                    sums[i] += band * band
                    below = low[i]
                }
            }
            store(timeUs + frame * 1_000_000L / rate, end - frame)
            frame = end
        }
    }

    @Synchronized
    private fun store(timeUs: Long, frames: Int) {
        val slot = written % SLOTS
        times[slot] = timeUs
        for (i in 0 until BANDS) {
            val level = sqrt(sums[i] / frames)
            // Against the loudest of the last seconds, so a quiet song moves as much as a loud one.
            peaks[i] = maxOf(peaks[i] * FADE, level, QUIET)
            val share = level / peaks[i]
            slots[slot][i] = share * share
        }
        written++
    }

    /** What you hear at [nanos]. */
    @Synchronized
    fun hear(positionUs: Long, nanos: Long = System.nanoTime()) {
        heardUs = positionUs
        heardAt = nanos
    }

    /** After a seek the times start over. */
    @Synchronized
    fun clear() {
        written = 0
    }

    /** Fills [into] with a value from 0 to 1 for each band, low to high. False when there is no sound to show. */
    @Synchronized
    fun read(into: FloatArray, nanos: Long): Boolean {
        lastRead = nanos
        val now = heardUs + ((nanos - heardAt) / 1000).coerceIn(0, STALE_US)
        for (i in written - 1 downTo maxOf(0, written - SLOTS)) {
            val slot = i % SLOTS
            if (times[slot] > now) continue
            if (now - times[slot] > STALE_US) return false
            slots[slot].copyInto(into)
            return true
        }
        return false
    }

    companion object {
        const val BANDS = 8
        private val EDGES_HZ = floatArrayOf(70f, 140f, 280f, 560f, 1200f, 2800f, 6500f, 15000f)

        /** Five seconds, more than the player keeps ahead. */
        private const val SLOTS = 256
        private const val STALE_US = 200_000L
        private const val UNWATCHED_NS = 2_000_000_000L
        private const val QUIET = 0.004f
        private const val FADE = 0.9985f

        val shared = SoundLevels()

        /**
         * The level at [share] of the way from low to high.
         * shortcut: the equalizer's ten bands read these eight, measure ten if they should match to the hertz.
         */
        fun at(levels: FloatArray, share: Float): Float {
            val place = share * (levels.size - 1)
            val low = place.toInt().coerceAtMost(levels.size - 2)
            return levels[low] + (levels[low + 1] - levels[low]) * (place - low)
        }
    }
}

/** Lets [levels] listen to what goes to the speaker. */
@UnstableApi
class ListeningSink(sink: AudioSink, private val levels: SoundLevels) : ForwardingAudioSink(sink) {
    private var lastUs = Long.MIN_VALUE

    override fun configure(inputFormat: Format, specifiedBufferSize: Int, outputChannels: IntArray?) {
        super.configure(inputFormat, specifiedBufferSize, outputChannels)
        levels.configure(inputFormat.sampleRate, inputFormat.channelCount, inputFormat.pcmEncoding)
    }

    override fun handleBuffer(buffer: ByteBuffer, presentationTimeUs: Long, encodedAccessUnitCount: Int): Boolean {
        // While the speaker's buffer is full, the same one comes back until it fits.
        if (presentationTimeUs != lastUs) {
            lastUs = presentationTimeUs
            levels.measure(buffer, presentationTimeUs)
        }
        return super.handleBuffer(buffer, presentationTimeUs, encodedAccessUnitCount)
    }

    override fun getCurrentPositionUs(sourceEnded: Boolean): Long {
        val us = super.getCurrentPositionUs(sourceEnded)
        if (us != AudioSink.CURRENT_POSITION_NOT_SET) levels.hear(us)
        return us
    }

    override fun flush() {
        lastUs = Long.MIN_VALUE
        levels.clear()
        super.flush()
    }
}
