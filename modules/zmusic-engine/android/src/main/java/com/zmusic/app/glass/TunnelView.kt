package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.Build
import android.view.Choreographer
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import androidx.core.graphics.ColorUtils
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.ln
import kotlin.math.pow
import kotlin.math.sin

/**
 * A tunnel of wavy rings that come out from behind its child, a record, to a steady beat. It bends
 * toward a finger, and a tap sends the rings faster. With [leaving] it rushes past, fills with [cover]
 * and calls [onGone].
 *
 * Each ring is a strip of triangles between two waves, as Android draws large shapes on the CPU.
 */
class TunnelView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    var bands = intArrayOf(Color.BLACK)
    /** The line around each band. */
    var edges = intArrayOf(Color.BLACK)
    var cover = Color.BLACK
    /** The record's middle and diameter in dp. */
    var middleX = 0f
    var middleY = 0f
    var disc = 0f
    var leaving = false
    val onGone by EventDispatcher()

    private val density = resources.displayMetrics.density
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val points = FloatArray(POINTS * LAYERS * 2)
    private val colors = IntArray(POINTS * LAYERS)

    private var visible = false
    private var moving = false
    private var gone = false
    private var last = 0L
    private var time = 0f
    /** How many rings have come out. */
    private var phase = 0.4f
    /** Rings per second on top of the usual. It starts with a rush. */
    private var boost = 5f
    private var left = 0f

    private var bendX = 0f
    private var bendY = 0f
    private var fingerX = 0f
    private var fingerY = 0f

    init {
        setWillNotDraw(false)
    }

    // ExpoView is a LinearLayout. React Native places the record.
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
        setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) = Unit

    override fun onVisibilityAggregated(isVisible: Boolean) {
        super.onVisibilityAggregated(isVisible)
        visible = isVisible
        update()
    }

    fun update() {
        invalidate()
        // The phone's "remove animations" setting.
        val animates = ValueAnimator.areAnimatorsEnabled()
        if (leaving && !animates) post(::finish)
        val move = visible && animates && !gone
        if (move == moving) return
        moving = move
        last = 0L
        val choreographer = Choreographer.getInstance()
        if (move) choreographer.postFrameCallback(this) else choreographer.removeFrameCallback(this)
    }

    private fun finish() {
        if (gone) return
        gone = true
        onGone(mapOf())
    }

    override fun doFrame(now: Long) {
        if (!moving) return
        // Capped, so a stutter doesn't make the rings jump.
        val seconds = if (last == 0L) 0f else ((now - last) / 1e9f).coerceAtMost(0.05f)
        last = now
        time += seconds
        if (leaving) {
            left += seconds
            boost += 14 * seconds
        } else {
            boost *= exp(-seconds / 0.45f)
        }
        // Colors repeat after `bands.size` rings and the direction of the turn after 2.
        phase = (phase + (SPEED * (1 + 2 * beat()) + boost) * seconds) % (2 * bands.size)
        val follow = 1 - exp(-seconds / 0.14f)
        bendX += (fingerX - bendX) * follow
        bendY += (fingerY - bendY) * follow
        invalidate()
        if (left >= LEAVE) {
            moving = false
            finish()
        } else {
            Choreographer.getInstance().postFrameCallback(this)
        }
    }

    /** From 1 on each beat down to 0. */
    private fun beat() = exp(-6 * (time / BEAT % 1))

    override fun onInterceptTouchEvent(event: MotionEvent) = true

    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (!moving || leaving) return false
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> {
                if (event.actionMasked == MotionEvent.ACTION_DOWN) {
                    boost += 3
                    performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                }
                // Farther than this, and rings near the record would cross.
                val far = minOf(width, height) * 0.2f
                val x = (event.x - middleX * density) * 0.5f
                val y = (event.y - middleY * density) * 0.5f
                val share = (far / hypot(x, y).coerceAtLeast(1f)).coerceAtMost(1f)
                fingerX = x * share
                fingerY = y * share
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                fingerX = 0f
                fingerY = 0f
            }
        }
        return true
    }

    /** The middle of the ring at [depth], 0 being the record. Rings far out follow the record later, so the tunnel winds. */
    private fun ringX(depth: Float) =
        middleX * density + sway(depth) * sin((time - depth * 0.35f) * 1.1f) + bendX * 0.8f.pow(depth)

    private fun ringY(depth: Float) =
        middleY * density + sway(depth) * cos((time - depth * 0.35f) * 0.83f) + bendY * 0.8f.pow(depth)

    private fun sway(depth: Float) = minOf(width, height) * 0.07f * (depth / 3 + 0.6f).coerceAtMost(1f)

    override fun dispatchDraw(canvas: Canvas) {
        val base = disc * density / 2
        if (base <= 0f || width == 0) return
        val reach = hypot(width.toFloat(), height.toFloat())
        // The waves cut into the last ring.
        val count = ceil(ln(reach / (base * (1 - WAVE))) / ln(GROWTH)).toInt()
        val out = floor(phase).toInt()
        for (i in count downTo 0) {
            val depth = i + phase - out
            val ring = Math.floorMod(i - out, 2 * bands.size)
            val band = bands[ring % bands.size]
            // Fades on its way out, where the text is.
            val edge = ColorUtils.blendARGB(edges[ring % edges.size], band, (0.1f + 0.75f * depth / count).coerceAtMost(1f))
            drawRing(canvas, base, depth, if (ring % 2 == 0) 1 else -1, band, edge)
        }

        getChildAt(0)?.let { record ->
            record.translationX = ringX(0f) - record.left - record.width / 2f
            record.translationY = ringY(0f) - record.top - record.height / 2f
            // Springs up as the screen opens.
            val grown = if (moving || time > 0f) 1 - exp(-6 * time) * cos(9 * time) else 1f
            val scale = grown * (1 + 0.05f * beat()) * (1 + 5 * left * left)
            record.scaleX = scale
            record.scaleY = scale
        }
        super.dispatchDraw(canvas)

        if (left > 0f || gone) {
            val share = if (gone) 1f else ((left - 0.2f) / (LEAVE - 0.25f)).coerceIn(0f, 1f)
            fill.color = cover
            canvas.drawCircle(ringX(0f), ringY(0f), reach * share * share, fill)
        }
    }

    private fun drawRing(canvas: Canvas, base: Float, depth: Float, turn: Int, band: Int, edge: Int) {
        val radius = base * GROWTH.pow(depth)
        val line = (2.5f + 0.8f * depth) * density
        val (x, y) = ringX(depth) to ringY(depth)
        if (Build.VERSION.SDK_INT < 29) {
            // No triangles on the GPU there, so its rings are round.
            fill.color = edge
            canvas.drawCircle(x, y, radius, fill)
            fill.color = band
            canvas.drawCircle(x, y, radius - line, fill)
            return
        }
        val inner = (depth - 1).coerceAtLeast(0f)
        // Under the next ring, whose waves reach in as far as this.
        val innerRadius = if (depth < 1) 0f else base * GROWTH.pow(inner) * (1 - 2 * WAVE)
        val (innerX, innerY) = ringX(inner) to ringY(inner)
        val wave = WAVE * (depth / 2.5f).coerceAtMost(1f)
        val (shiftX, shiftY) = (turn * time * 1.3f).let { cos(it) to sin(it) }
        for (i in 0 until POINTS) {
            val (dx, dy) = COS[i] to SIN[i]
            val rim = radius * (1 + wave * (LOBE_COS[i] * shiftX - LOBE_SIN[i] * shiftY))
            for (layer in 0 until LAYERS) {
                val at = i * LAYERS + layer
                // The last pixel of each color fades into the next, or the edges are jagged.
                val from = when (layer) {
                    0 -> innerRadius
                    1 -> rim - line - 1
                    2 -> rim - line
                    3 -> rim - 1
                    else -> rim
                }
                points[at * 2] = (if (layer == 0) innerX else x) + from * dx
                points[at * 2 + 1] = (if (layer == 0) innerY else y) + from * dy
                colors[at] = when (layer) {
                    0, 1 -> band
                    2, 3 -> edge
                    else -> edge and 0xFFFFFF
                }
            }
        }
        fill.color = Color.WHITE
        canvas.drawVertices(
            Canvas.VertexMode.TRIANGLES, points.size, points, 0, null, 0, colors, 0, TRIANGLES, 0, TRIANGLES.size, fill,
        )
    }

    private companion object {
        /** Seconds between two beats, 104 per minute. */
        const val BEAT = 0.577f

        /** Rings per second between beats. */
        const val SPEED = 0.42f

        /** Each ring's size next to the one inside it. */
        const val GROWTH = 1.36f

        /** How far a wave goes in and out, as a share of the radius. */
        const val WAVE = 0.06f
        const val LOBES = 11

        /** Seconds to rush out. */
        const val LEAVE = 0.95f

        const val POINTS = 176
        const val LAYERS = 5
        private const val STEP = 2 * PI.toFloat() / POINTS
        val COS = FloatArray(POINTS) { cos(it * STEP) }
        val SIN = FloatArray(POINTS) { sin(it * STEP) }
        val LOBE_COS = FloatArray(POINTS) { cos(it * LOBES * STEP) }
        val LOBE_SIN = FloatArray(POINTS) { sin(it * LOBES * STEP) }

        /** Rings of quads between the layers. */
        val TRIANGLES = ShortArray(POINTS * (LAYERS - 1) * 6).also { corners ->
            var at = 0
            for (i in 0 until POINTS) for (layer in 0 until LAYERS - 1) {
                val a = i * LAYERS + layer
                val b = (i + 1) % POINTS * LAYERS + layer
                for (corner in intArrayOf(a, a + 1, b, b, a + 1, b + 1)) corners[at++] = corner.toShort()
            }
        }
    }
}
