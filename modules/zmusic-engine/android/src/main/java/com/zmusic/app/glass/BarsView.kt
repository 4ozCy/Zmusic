package com.zmusic.app.glass

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.view.Choreographer
import com.zmusic.app.playback.SoundLevels
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.sin

/**
 * Four bars that mark the current song in a list. They move to the music while [playing] and drop when
 * it's paused. Native, for the same reason as [RecordView].
 */
class BarsView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), Choreographer.FrameCallback {
    var fill = Color.BLACK
    var playing = false

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val heard = FloatArray(SoundLevels.BANDS)
    private val levels = FloatArray(BARS) { LOW }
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
        onVisibilityAggregated(false)
    }

    override fun onVisibilityAggregated(isVisible: Boolean) {
        super.onVisibilityAggregated(isVisible)
        visible = isVisible
        update()
    }

    fun update() {
        val animated = ValueAnimator.areAnimatorsEnabled()
        if (!animated) for (i in levels.indices) levels[i] = if (playing) STILL[i] else LOW
        invalidate()
        val move = visible && animated && !settled()
        if (move == moving) return
        moving = move
        last = 0L
        val choreographer = Choreographer.getInstance()
        if (move) choreographer.postFrameCallback(this) else choreographer.removeFrameCallback(this)
    }

    private fun settled() = !playing && levels.all { it == LOW }

    override fun doFrame(now: Long) {
        if (!moving) return
        val seconds = if (last == 0L) 0f else ((now - last) / 1e9f).coerceAtMost(0.05f)
        last = now
        time += seconds
        if (!playing || !SoundLevels.shared.read(heard, now)) heard.fill(0f)
        for (i in levels.indices) {
            // The sway keeps them alive in a quiet part, and in a loud one that never lets up.
            val sway = 0.6f + 0.4f * sin(time * (6 + i) + 2 * i)
            val sound = maxOf(heard[2 * i], heard[2 * i + 1])
            val target = if (playing) LOW + (0.25f + 0.53f * sound) * sway else LOW
            levels[i] += (target - levels[i]) * (1 - exp(-seconds / if (target > levels[i]) 0.04f else 0.16f))
            if (!playing && abs(levels[i] - LOW) < 0.01f) levels[i] = LOW
        }
        invalidate()
        moving = !settled()
        if (moving) Choreographer.getInstance().postFrameCallback(this)
    }

    override fun onDraw(canvas: Canvas) {
        val bar = width / (BARS + (BARS - 1) * GAP)
        paint.color = fill
        for (i in levels.indices) {
            val left = i * bar * (1 + GAP)
            canvas.drawRoundRect(left, height * (1 - levels[i]), left + bar, height.toFloat(), bar / 2, bar / 2, paint)
        }
    }

    private companion object {
        /** Two bands of sound each. */
        const val BARS = SoundLevels.BANDS / 2

        /** Between two bars, as a share of a bar. */
        const val GAP = 0.6f
        const val LOW = 0.22f

        /** With the phone's "remove animations" setting. */
        val STILL = floatArrayOf(0.55f, 1f, 0.7f, 0.4f)
    }
}
