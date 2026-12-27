package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.SweepGradient
import android.view.Choreographer
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import com.zmusic.app.playback.SoundLevels
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.sin
import kotlin.random.Random

/**
 * A vinyl record with its child as the label. It turns while [playing], and takes a moment to get up
 * to speed and to stop, like a real one.
 *
 * With room around the disc, a halo and sparks move to the music there. With [progress], that room
 * shows how far the song is.
 *
 * Native, because a loop in Reanimated commits a new view tree for each frame.
 */
class RecordView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    /** The diameter in dp. */
    var disc = 0f
    var vinyl = Color.BLACK
    var ring = Color.TRANSPARENT
    var halo = Color.TRANSPARENT
    var playing = false

    /** From 0 to 1, or less than 0 for none. */
    var progress = -1f

    /** Whether a finger can turn it. */
    var windable = false
    val onWind by EventDispatcher()

    private val density = resources.displayMetrics.density
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val shadow = Paint(Paint.ANTI_ALIAS_FLAG)
    private val sheen = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val blob = Path()

    private var visible = false
    private var turning = false
    private var last = 0L
    private var speed = 0f
    private var angle = 0f
    private var time = 0f

    private val heard = FloatArray(SoundLevels.BANDS)
    private val bands = FloatArray(SoundLevels.BANDS)
    private var bass = 0f
    private var usual = 0f
    private var sinceBeat = 0f
    private val sparks = Array(SPARKS) { Spark() }
    private var nextSpark = 0

    private var held = false
    private var grip = 0f
    private var wound = 0f

    private class Spark {
        var direction = 0f
        var away = 0f
        var pace = 0f
        var size = 0f
        var life = 0f
    }

    init {
        setWillNotDraw(false)
    }

    // ExpoView is a LinearLayout. React Native places the label.
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
        setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) = Unit

    /** Covers a closed app, a dark screen and another page on top. */
    override fun onVisibilityAggregated(isVisible: Boolean) {
        super.onVisibilityAggregated(isVisible)
        visible = isVisible
        update()
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        shade()
    }

    fun update() {
        shade()
        invalidate()
        // The phone's "remove animations" setting.
        val turn = visible && ValueAnimator.areAnimatorsEnabled() && (playing || speed > 0f)
        if (turn == turning) return
        turning = turn
        last = 0L
        val choreographer = Choreographer.getInstance()
        if (turn) choreographer.postFrameCallback(this) else choreographer.removeFrameCallback(this)
    }

    override fun doFrame(now: Long) {
        if (!turning) return
        // Capped, so a stutter doesn't make the record jump.
        val seconds = if (last == 0L) 0f else ((now - last) / 1e9f).coerceAtMost(0.05f)
        last = now
        speed = ease(speed, if (playing) 1f else 0f, seconds, INERTIA)
        if (!playing && speed < 0.01f) speed = 0f
        time += speed * seconds
        if (!held) turnTo(angle + speed * TURN * seconds)
        if (dances()) {
            dance(now, seconds)
            invalidate()
        }
        turning = speed > 0f || playing
        if (turning) Choreographer.getInstance().postFrameCallback(this)
    }

    private fun turnTo(degrees: Float) {
        angle = degrees % 360f
        getChildAt(0)?.rotation = angle
    }

    private fun dance(now: Long, seconds: Float) {
        if (!playing || !SoundLevels.shared.read(heard, now)) heard.fill(0f)
        for (i in bands.indices) bands[i] = ease(bands[i], heard[i], seconds, if (heard[i] > bands[i]) 0.035f else 0.2f)
        bass = maxOf(bands[0], bands[1])

        val kick = maxOf(heard[0], heard[1])
        sinceBeat += seconds
        if (kick > usual + 0.2f && sinceBeat > 0.2f) {
            sinceBeat = 0f
            repeat(6) {
                sparks[nextSpark].apply {
                    direction = Random.nextFloat() * TAU
                    away = 0f
                    pace = 0.7f + Random.nextFloat() * 0.9f
                    size = (1.4f + Random.nextFloat() * 2.2f) * density
                    life = 1f
                }
                nextSpark = (nextSpark + 1) % SPARKS
            }
        }
        usual = ease(usual, kick, seconds, 0.5f)
        for (spark in sparks) {
            if (spark.life <= 0f) continue
            spark.life -= seconds / 0.9f
            spark.away += spark.pace * spark.life.coerceAtLeast(0f) * seconds * 1.6f
            spark.direction += seconds * 0.5f
        }
    }

    /** The room around the disc. */
    private fun reach() = (minOf(width, height) - disc * density) / 2 - density

    private fun dances() = progress < 0f && reach() > 0f

    override fun onInterceptTouchEvent(event: MotionEvent) = windable

    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (!windable) return super.onTouchEvent(event)
        val (x, y) = event.x - width / 2f to event.y - height / 2f
        val finger = Math.toDegrees(atan2(y, x).toDouble()).toFloat()
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                // The spindle is too close to the center to give a direction.
                val from = hypot(x, y) / (disc * density / 2)
                if (from > 1f || from < 0.12f) return false
                held = true
                wound = 0f
                grip = finger
            }
            MotionEvent.ACTION_MOVE -> if (held) {
                // The short way around, also past the point where the angle jumps from 180 to -180.
                val by = ((finger - grip + 540f) % 360f) - 180f
                grip = finger
                val before = (wound / TICK).toInt()
                wound += by
                turnTo(angle + by)
                if (abs(wound) > SLOP) {
                    parent?.requestDisallowInterceptTouchEvent(true)
                    if ((wound / TICK).toInt() != before) performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                    onWind(mapOf("turns" to wound / 360f, "done" to false))
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                if (held && abs(wound) > SLOP) onWind(mapOf("turns" to wound / 360f, "done" to true))
                held = false
            }
        }
        return true
    }

    private fun shade() {
        val radius = disc * density / 2
        if (width == 0 || radius <= 0f) return
        val (x, y) = width / 2f to height / 2f
        shadow.shader = RadialGradient(
            x, y + radius * 0.05f, radius * 1.12f,
            intArrayOf(Color.argb(80, 0, 0, 0), Color.argb(80, 0, 0, 0), Color.argb(24, 0, 0, 0), Color.TRANSPARENT),
            floatArrayOf(0f, 0.84f, 0.92f, 1f), Shader.TileMode.CLAMP,
        )
        // Two bands of light across from each other, split into colors at their sides.
        val band = intArrayOf(
            Color.argb(0, 255, 90, 170), Color.argb(80, 255, 120, 170), Color.argb(80, 255, 214, 130), white(0.42f),
            Color.argb(80, 130, 240, 230), Color.argb(80, 150, 140, 255), Color.argb(0, 150, 140, 255),
        )
        val at = floatArrayOf(0.06f, 0.09f, 0.115f, 0.135f, 0.155f, 0.18f, 0.21f)
        sheen.shader = SweepGradient(x, y, band + band, at + FloatArray(at.size) { at[it] + 0.5f })
        sheen.strokeWidth = radius * (1 - LABEL)
    }

    override fun dispatchDraw(canvas: Canvas) {
        val radius = disc * density / 2
        val (x, y) = width / 2f to height / 2f
        val room = reach()
        canvas.save()
        if (dances()) {
            drawHalo(canvas, x, y, radius, room, 1f, 0.5f)
            drawHalo(canvas, x, y, radius, room, 0.55f, 0.8f)
            drawSparks(canvas, x, y, radius, room)
            val swell = 1 + 0.022f * bass
            canvas.scale(swell, swell, x, y)
            // Short of the gradient's end, where the last pixels can come out dark.
            canvas.drawCircle(x, y + radius * 0.05f, radius * 1.1f, shadow)
        } else if (progress >= 0f) {
            val at = radius + room
            line.strokeWidth = 3 * density
            line.color = ring
            line.alpha = 50
            canvas.drawCircle(x, y, at - density / 2, line)
            line.color = ring
            val edge = at - density / 2
            canvas.drawArc(x - edge, y - edge, x + edge, y + edge, -90f, 360f * progress, false, line)
        }
        drawDisc(canvas, x, y, radius)
        canvas.restore()
    }

    /** A soft shape around the disc: low notes push it out on one side, high ones on the other. */
    private fun drawHalo(canvas: Canvas, x: Float, y: Float, radius: Float, room: Float, share: Float, alpha: Float) {
        if (speed == 0f) return
        val from = time * 0.5f
        fun point(i: Int): Pair<Float, Float> {
            val turn = (i % POINTS).toFloat() / POINTS
            // Up the bands and back down, so the ends meet.
            val band = (1 - abs(2 * turn - 1)) * (bands.size - 1)
            val low = band.toInt().coerceAtMost(bands.size - 2)
            val level = bands[low] + (bands[low + 1] - bands[low]) * (band - low)
            val ripple = 0.5f + 0.5f * sin(3 * TAU * turn + time * 2.2f)
            val out = radius + room * share * speed * (0.1f + 0.14f * ripple + 0.76f * level)
            val direction = turn * TAU + from
            return x + out * cos(direction) to y + out * sin(direction)
        }
        blob.rewind()
        var (px, py) = point(0)
        val (sx, sy) = point(POINTS - 1)
        blob.moveTo((px + sx) / 2, (py + sy) / 2)
        for (i in 1..POINTS) {
            val (nx, ny) = point(i)
            blob.quadTo(px, py, (px + nx) / 2, (py + ny) / 2)
            px = nx
            py = ny
        }
        blob.close()
        fill.color = halo
        fill.alpha = (255 * alpha).toInt()
        canvas.drawPath(blob, fill)
    }

    private fun drawSparks(canvas: Canvas, x: Float, y: Float, radius: Float, room: Float) {
        fill.color = ring
        for (spark in sparks) {
            if (spark.life <= 0f) continue
            val out = radius + room * spark.away.coerceAtMost(1f)
            fill.alpha = (255 * spark.life).toInt()
            canvas.drawCircle(x + out * cos(spark.direction), y + out * sin(spark.direction), spark.size * spark.life, fill)
        }
    }

    private fun drawDisc(canvas: Canvas, x: Float, y: Float, radius: Float) {
        fill.color = vinyl
        canvas.drawCircle(x, y, radius, fill)
        // The label is a square and the vinyl covers its corners. Android 8 loses views that turn inside a round clip.
        super.dispatchDraw(canvas)
        val middle = radius * (1 + LABEL) / 2
        line.color = vinyl
        line.strokeWidth = radius * (1 - LABEL)
        canvas.drawCircle(x, y, middle, line)
        line.strokeWidth = density * 0.75f
        val grooves = (radius * (1 - LABEL) / (3.2f * density)).toInt()
        for (i in 1 until grooves) {
            // Each fifth one is a gap between two songs.
            line.color = if (i % 5 == 0) Color.argb(120, 0, 0, 0) else white(0.09f)
            canvas.drawCircle(x, y, radius * (LABEL + (1 - LABEL) * i / grooves), line)
        }
        // The light sways, as the record isn't quite flat.
        canvas.save()
        canvas.rotate(7 * sin(time * 1.4f), x, y)
        sheen.alpha = (180 + 75 * bass).toInt()
        // Only the bands: a full circle shows a line where the gradient's ends meet.
        for (start in intArrayOf(21, 201)) {
            canvas.drawArc(x - middle, y - middle, x + middle, y + middle, start.toFloat(), 55f, false, sheen)
        }
        canvas.restore()
        line.color = white(0.3f)
        canvas.drawCircle(x, y, radius - line.strokeWidth / 2, line)
        fill.color = vinyl
        canvas.drawCircle(x, y, radius * 0.045f, fill)
        canvas.drawCircle(x, y, radius * 0.045f, line)
    }

    private fun white(alpha: Float) = Color.argb((alpha * 255).toInt(), 255, 255, 255)

    /** Goes to [target], most of the way in [over] seconds. */
    private fun ease(value: Float, target: Float, seconds: Float, over: Float) =
        value + (target - value) * (1 - exp(-seconds / over))

    private companion object {
        /** The label's share of the disc. `record.tsx` has the same one. */
        const val LABEL = 0.62f

        /** Degrees in a second. A real LP does 200, too fast to look at a cover. */
        const val TURN = 80f

        /** Seconds to get most of the way to full speed. */
        const val INERTIA = 0.45f
        const val TAU = 2 * PI.toFloat()
        const val POINTS = 42
        const val SPARKS = 36

        /** Degrees the finger can slip before it turns the record, and between two ticks you feel. */
        const val SLOP = 4f
        const val TICK = 30f
    }
}
