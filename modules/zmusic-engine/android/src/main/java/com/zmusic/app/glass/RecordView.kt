package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.SweepGradient
import android.view.Choreographer
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlin.math.exp

/**
 * A vinyl record with its child as the label. It turns while [playing], and takes a moment to get up
 * to speed and to stop, like a real one. Rings leave the edge if the view is larger than the disc.
 *
 * Native, because a loop in Reanimated commits a new view tree for each frame.
 */
class RecordView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    /** The diameter in dp. */
    var disc = 0f
    var vinyl = Color.BLACK
    var ring = Color.TRANSPARENT
    var playing = false

    private val density = resources.displayMetrics.density
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val shadow = Paint(Paint.ANTI_ALIAS_FLAG)
    private val sheen = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }

    private var visible = false
    private var turning = false
    private var last = 0L
    private var speed = 0f
    private var angle = 0f
    private var wave = 0f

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
        val target = if (playing) 1f else 0f
        speed += (target - speed) * (1 - exp(-seconds / INERTIA))
        if (!playing && speed < 0.01f) speed = 0f
        angle = (angle + speed * TURN * seconds) % 360f
        wave = (wave + speed * seconds / WAVE) % 1f
        getChildAt(0)?.rotation = angle
        if (reach() > 0f) invalidate()
        turning = speed > 0f || playing
        if (turning) Choreographer.getInstance().postFrameCallback(this)
    }

    /** The room for the rings around the disc. */
    private fun reach() = (minOf(width, height) - disc * density) / 2 - density

    private fun shade() {
        val radius = disc * density / 2
        if (width == 0 || radius <= 0f) return
        val (x, y) = width / 2f to height / 2f
        shadow.shader = RadialGradient(
            x, y + radius * 0.05f, radius * 1.12f,
            intArrayOf(Color.argb(80, 0, 0, 0), Color.argb(80, 0, 0, 0), Color.argb(24, 0, 0, 0), Color.TRANSPARENT),
            floatArrayOf(0f, 0.84f, 0.92f, 1f), Shader.TileMode.CLAMP,
        )
        // Two bands of light across from each other. They stay put while the record turns.
        val (none, bright) = white(0f) to white(0.34f)
        sheen.shader = SweepGradient(
            x, y,
            intArrayOf(none, bright, none, none, bright, none),
            floatArrayOf(0.07f, 0.135f, 0.2f, 0.57f, 0.635f, 0.7f),
        )
        sheen.strokeWidth = radius * (1 - LABEL)
    }

    override fun dispatchDraw(canvas: Canvas) {
        val radius = disc * density / 2
        val (x, y) = width / 2f to height / 2f
        val reach = reach()
        if (reach > 0f) {
            // Short of the gradient's end, where the last pixels can come out dark.
            canvas.drawCircle(x, y + radius * 0.05f, radius * 1.1f, shadow)
            line.strokeWidth = 2 * density
            for (i in 0 until RINGS) {
                val at = (wave + i.toFloat() / RINGS) % 1f
                // They fade in as they leave the edge, or the last one would blink back there.
                line.color = ring
                line.alpha = (255 * 0.55f * speed * (1 - at) * (at * 8).coerceAtMost(1f)).toInt()
                canvas.drawCircle(x, y, radius + reach * at, line)
            }
        }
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
        // Only the bands: a full circle shows a line where the gradient's ends meet.
        for (start in intArrayOf(25, 205)) {
            canvas.drawArc(x - middle, y - middle, x + middle, y + middle, start.toFloat(), 47f, false, sheen)
        }
        line.color = white(0.3f)
        canvas.drawCircle(x, y, radius - line.strokeWidth / 2, line)
        canvas.drawCircle(x, y, radius * 0.045f, fill)
        canvas.drawCircle(x, y, radius * 0.045f, line)
    }

    private fun white(alpha: Float) = Color.argb((alpha * 255).toInt(), 255, 255, 255)

    private companion object {
        /** The label's share of the disc. `record.tsx` has the same one. */
        const val LABEL = 0.62f

        /** Degrees in a second. A real LP does 200, too fast to look at a cover. */
        const val TURN = 80f

        /** Seconds to get most of the way to full speed. */
        const val INERTIA = 0.45f
        const val RINGS = 3

        /** Seconds a ring lives. */
        const val WAVE = 3.6f
    }
}
