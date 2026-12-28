package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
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
 * The app's logo with its bars dancing to a steady beat, and a tunnel of wavy rings that come out from
 * behind it. It starts as the splash screen's picture: the logo alone on [ground], in the middle. The
 * tunnel bends toward a finger, and a tap sends the rings faster. With [leaving] it rushes past, a hole
 * opens to what is under this view, and it calls [onGone].
 *
 * Each ring is a strip of triangles between two waves, as Android draws large shapes on the CPU.
 */
class TunnelView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    var bands = intArrayOf(Color.BLACK)
    /** The line around each band. */
    var edges = intArrayOf(Color.BLACK)
    var ground = Color.BLACK
    /** The logo's bars, and the one in the middle. */
    var ink = Color.WHITE
    var accent = Color.WHITE
    /** The logo's middle in dp. It glides to a new one. */
    var middleX = 0f
    var middleY = 0f
    var leaving = false
    /** It's in place, so the splash screen can go. */
    val onShow by EventDispatcher()
    val onGone by EventDispatcher()

    private val density = resources.displayMetrics.density
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val points = FloatArray(POINTS * LAYERS * 2)
    private val colors = IntArray(POINTS * LAYERS)
    private val hole = Path()

    private var visible = false
    /** The splash screen can hold back the first picture. The clock waits for it. */
    private var seen = false
    private var moving = false
    private var gone = false
    private var last = 0L
    private var time = 0f
    /** How many rings have come out, and the most there were: [phase] starts over. */
    private var phase = -1f
    private var most = 0
    /** Rings per second on top of the usual. It starts with a rush that fills the screen. */
    private var boost = 18f
    /** Seconds since it may leave. */
    private var left = 0f
    private var atX = 0f
    private var atY = 0f

    private var bendX = 0f
    private var bendY = 0f
    private var fingerX = 0f
    private var fingerY = 0f

    init {
        setWillNotDraw(false)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        post { onShow(mapOf()) }
    }

    override fun onVisibilityAggregated(isVisible: Boolean) {
        super.onVisibilityAggregated(isVisible)
        visible = isVisible
        update()
    }

    fun update() {
        if (time == 0f) {
            atX = middleX
            atY = middleY
        }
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
        val seconds = if (last == 0L || !seen) 0f else ((now - last) / 1e9f).coerceAtMost(0.05f)
        last = now
        time += seconds
        if (left > HOLD || leaving && time > SHOW) left += seconds else left = 0f
        if (left > HOLD) boost += 14 * seconds else boost *= exp(-seconds / 0.45f)
        // Colors repeat after `bands.size` rings and the direction of the turn after 2.
        phase = (phase + (SPEED * (1 + 2 * beat()) + boost) * seconds) % (2 * bands.size)
        most = maxOf(most, ceil(phase).toInt())
        val follow = 1 - exp(-seconds / 0.14f)
        bendX += (fingerX - bendX) * follow
        bendY += (fingerY - bendY) * follow
        val glide = 1 - exp(-seconds / 0.22f)
        atX += (middleX - atX) * glide
        atY += (middleY - atY) * glide
        invalidate()
        if (left >= HOLD + LEAVE) {
            moving = false
            finish()
        } else {
            Choreographer.getInstance().postFrameCallback(this)
        }
    }

    /** From 1 on each beat down to 0. */
    private fun beat() = exp(-6 * (time / BEAT % 1))

    override fun onTouchEvent(event: MotionEvent): Boolean {
        // Also while it leaves, so a finger can't reach the screen under it.
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> {
                if (event.actionMasked == MotionEvent.ACTION_DOWN) {
                    boost += 3
                    performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                }
                // Farther than this, and rings near the logo would cross.
                val far = minOf(width, height) * 0.2f
                val x = (event.x - atX * density) * 0.5f
                val y = (event.y - atY * density) * 0.5f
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

    /** The middle of the ring at [depth], 0 being the logo. Rings far out follow it later, so the tunnel winds. */
    private fun ringX(depth: Float) =
        atX * density + sway(depth) * sin((time - depth * 0.35f) * 1.1f) + bendX * 0.8f.pow(depth)

    private fun ringY(depth: Float) =
        atY * density + sway(depth) * cos((time - depth * 0.35f) * 0.83f) + bendY * 0.8f.pow(depth)

    /** Nothing at first, as the splash screen's logo stands still. */
    private fun sway(depth: Float) = (1 - exp(-time)) * minOf(width, height) * 0.07f * (depth / 3 + 0.6f).coerceAtMost(1f)

    override fun onDraw(canvas: Canvas) {
        if (gone || width == 0) return
        seen = true
        val (x, y) = ringX(0f) to ringY(0f)
        val reach = hypot(maxOf(x, width - x), maxOf(y, height - y))
        val rush = ((left - HOLD) / LEAVE).coerceIn(0f, 1f)
        canvas.save()
        if (rush > 0f) {
            hole.rewind()
            hole.addCircle(x, y, reach * rush.pow(2.4f), Path.Direction.CW)
            canvas.clipOutPath(hole)
        }
        canvas.drawColor(ground)
        val base = DISC / 2 * density
        // Far enough for the waves and for a tunnel that bends away.
        val far = ceil(ln((reach + minOf(width, height) * 0.3f) / (base * (1 - WAVE))) / ln(GROWTH)).toInt()
        val count = minOf(far, most - 1)
        val out = floor(phase).toInt()
        for (i in count downTo 0) {
            val depth = i + phase - out
            val ring = Math.floorMod(i - out, 2 * bands.size)
            val band = bands[ring % bands.size]
            // Fades on its way out, where the text is.
            val edge = ColorUtils.blendARGB(edges[ring % edges.size], band, (0.1f + 0.75f * depth / far).coerceAtMost(1f))
            drawRing(canvas, base, depth, if (ring % 2 == 0) 1 else -1, band, edge)
        }

        val pulse = (1 - exp(-3 * time)) * beat()
        val scale = (1 + 0.06f * pulse) * (1 + 6 * rush * rush)
        fill.color = ground
        canvas.drawCircle(x, y, base * scale, fill)
        val live = 1 - exp(-4 * time)
        for (i in BARS.indices) {
            val swing = 0.5f + 0.5f * sin(time * (5.1f + 1.3f * i) + 1.9f * i)
            val tall = BARS[i] / 2 * (1 + live * (0.5f * swing - 0.5f + 0.35f * pulse)) * density * scale
            val wide = BAR / 2 * density * scale
            val middle = x + (i - 2) * GAP * density * scale
            fill.color = if (i == 2) accent else ink
            canvas.drawRoundRect(middle - wide, y - tall, middle + wide, y + tall, wide, wide, fill)
        }
        canvas.restore()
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

        /** Seconds it shows at the least, waits after that in case [leaving] changes back, and takes to rush out. */
        const val SHOW = 1.3f
        const val HOLD = 0.15f
        const val LEAVE = 0.75f

        /** The logo in dp, as the splash screen shows it: the disc's diameter, the bars' heights, width and distance. */
        const val DISC = 156f
        val BARS = floatArrayOf(39.1f, 68.8f, 109.4f, 71.9f, 39.1f)
        const val BAR = 13f
        const val GAP = 22.15f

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
