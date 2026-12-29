package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.os.Build
import android.view.Choreographer
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import androidx.core.graphics.ColorUtils
import com.zmusic.app.playback.SoundLevels
import com.zmusic.app.playback.eq.EQ_BAND_COUNT
import com.zmusic.app.playback.eq.EQ_BAND_MAX_DB
import com.zmusic.app.playback.eq.EQ_BAND_MIN_DB
import com.zmusic.app.playback.eq.eqBandLabel
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.roundToInt

/**
 * The equalizer's ten faders. A finger that crosses them sets each one it passes, so one stroke draws
 * the sound. While music plays, it moves inside each fader, up to the knob.
 *
 * Native, so neither a drag nor the music waits for JavaScript. React Native lays its own invisible
 * children over the faders for TalkBack.
 */
class FaderBoard(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    /** What the engine uses, in dB. */
    var gains = List(EQ_BAND_COUNT) { 0f }
    var on = false
    var playing = false

    /** The fader and what's written on it. */
    var fill = Color.BLACK
    var ink = Color.WHITE

    /** Text outside the faders. */
    var text = Color.BLACK
    var track = Color.TRANSPARENT

    /** A fader while the equalizer is off. */
    var rest = Color.GRAY
    var cornerRadius = 0f
    var typeface: Typeface?
        get() = letters.typeface
        set(value) {
            letters.typeface = value
        }

    /** `held` is false when the finger lifts. */
    val onSet by EventDispatcher()

    private val density = resources.displayMetrics.density
    private val shape = Paint(Paint.ANTI_ALIAS_FLAG)
    private val letters = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.CENTER
        textSize = 16 * density
    }

    private val target = FloatArray(EQ_BAND_COUNT)
    private val signs = Array(EQ_BAND_COUNT) { "" }
    private val shown = FloatArray(EQ_BAND_COUNT)
    private val speed = FloatArray(EQ_BAND_COUNT)

    /** Seconds until a fader sets off, so a preset runs over the board like a wave. */
    private val delay = FloatArray(EQ_BAND_COUNT)
    private val heard = FloatArray(SoundLevels.BANDS)

    /** How high the music stands in each fader. Without music they're full. */
    private val music = FloatArray(EQ_BAND_COUNT) { 1f }
    private var lit = 0f

    private var visible = false
    private var moving = false
    private var settled = false
    private var last = 0L

    private var held = false
    private var fromX = 0f
    private var fromY = 0f
    private var announced = -1

    /** The gains from JavaScript trail behind the finger. They count again a moment after it lifts. */
    private val listen = Runnable {
        held = false
        update()
    }

    init {
        setWillNotDraw(false)
    }

    // ExpoView is a LinearLayout. React Native places the children.
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
        setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
        // A stroke that starts at the first or last fader isn't a swipe back.
        if (Build.VERSION.SDK_INT >= 29) systemGestureExclusionRects = listOf(Rect(0, 0, width, height))
    }

    /** Android doesn't call [onVisibilityAggregated] for a screen that leaves with an animation. */
    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        onVisibilityAggregated(false)
    }

    override fun onVisibilityAggregated(isVisible: Boolean) {
        super.onVisibilityAggregated(isVisible)
        visible = isVisible
        update()
    }

    fun update() {
        if (!held) {
            gains.forEachIndexed { band, db ->
                if (band < EQ_BAND_COUNT && db != target[band]) {
                    aim(band, db)
                    delay[band] = band * 0.018f
                }
            }
        }
        settled = false
        invalidate()
        if (!visible || moving) return
        moving = true
        last = 0L
        Choreographer.getInstance().postFrameCallback(this)
    }

    private fun aim(band: Int, db: Float) {
        target[band] = db
        // U+2212, as wide as the plus.
        val size = abs(db).let { if (it % 1f == 0f) it.toInt().toString() else it.toString() }
        signs[band] = if (db == 0f) "" else (if (db > 0) "+" else "\u2212") + size
    }

    override fun doFrame(now: Long) {
        moving = visible && !settled
        if (!moving) return
        // Capped, so a stutter doesn't make the faders jump.
        val seconds = if (last == 0L) 0f else ((now - last) / 1e9f).coerceAtMost(0.05f)
        last = now
        val animate = ValueAnimator.areAnimatorsEnabled()
        val dancing = animate && playing && on
        val hearing = dancing && SoundLevels.shared.read(heard, now)
        settled = !dancing
        for (band in target.indices) {
            val level = if (hearing) SoundLevels.at(heard, band / (EQ_BAND_COUNT - 1f)) else 1f
            music[band] = if (animate) ease(music[band], level, seconds, if (level > music[band]) 0.05f else 0.2f) else 1f
            if (!animate) shown[band] = target[band] else if (delay[band] > 0f) delay[band] -= seconds else spring(band, seconds)
            if (delay[band] > 0f || shown[band] != target[band] || music[band] < 0.995f) settled = false
        }
        lit = if (animate) ease(lit, if (on) 1f else 0f, seconds, 0.08f) else if (on) 1f else 0f
        if (abs(lit - (if (on) 1f else 0f)) > 0.01f) settled = false else lit = if (on) 1f else 0f
        invalidate()
        Choreographer.getInstance().postFrameCallback(this)
    }

    /** A finger pulls hard. A preset lets the fader swing past its place once. */
    private fun spring(band: Int, seconds: Float) {
        val pull = if (held) 1600f else 420f
        val drag = if (held) 80f else 26f
        // In small steps, or a slow frame would throw it off the board.
        repeat(4) {
            speed[band] += (pull * (target[band] - shown[band]) - drag * speed[band]) * seconds / 4
            shown[band] += speed[band] * seconds / 4
        }
        if (abs(target[band] - shown[band]) < 0.02f && abs(speed[band]) < 0.5f) {
            shown[band] = target[band]
            speed[band] = 0f
        }
    }

    override fun onInterceptTouchEvent(event: MotionEvent) = true

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                parent?.requestDisallowInterceptTouchEvent(true)
                removeCallbacks(listen)
                held = true
                fromX = event.x
                fromY = event.y
                stroke(event.x, event.y)
            }
            MotionEvent.ACTION_MOVE -> {
                for (i in 0 until event.historySize) stroke(event.getHistoricalX(i), event.getHistoricalY(i))
                stroke(event.x, event.y)
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                // A slow phone can skip the last moves of a fast stroke.
                if (event.actionMasked == MotionEvent.ACTION_UP) stroke(event.x, event.y)
                announced = -1
                onSet(mapOf("band" to 0, "db" to 0f, "held" to false))
                postDelayed(listen, 300)
            }
        }
        return true
    }

    private fun stroke(x: Float, y: Float) {
        eachBand(fromX, fromY, x, y, width.toFloat(), EQ_BAND_COUNT) { band, at ->
            val db = decibelsAt(at, highest(), lowest())
            if (db == target[band] && announced == band) return@eachBand
            announced = band
            if (db != target[band]) {
                performHapticFeedback(
                    if (db == 0f) HapticFeedbackConstants.VIRTUAL_KEY else HapticFeedbackConstants.CLOCK_TICK,
                )
            }
            aim(band, db)
            delay[band] = 0f
            onSet(mapOf("band" to band, "db" to db, "held" to true))
        }
        fromX = x
        fromY = y
        update()
    }

    /** The top of a knob at the most and the least dB. The space above is for the number, below for the frequency. */
    private fun highest() = 26 * density

    private fun lowest() = height - (KNOB + 30) * density

    override fun onDraw(canvas: Canvas) {
        val gap = GAP * density
        val wide = (width - gap * (EQ_BAND_COUNT - 1)) / EQ_BAND_COUNT
        if (wide <= 0f || lowest() <= highest()) return
        val corner = minOf(cornerRadius * density, wide / 2)
        val knob = KNOB * density
        val floor = height.toFloat()
        // The part with the frequency on it stays solid.
        val foot = lowest() + knob
        val body = ColorUtils.blendARGB(rest, fill, lit)
        val writing = ColorUtils.blendARGB(text, ink, lit)
        val zero = lowest() + (highest() - lowest()) * -EQ_BAND_MIN_DB / (EQ_BAND_MAX_DB - EQ_BAND_MIN_DB)
        for (band in target.indices) {
            val left = band * (wide + gap)
            val middle = left + wide / 2
            val share = (shown[band] - EQ_BAND_MIN_DB) / (EQ_BAND_MAX_DB - EQ_BAND_MIN_DB)
            val top = lowest() + (highest() - lowest()) * share
            block(canvas, left, highest(), wide, floor, corner, track)
            if (music[band] < 0.995f) {
                block(canvas, left, top, wide, floor, corner, body, 0.42f)
                block(canvas, left, foot - (foot - top - knob) * music[band], wide, floor, corner, body)
                block(canvas, left, top, wide, top + knob, corner, body)
            } else {
                block(canvas, left, top, wide, floor, corner, body)
            }
            val mark = if (zero < top) text else if (zero > top + knob) writing else Color.TRANSPARENT
            block(canvas, middle - 3 * density, zero - density, 6 * density, zero + density, density, mark, 0.45f)
            val grip = top + knob / 2
            block(canvas, left + wide * 0.26f, grip - 1.5f * density, wide * 0.48f, grip + 1.5f * density, density * 1.5f, writing)
            letters.color = writing
            canvas.drawText(LABELS[band], middle, floor - 10 * density, letters)
            letters.color = text
            canvas.drawText(signs[band], middle, top - 7 * density, letters)
        }
    }

    private fun block(canvas: Canvas, left: Float, top: Float, wide: Float, bottom: Float, corner: Float, color: Int, share: Float = 1f) {
        shape.color = color
        shape.alpha = (Color.alpha(color) * share).toInt()
        canvas.drawRoundRect(left, top, left + wide, bottom, corner, corner, shape)
    }

    private fun ease(value: Float, target: Float, seconds: Float, over: Float) =
        value + (target - value) * (1 - exp(-seconds / over))

    private companion object {
        const val GAP = 5
        const val KNOB = 18
        val LABELS = List(EQ_BAND_COUNT, ::eqBandLabel)
    }
}

/** The bands between two places of a finger, and how high the finger was at each. The last one gets where it is now. */
internal inline fun eachBand(
    fromX: Float, fromY: Float, x: Float, y: Float, width: Float, bands: Int, set: (band: Int, y: Float) -> Unit,
) {
    val from = bandAt(fromX, width, bands)
    val to = bandAt(x, width, bands)
    if (from == to) set(to, y)
    var band = from
    while (band != to) {
        band += if (to > from) 1 else -1
        val middle = (band + 0.5f) / bands * width
        set(band, if (band == to) y else fromY + (y - fromY) * (middle - fromX) / (x - fromX))
    }
}

internal fun bandAt(x: Float, width: Float, bands: Int) = (x / width * bands).toInt().coerceIn(0, bands - 1)

/** Half a dB at a time. */
internal fun decibelsAt(y: Float, highest: Float, lowest: Float): Float {
    val share = ((lowest - y) / (lowest - highest)).coerceIn(0f, 1f)
    return ((EQ_BAND_MIN_DB + share * (EQ_BAND_MAX_DB - EQ_BAND_MIN_DB)) * 2).roundToInt() / 2f
}
