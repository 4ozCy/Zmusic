package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.RenderNode
import android.graphics.Shader
import android.graphics.SweepGradient
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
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
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.sin
import kotlin.random.Random

/**
 * A vinyl record with its child as the label. It turns while [playing], and takes a moment to get up
 * to speed and to stop, like a real one.
 *
 * With room around the disc, a halo, sparks and notes move to the music there. With [progress], that room
 * shows how far the song is.
 *
 * Native, because a loop in Reanimated commits a new view tree for each frame. Android draws large
 * shapes on the CPU, so nothing here does that in each frame: the disc is a [Still], and the halo is
 * made of triangles.
 */
class RecordView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    /** The diameter in dp. */
    var disc = 0f
        set(value) {
            if (field == value) return
            field = value
            shade()
        }
    var vinyl = Color.BLACK
        set(value) {
            if (field != value) face.fresh = false
            field = value
        }
    var ring = Color.TRANSPARENT
    var halo = Color.TRANSPARENT
    var playing = false

    /** From 0 to 1, or less than 0 for none. */
    var progress = -1f

    /** Whether a finger can turn it. */
    var windable = false
    val onWind by EventDispatcher()

    private val density = resources.displayMetrics.density
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val shadow = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val shine = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val face = Still(::drawFace)
    private val sheen = Still(::drawSheen)

    private val blob = Path()
    private val mesh = FloatArray(POINTS * 3 * 2)
    private val meshColors = IntArray(POINTS * 3)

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
    private val notes = Array(NOTES) { Note() }
    private val single by lazy { stamp(SINGLE) }
    private val pair by lazy { stamp(PAIR) }
    private var nextNote = 0
    private var sinceNote = 0f

    private val tilt by lazy { Tilt(context) }

    private var held = false
    private var grip = 0f
    private var wound = 0f

    /** A picture that's drawn once and kept on the GPU. From Android 10; before that, it's drawn each time. */
    private class Still(private val picture: (Canvas, Float) -> Unit) {
        private val node = if (Build.VERSION.SDK_INT >= 29) {
            RenderNode("Still").apply { setUseCompositingLayer(true, null) }
        } else {
            null
        }
        var fresh = false

        /** Around the canvas's origin. */
        fun draw(canvas: Canvas, radius: Float, degrees: Float = 0f, alpha: Float = 1f) {
            if (Build.VERSION.SDK_INT < 29 || node == null || !canvas.isHardwareAccelerated) {
                canvas.save()
                canvas.rotate(degrees)
                picture(canvas, radius)
                canvas.restore()
                return
            }
            if (!fresh || !node.hasDisplayList()) {
                fresh = true
                val half = ceil(radius * SHADOW_REACH).toInt()
                node.setPosition(-half, -half, half, half)
                val recording = node.beginRecording()
                try {
                    recording.translate(half.toFloat(), half.toFloat())
                    picture(recording, radius)
                } finally {
                    node.endRecording()
                }
            }
            node.rotationZ = degrees
            node.alpha = alpha
            canvas.drawRenderNode(node)
        }
    }

    /** How the phone leans. */
    private class Tilt(context: Context) : SensorEventListener {
        private val sensors = context.getSystemService(SensorManager::class.java)
        private val gravity = sensors?.getDefaultSensor(Sensor.TYPE_GRAVITY) ?: sensors?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        private var heard: FloatArray? = null
        private val now = FloatArray(2)
        /** How you usually hold it. */
        private val rest = FloatArray(2)

        /** From -1 to 1: to the side, and up or down. */
        val side get() = now[0]
        val up get() = now[1]
        /** The same, from how you hold it. */
        val sideways get() = now[0] - rest[0]
        val upward get() = now[1] - rest[1]

        fun listen(on: Boolean) {
            if (on) {
                gravity?.let { sensors?.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
            } else {
                sensors?.unregisterListener(this)
                heard = null
            }
        }

        override fun onSensorChanged(event: SensorEvent) {
            val first = heard == null
            val share = heard ?: FloatArray(2).also { heard = it }
            for (i in share.indices) share[i] = (event.values[i] / SensorManager.GRAVITY_EARTH).coerceIn(-1f, 1f)
            if (first) for (start in arrayOf(now, rest)) share.copyInto(start)
        }

        override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

        fun step(seconds: Float) {
            val share = heard ?: return
            for (i in share.indices) {
                now[i] = ease(now[i], share[i], seconds, 0.12f)
                rest[i] = ease(rest[i], now[i], seconds, 1.5f)
            }
        }
    }

    private class Spark {
        var direction = 0f
        var away = 0f
        var pace = 0f
        var size = 0f
        var life = 0f
    }

    /** Starts behind the disc's edge and rises beside it. */
    private class Note {
        var paired = false
        /** 1 for the right, -1 for the left. */
        var side = 1f
        /** Where it starts, in radians above the disc's middle. */
        var start = 0f
        /** Where it ends, as shares of the view from its middle. */
        var out = 0f
        var up = 0f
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
        invalidate()
        // The phone's "remove animations" setting.
        val turn = visible && ValueAnimator.areAnimatorsEnabled() && (playing || speed > 0f)
        if (turn == turning) return
        turning = turn
        last = 0L
        if (dances()) tilt.listen(turn)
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
            lean(seconds)
            invalidate()
        }
        turning = speed > 0f || playing
        if (turning) Choreographer.getInstance().postFrameCallback(this) else if (dances()) tilt.listen(false)
    }

    /** The disc leans as you tilt the phone, then lies flat again in the new position. */
    private fun lean(seconds: Float) {
        tilt.step(seconds)
        rotationY = (LEAN * tilt.sideways).coerceIn(-LEAN_MOST, LEAN_MOST) * speed
        rotationX = (LEAN * tilt.upward).coerceIn(-LEAN_MOST, LEAN_MOST) * speed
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
        sinceNote += seconds
        val beat = kick > usual + 0.2f && sinceBeat > 0.2f
        // Quiet music gets notes too.
        if (playing && (beat && sinceNote > 0.5f || sinceNote > 1.6f)) release()
        if (beat) {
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
        for (note in notes) note.life -= seconds / NOTE_LIFE
    }

    private fun release() {
        sinceNote = 0f
        notes[nextNote].apply {
            paired = Random.nextInt(3) == 0
            side = if (nextNote % 2 == 0) -1f else 1f
            // The tonearm has the corner on the right, so those stay below it.
            val low = if (side > 0) 1f else 0f
            start = Random.nextFloat() * 0.6f - 0.6f * low
            out = 0.38f + Random.nextFloat() * 0.08f + 0.08f * low
            up = 0.34f + Random.nextFloat() * 0.08f - 0.2f * low
            size = (NOTE_SIZE - Random.nextFloat() * 12) * density
            life = 1f
        }
        nextNote = (nextNote + 1) % NOTES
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

    /** The gradients, around the middle of the disc. */
    private fun shade() {
        face.fresh = false
        sheen.fresh = false
        val radius = disc * density / 2
        if (radius <= 0f) return
        shadow.shader = RadialGradient(
            0f, radius * SHADOW_DROP, radius * 1.12f,
            intArrayOf(Color.argb(80, 0, 0, 0), Color.argb(80, 0, 0, 0), Color.argb(24, 0, 0, 0), Color.TRANSPARENT),
            floatArrayOf(0f, 0.84f, 0.92f, 1f), Shader.TileMode.CLAMP,
        )
        // Two bands of light across from each other, split into colors at their sides.
        val band = intArrayOf(
            Color.argb(0, 255, 90, 170), Color.argb(80, 255, 120, 170), Color.argb(80, 255, 214, 130), white(0.42f),
            Color.argb(80, 130, 240, 230), Color.argb(80, 150, 140, 255), Color.argb(0, 150, 140, 255),
        )
        val at = floatArrayOf(0.06f, 0.09f, 0.115f, 0.135f, 0.155f, 0.18f, 0.21f)
        shine.shader = SweepGradient(0f, 0f, band + band, at + FloatArray(at.size) { at[it] + 0.5f })
        shine.strokeWidth = radius * (1 - LABEL)
    }

    override fun dispatchDraw(canvas: Canvas) {
        val radius = disc * density / 2
        if (radius <= 0f) return
        // Whole pixels, or the kept pictures turn soft.
        val (x, y) = (width / 2).toFloat() to (height / 2).toFloat()
        val room = reach()
        canvas.save()
        canvas.translate(x, y)
        if (dances()) {
            drawHalo(canvas, radius, room, 1f, 0.5f)
            drawHalo(canvas, radius, room, 0.55f, 0.8f)
            drawSparks(canvas, radius, room)
            drawNotes(canvas, radius)
            val swell = 1 + 0.022f * bass
            canvas.scale(swell, swell)
        } else if (progress >= 0f) {
            val edge = radius + room - density / 2
            line.strokeWidth = 3 * density
            line.color = ring
            line.alpha = 50
            canvas.drawCircle(0f, 0f, edge, line)
            line.color = ring
            canvas.drawArc(-edge, -edge, edge, edge, -90f, 360f * progress, false, line)
        }
        // Shows until the label has its picture.
        fill.color = vinyl
        canvas.drawCircle(0f, 0f, radius * 0.9f, fill)
        // The label is a square and the vinyl covers its corners. Android 8 loses views that turn inside a round clip.
        canvas.translate(-x, -y)
        super.dispatchDraw(canvas)
        canvas.translate(x, y)
        face.draw(canvas, radius)
        // The light sways, as the record isn't quite flat, and stays where it is as you tilt the phone.
        val light = if (dances()) LIGHT * (tilt.side + tilt.up / 2) else 0f
        sheen.draw(canvas, radius, degrees = light + 7 * sin(time * 1.4f), alpha = 0.7f + 0.3f * bass)
        canvas.restore()
    }

    /** A soft shape around the disc: low notes push it out on one side, high ones on the other. */
    private fun drawHalo(canvas: Canvas, radius: Float, room: Float, share: Float, alpha: Float) {
        if (speed == 0f) return
        val triangles = Build.VERSION.SDK_INT >= 29
        fill.color = halo
        fill.alpha = (255 * alpha).toInt()
        val solid = fill.color
        blob.rewind()
        for (i in 0 until POINTS) {
            val turn = i.toFloat() / POINTS
            // Up the bands and back down, so the ends meet.
            val band = (1 - abs(2 * turn - 1)) * (bands.size - 1)
            val low = band.toInt().coerceAtMost(bands.size - 2)
            val level = bands[low] + (bands[low + 1] - bands[low]) * smooth(band - low)
            val ripple = 0.5f + 0.5f * sin(3 * TAU * turn + time * 2.2f)
            val out = radius + room * share * speed * (0.1f + 0.14f * ripple + 0.76f * level)
            val direction = turn * TAU + time * 0.5f
            val (dx, dy) = cos(direction) to sin(direction)
            if (!triangles) {
                if (i == 0) blob.moveTo(out * dx, out * dy) else blob.lineTo(out * dx, out * dy)
                continue
            }
            // From under the disc to the edge, and one more pixel to fade, or the edge is jagged.
            for (step in 0..2) {
                val at = i * 3 + step
                val from = when (step) { 0 -> radius * 0.95f; 1 -> out - 0.5f; else -> out + 1f }
                mesh[at * 2] = from * dx
                mesh[at * 2 + 1] = from * dy
                meshColors[at] = if (step == 2) solid and 0xFFFFFF else solid
            }
        }
        if (triangles) {
            fill.color = Color.WHITE
            canvas.drawVertices(
                Canvas.VertexMode.TRIANGLES, mesh.size, mesh, 0, null, 0, meshColors, 0, TRIANGLES, 0, TRIANGLES.size, fill,
            )
        } else {
            blob.close()
            canvas.drawPath(blob, fill)
        }
    }

    private fun drawSparks(canvas: Canvas, radius: Float, room: Float) {
        fill.color = ring
        for (spark in sparks) {
            if (spark.life <= 0f) continue
            val out = radius + room * spark.away.coerceAtMost(1f)
            fill.alpha = (255 * spark.life).toInt()
            canvas.drawCircle(out * cos(spark.direction), out * sin(spark.direction), spark.size * spark.life, fill)
        }
    }

    /** A picture of [shape], which takes the paint's color. Small paths that move come out jagged. */
    private fun stamp(shape: Path): Bitmap {
        val unit = NOTE_SIZE * density
        val side = ceil(STAMP.width() * unit).toInt()
        val picture = Bitmap.createBitmap(side, side, Bitmap.Config.ALPHA_8)
        val canvas = Canvas(picture)
        canvas.translate(side / 2f, side / 2f)
        canvas.scale(unit, unit)
        canvas.drawPath(shape, Paint(Paint.ANTI_ALIAS_FLAG))
        return picture
    }

    private fun drawNotes(canvas: Canvas, radius: Float) {
        fill.color = ring
        for (note in notes) {
            // They fade with the record's speed, or a pause would leave them in the air.
            val alpha = smooth((note.life / 0.4f).coerceIn(0f, 1f)) * speed
            if (alpha <= 0f) continue
            val gone = 1 - note.life
            val way = gone * (2 - gone)
            val (x, y) = radius * 0.88f * cos(note.start) to -radius * 0.88f * sin(note.start)
            val sway = sin(gone * 7 + note.start * 9)
            canvas.save()
            canvas.translate(
                note.side * (x + (width * note.out - x) * way) + sway * 4 * density,
                y + (-height * note.up - y) * way,
            )
            canvas.rotate(14 * sway)
            canvas.scale(note.size, note.size)
            fill.alpha = (255 * alpha).toInt()
            canvas.drawBitmap(if (note.paired) pair else single, null, STAMP, fill)
            canvas.restore()
        }
    }

    /** The disc with a hole for the label. */
    private fun drawFace(canvas: Canvas, radius: Float) {
        if (dances()) {
            // Short of the gradient's end, where the last pixels can come out dark.
            shadow.strokeWidth = radius * 0.25f
            canvas.drawCircle(0f, radius * SHADOW_DROP, radius * (SHADOW_REACH - SHADOW_DROP - 0.125f), shadow)
        }
        line.color = vinyl
        line.strokeWidth = radius * (1 - LABEL)
        canvas.drawCircle(0f, 0f, radius * (1 + LABEL) / 2, line)
        line.strokeWidth = density * 0.75f
        val grooves = (radius * (1 - LABEL) / (3.2f * density)).toInt()
        for (i in 1 until grooves) {
            // Each fifth one is a gap between two songs.
            line.color = if (i % 5 == 0) Color.argb(120, 0, 0, 0) else white(0.09f)
            canvas.drawCircle(0f, 0f, radius * (LABEL + (1 - LABEL) * i / grooves), line)
        }
        line.color = white(0.3f)
        canvas.drawCircle(0f, 0f, radius - line.strokeWidth / 2, line)
        fill.color = vinyl
        canvas.drawCircle(0f, 0f, radius * 0.045f, fill)
        canvas.drawCircle(0f, 0f, radius * 0.045f, line)
    }

    private fun drawSheen(canvas: Canvas, radius: Float) {
        val middle = radius * (1 + LABEL) / 2
        // Only the bands: a full circle shows a line where the gradient's ends meet.
        for (start in intArrayOf(21, 201)) {
            canvas.drawArc(-middle, -middle, middle, middle, start.toFloat(), 55f, false, shine)
        }
    }

    private fun smooth(share: Float) = share * share * (3 - 2 * share)

    private fun white(alpha: Float) = Color.argb((alpha * 255).toInt(), 255, 255, 255)

    private companion object {
        /** Goes to [target], most of the way in [over] seconds. */
        fun ease(value: Float, target: Float, seconds: Float, over: Float) =
            value + (target - value) * (1 - exp(-seconds / over))

        /** Degrees for a phone that goes from flat to upright: the disc's, the most it gets, and the light's. */
        const val LEAN = 40f
        const val LEAN_MOST = 16f
        const val LIGHT = 90f

        /** The label's share of the disc. `record.tsx` has the same one. */
        const val LABEL = 0.62f

        /** Degrees in a second. A real LP does 200, too fast to look at a cover. */
        const val TURN = 80f

        /** Seconds to get most of the way to full speed. */
        const val INERTIA = 0.45f
        const val TAU = 2 * PI.toFloat()
        const val POINTS = 90
        const val SPARKS = 36
        const val NOTES = 6

        /** Seconds a note is in the air. */
        const val NOTE_LIFE = 2.6f

        /** The largest one's height in dp. */
        const val NOTE_SIZE = 42f

        /** A note and some room around it. */
        val STAMP = RectF(-0.6f, -0.6f, 0.6f, 0.6f)

        /** An eighth note, one unit high around its middle. */
        val SINGLE = Path().apply {
            head(-0.1f, 0.35f)
            addRect(0.03f, -0.5f, 0.1f, 0.33f, Path.Direction.CW)
            moveTo(0.06f, -0.5f)
            cubicTo(0.12f, -0.24f, 0.44f, -0.2f, 0.3f, 0.1f)
            cubicTo(0.32f, -0.1f, 0.18f, -0.14f, 0.06f, -0.2f)
            close()
        }

        /** Two eighth notes under one beam. */
        val PAIR = Path().apply {
            head(-0.32f, 0.35f)
            head(0.28f, 0.25f)
            addRect(-0.19f, -0.36f, -0.12f, 0.33f, Path.Direction.CW)
            addRect(0.41f, -0.46f, 0.48f, 0.23f, Path.Direction.CW)
            moveTo(-0.19f, -0.4f)
            lineTo(0.48f, -0.5f)
            lineTo(0.48f, -0.3f)
            lineTo(-0.19f, -0.2f)
            close()
        }

        private fun Path.head(x: Float, y: Float) {
            val oval = Path().apply { addOval(x - 0.2f, y - 0.14f, x + 0.2f, y + 0.14f, Path.Direction.CW) }
            addPath(oval, Matrix().apply { setRotate(-22f, x, y) })
        }

        /** Where the shadow's middle is below the disc's, and where it ends, in radii. */
        const val SHADOW_DROP = 0.05f
        const val SHADOW_REACH = 1.15f

        /** Two rings of quads between the halo's three circles of points. */
        val TRIANGLES = ShortArray(POINTS * 12).also { corners ->
            var at = 0
            for (i in 0 until POINTS) for (step in 0..1) {
                val a = i * 3 + step
                val b = (i + 1) % POINTS * 3 + step
                for (corner in intArrayOf(a, a + 1, b, b, a + 1, b + 1)) corners[at++] = corner.toShort()
            }
        }

        /** Degrees the finger can slip before it turns the record, and between two ticks you feel. */
        const val SLOP = 4f
        const val TICK = 30f
    }
}
