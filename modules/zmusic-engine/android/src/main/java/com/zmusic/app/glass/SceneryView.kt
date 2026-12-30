package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.view.Choreographer
import androidx.core.graphics.PathParser
import androidx.core.graphics.createBitmap
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.sin

/**
 * One shape as wide as the view, or [count] small ones that drift over it: snow, bats, petals.
 * Native, for the same reason as [RecordView].
 */
class SceneryView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    /** SVG path data on a grid 100 wide. */
    var shape = ""
    var fill = Color.BLACK

    /** 0 for the one shape. */
    var count = 0

    /** Of the largest that drifts, in dp. */
    var grain = 0f

    /** The wind, in dp a second. */
    var windX = 0f
    var windY = 0f

    /** Beats its wings. The others turn. */
    var flaps = false

    private val density = resources.displayMetrics.density
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private var drawn = ""
    private var path = Path()

    /** The shape once, as a mask that takes any color: Android would trace a path that turns again in each frame. */
    private var stamp: Bitmap? = null
    private var fade: ValueAnimator? = null
    private var fillTo: Int? = null
    private var visible = false
    private var moving = false
    private var last = 0L
    private var time = 0f

    init {
        setWillNotDraw(false)
    }

    /** Android doesn't call [onVisibilityAggregated] for a screen that leaves with an animation. */
    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        fade?.end()
        onVisibilityAggregated(false)
    }

    override fun onVisibilityAggregated(isVisible: Boolean) {
        super.onVisibilityAggregated(isVisible)
        visible = isVisible
        update()
    }

    fun update() {
        if (shape != drawn) {
            drawn = shape
            path = PathParser.createPathFromPathData(shape)
            stamp = null
        }
        if (fill != fillTo) {
            fade?.cancel()
            if (fillTo == null) {
                paint.color = fill
            } else {
                fade = ValueAnimator.ofArgb(paint.color, fill).apply {
                    duration = FADE_MS
                    addUpdateListener {
                        paint.color = it.animatedValue as Int
                        invalidate()
                    }
                    start()
                }
            }
            fillTo = fill
        }
        invalidate()
        val move = visible && count > 0 && ValueAnimator.areAnimatorsEnabled()
        if (move == moving) return
        moving = move
        last = 0L
        val choreographer = Choreographer.getInstance()
        if (move) choreographer.postFrameCallback(this) else choreographer.removeFrameCallback(this)
    }

    override fun doFrame(now: Long) {
        if (!moving) return
        if (last == 0L) last = now
        if (now - last > STEP_NS) {
            // Capped, so a stutter doesn't make them jump.
            time += ((now - last) / 1e9f).coerceAtMost(0.05f)
            last = now
            invalidate()
        }
        Choreographer.getInstance().postFrameCallback(this)
    }

    override fun onDraw(canvas: Canvas) {
        if (count == 0) {
            canvas.scale(width / GRID, width / GRID)
            canvas.drawPath(path, paint)
            return
        }
        val size = grain * density
        val mask = stamp ?: createBitmap(ceil(size).toInt(), ceil(size).toInt(), Bitmap.Config.ALPHA_8).also {
            stamp = it
            Canvas(it).run {
                scale(size / GRID, size / GRID)
                drawPath(path, Paint(Paint.ANTI_ALIAS_FLAG))
            }
        }
        for (i in 0 until count) {
            // Small ones are far away, so they go slower.
            val near = 0.45f + 0.55f * part(i * 0.754f)
            val sway = if (flaps) 0f else size * sin(time * near + i)
            val x = around(part(i * 0.618f) * width + time * windX * density * near + sway, width + 2 * size) - size
            val y = around(part(i * 0.382f + 0.1f) * height + time * windY * density * near, height + 2 * size) - size
            canvas.save()
            canvas.translate(x, y)
            if (flaps) {
                canvas.scale(near, near * (0.45f + 0.55f * abs(sin(time * FLAP + i))))
            } else {
                canvas.rotate(i * 47f + time * 40f * near * if (i % 2 == 0) 1 else -1)
                canvas.scale(near, near)
            }
            canvas.drawBitmap(mask, -size / 2, -size / 2, paint)
            canvas.restore()
        }
    }

    private fun part(value: Float) = value - value.toInt()

    private fun around(value: Float, room: Float) = ((value % room) + room) % room

    private companion object {
        const val GRID = 100f
        const val FADE_MS = 700L
        const val FLAP = (3 * PI).toFloat()

        /** Slow things need no more than 30 steps a second. */
        const val STEP_NS = 28_000_000L
    }
}
