package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.content.res.Configuration
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.os.Build
import android.view.Choreographer
import android.view.View
import android.view.Window
import android.view.WindowInsetsController
import androidx.core.graphics.ColorUtils
import androidx.core.view.WindowCompat
import com.zmusic.app.playback.SoundLevels
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.pow
import kotlin.math.round
import kotlin.math.sin

/**
 * A solid block with waves along its top edge. They move to the music while [playing], and swell at
 * [crest]. When the block gets taller, it rises to its new height.
 *
 * Native, for the same reason as [RecordView]. The waves are a strip of triangles, because Android
 * draws a moving path on the CPU. They have a view of their own: each step of them makes Android draw
 * all that's behind that view again, so it's no taller than it has to be.
 */
class ShoreView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    var fill = Color.BLACK

    /** The line along the waves. */
    var edge = Color.BLACK

    /** Where the waves swell, in dp from the left, or less than 0 for nowhere. */
    var crest = -1f

    /** "waves", "steps" for the same waves in blocks, "spikes", "clouds", "torn" like paper, or "flat". */
    var shape = "waves"
    var playing = false

    private val density = resources.displayMetrics.density
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val path = Path()
    private val tops = FloatArray(POINTS)
    private val mesh = FloatArray(POINTS * 4)
    private val meshColors = IntArray(POINTS * 2)

    private val waves = object : View(context) {
        override fun onDraw(canvas: Canvas) = drawWaves(canvas)
    }

    private var visible = false
    private var moving = false
    private var seen = false
    private var last = 0L
    private var drawn = 0L

    private var fillFrom = 0
    private var fillNow = 0
    private var fillTo = 0
    private var edgeFrom = 0
    private var edgeNow = 0
    private var edgeTo = 0
    private var faded = 1f

    private var phase = 0f
    private var flow = 0f
    private var bass = 0f
    private val heard = FloatArray(SoundLevels.BANDS)
    private var at = 0f
    private var pace = 0f
    private var swell = 0f
    private var lift = 0f

    init {
        setWillNotDraw(false)
        addView(waves)
    }

    // ExpoView is a LinearLayout. React Native sets the size.
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
        setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) = Unit

    override fun onSizeChanged(width: Int, height: Int, oldWidth: Int, oldHeight: Int) {
        super.onSizeChanged(width, height, oldWidth, oldHeight)
        waves.layout(0, 0, width, ceil(DEEP * density).toInt())
        // Turning the phone changes both.
        if (seen && width == oldWidth) lift = (lift + height - oldHeight).coerceAtLeast(0f) else seen = false
        update()
    }

    /** Android doesn't call [onVisibilityAggregated] for a screen that leaves with an animation. */
    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        onVisibilityAggregated(false)
    }

    override fun onVisibilityAggregated(isVisible: Boolean) {
        super.onVisibilityAggregated(isVisible)
        if (visible != isVisible) {
            visible = isVisible
            onScreen += if (isVisible) 1 else -1
            colorButtons()
        }
        update()
    }

    override fun onConfigurationChanged(configuration: Configuration) {
        super.onConfigurationChanged(configuration)
        if (visible) colorButtons()
    }

    /** Android's back and home buttons sit on this block, which is dark in both themes. */
    private fun colorButtons() {
        val window: Window = appContext.currentActivity?.window ?: return
        val night = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
        val dark = onScreen == 0 && !night
        if (Build.VERSION.SDK_INT >= 30) {
            // WindowCompat sets an old flag here, and Android ignores it once React Native uses this call.
            val flag = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if (dark) flag else 0, flag)
        } else {
            WindowCompat.getInsetsController(window, this).isAppearanceLightNavigationBars = dark
        }
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = onScreen == 0
    }

    fun update() {
        if (fill != fillTo || edge != edgeTo) {
            fillFrom = fillNow
            edgeFrom = edgeNow
            fillTo = fill
            edgeTo = edge
            faded = 0f
        }
        val animated = ValueAnimator.areAnimatorsEnabled()
        if (!seen || !animated) {
            faded = 1f
            fillNow = fillTo
            edgeNow = edgeTo
            at = crest
            pace = 0f
            swell = if (crest < 0f) 0f else 1f
            lift = 0f
        }
        redraw()
        val move = visible && animated && !settled()
        if (move == moving) return
        moving = move
        last = 0L
        val choreographer = Choreographer.getInstance()
        if (move) choreographer.postFrameCallback(this) else choreographer.removeFrameCallback(this)
    }

    private fun redraw() {
        // Whole pixels, or a gap shows between the waves and the block.
        waves.translationY = lift.toInt().toFloat()
        waves.invalidate()
        invalidate()
    }

    private fun settled() = (!playing || shape == "flat" || shape == "torn") && flow == 0f && faded == 1f && lift == 0f && at == crest && pace == 0f

    override fun doFrame(now: Long) {
        if (!moving) return
        // Capped, so a stutter doesn't make the waves jump.
        val seconds = if (last == 0L) 0f else ((now - last) / 1e9f).coerceAtMost(0.05f)
        last = now
        val drifting = faded == 1f && lift == 0f && at == crest && pace == 0f

        faded = (faded + seconds / FADE).coerceAtMost(1f)
        fillNow = ColorUtils.blendARGB(fillFrom, fillTo, faded)
        edgeNow = ColorUtils.blendARGB(edgeFrom, edgeTo, faded)

        flow = ease(flow, if (playing) 1f else 0f, seconds, 0.4f)
        if (!playing && flow < 0.01f) flow = 0f
        if (!playing || !SoundLevels.shared.read(heard, now)) heard.fill(0f)
        val kick = maxOf(heard[0], heard[1])
        bass = ease(bass, kick, seconds, if (kick > bass) 0.04f else 0.25f)
        phase = (phase + flow * FLOW * seconds) % TAU

        // It goes a little too far and comes back.
        if (crest < 0f) {
            at = crest
            pace = 0f
        } else {
            pace += ((crest - at) * PULL - pace * DRAG) * seconds
            at += pace * seconds
            if (abs(crest - at) < 0.2f && abs(pace) < 2f) {
                at = crest
                pace = 0f
            }
        }
        swell = ease(swell, if (crest < 0f) 0f else 1f, seconds, 0.12f)
        lift = ease(lift, 0f, seconds, 0.09f)
        if (lift < 0.5f) lift = 0f

        if (!drifting) {
            redraw()
        } else if (now - drawn > DRIFT_NS) {
            drawn = now
            waves.invalidate()
        }
        moving = !settled()
        if (moving) Choreographer.getInstance().postFrameCallback(this)
    }

    override fun onDraw(canvas: Canvas) {
        paint.color = fillNow
        canvas.drawRect(0f, (waves.height + lift.toInt()).toFloat(), width.toFloat(), height.toFloat(), paint)
    }

    private fun drawWaves(canvas: Canvas) {
        if (width == 0) return
        seen = true
        // A fast crest is wide and low, and stirs the water.
        val rush = (abs(pace) / 900f).coerceAtMost(1f)
        val high = CREST * swell * (1 - 0.4f * rush)
        val wide = CREST_WIDTH * (1 + 0.5f * rush)
        val ripple = RIPPLE + 1.8f * bass + 1.5f * rush
        for (i in 0 until POINTS) {
            val place = width / density * i / (POINTS - 1)
            val x = if (shape == "steps") (floor(place / BLOCK) + 0.5f) * BLOCK else place
            val far = (x - at) / wide
            val rise = when (shape) {
                "spikes" -> 1.4f * (2 * abs(2 * part(x / SPIKE - phase / TAU) - 1).pow(2) - 1)
                "clouds" -> 1.4f * (2 * abs(sin(x * TAU / WAVE - phase / 2)) - 1)
                "torn" -> 1.4f * (2 * part(sin(floor(x / SCRAP) * 12.9898f) * 437.585f) - 1)
                else -> sin(x * TAU / WAVE - phase)
            }
            val y = LEVEL - ripple * rise - high * exp(-far * far)
            tops[i] = density * when (shape) {
                "steps" -> round(y * 2 / BLOCK) * BLOCK / 2
                "flat" -> LEVEL
                else -> y
            }
        }
        if (edgeNow != fillNow) drawWater(canvas, 0f, edgeNow)
        drawWater(canvas, if (edgeNow != fillNow) LINE * density else 0f, fillNow)
    }

    private fun drawWater(canvas: Canvas, below: Float, color: Int) {
        val floor = waves.height.toFloat()
        val step = width / (POINTS - 1f)
        if (Build.VERSION.SDK_INT < 29) {
            path.rewind()
            path.moveTo(0f, floor)
            for (i in 0 until POINTS) path.lineTo(step * i, tops[i] + below)
            path.lineTo(width.toFloat(), floor)
            path.close()
            paint.color = color
            canvas.drawPath(path, paint)
            return
        }
        // One pixel to fade, or the edge is jagged.
        drawStrip(canvas, step, color and 0xFFFFFF, color, { tops[it] + below - 0.5f }, { tops[it] + below + 0.5f })
        drawStrip(canvas, step, color, color, { tops[it] + below + 0.5f }, { floor })
    }

    private inline fun drawStrip(canvas: Canvas, step: Float, upper: Int, lower: Int, top: (Int) -> Float, bottom: (Int) -> Float) {
        for (i in 0 until POINTS) {
            mesh[i * 4] = step * i
            mesh[i * 4 + 1] = top(i)
            mesh[i * 4 + 2] = step * i
            mesh[i * 4 + 3] = bottom(i)
            meshColors[i * 2] = upper
            meshColors[i * 2 + 1] = lower
        }
        paint.color = Color.WHITE
        canvas.drawVertices(
            Canvas.VertexMode.TRIANGLE_STRIP, mesh.size, mesh, 0, null, 0, meshColors, 0, null, 0, 0, paint,
        )
    }

    private fun part(value: Float) = value - floor(value)

    private fun ease(value: Float, target: Float, seconds: Float, over: Float) =
        value + (target - value) * (1 - exp(-seconds / over))

    private companion object {
        const val TAU = (2 * PI).toFloat()
        const val POINTS = 241

        // In dp. `shore.tsx` starts its content at DEEP.
        const val LEVEL = 14f
        const val DEEP = 20f
        const val WAVE = 60f
        const val RIPPLE = 2.4f
        const val CREST = 8f
        const val CREST_WIDTH = 48f
        const val LINE = 1.5f
        const val BLOCK = 8f
        const val SPIKE = 15f
        const val SCRAP = 4f

        /** How far the waves move in a second, in radians. */
        const val FLOW = 1.6f
        const val FADE = 0.32f

        /** A slow wave needs no more than 30 steps a second. */
        const val DRIFT_NS = 28_000_000L
        const val PULL = 190f
        const val DRAG = 17f

        /** One page's block can arrive before the last one's leaves. */
        var onScreen = 0
    }
}
