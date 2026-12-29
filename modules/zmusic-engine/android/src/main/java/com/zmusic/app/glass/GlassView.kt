package com.zmusic.app.glass

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import android.os.Build
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import androidx.core.view.children
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/**
 * A pane of glass. It draws the [GlassSource] behind it, tinted, with light on the rim.
 *
 * Android 13 bends the picture at the edge, Android 12 only blurs it. Older versions can't do either
 * at a usable speed, so there the pane is close to solid.
 */
class GlassView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext), ViewTreeObserver.OnPreDrawListener {
    var cornerRadius = 0f
    var tint = Color.TRANSPARENT

    /** How much of the tint covers the picture, from 0 to 1. */
    var strength = 0f

    private val density = resources.displayMetrics.density
    private val optics = if (Build.VERSION.SDK_INT >= 31) GlassOptics(density) else null
    private val shape = Path()
    private val sheen = Paint()
    private val rim = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        // Half of the line falls outside the shape and is clipped.
        strokeWidth = 2.4f * density
    }

    private var source: GlassSource? = null
    private val toGlass = Matrix()
    private val latest = Matrix()

    init {
        setWillNotDraw(false)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        // The pane's shadow falls outside of it, and some native parents would cut it off there.
        (parent.parent as? ViewGroup)?.clipChildren = false
        if (optics != null) viewTreeObserver.addOnPreDrawListener(this)
    }

    override fun onDetachedFromWindow() {
        viewTreeObserver.removeOnPreDrawListener(this)
        source = null
        super.onDetachedFromWindow()
    }

    /** The pane and what's behind it move apart in a scroll or an animation: draw it again when they do. */
    override fun onPreDraw(): Boolean {
        if (Build.VERSION.SDK_INT < 31) return true
        val source = source?.takeIf { it.isAttachedToWindow } ?: findSource().also { source = it } ?: return true
        latest.reset()
        source.transformMatrixToGlobal(latest)
        transformMatrixToLocal(latest)
        if (latest != toGlass) {
            toGlass.set(latest)
            invalidate()
        }
        return true
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        val (width, height) = w.toFloat() to h.toFloat()
        sheen.shader = LinearGradient(0f, 0f, 0f, height, white(0.16f), white(0.02f), Shader.TileMode.CLAMP)
        // The light comes from the top left and leaves at the bottom right.
        rim.shader = LinearGradient(
            0f, 0f, width.coerceAtMost(height * 3), height,
            intArrayOf(white(0.85f), white(0.18f), white(0.12f), white(0.5f)),
            floatArrayOf(0f, 0.35f, 0.65f, 1f),
            Shader.TileMode.CLAMP,
        )
    }

    override fun onDraw(canvas: Canvas) {
        val (w, h) = width.toFloat() to height.toFloat()
        if (w == 0f || h == 0f) return
        val radius = (cornerRadius * density).coerceAtMost(minOf(w, h) / 2)
        shape.rewind()
        shape.addRoundRect(0f, 0f, w, h, radius, radius, Path.Direction.CW)
        canvas.save()
        canvas.clipPath(shape)
        val picture = source?.picture
        val clear = Build.VERSION.SDK_INT >= 31 && canvas.isHardwareAccelerated && optics != null &&
            picture != null && picture.hasDisplayList()
        if (clear) optics!!.draw(canvas, picture!!, toGlass, width, height, radius)
        val cover = if (clear) strength else SOLID
        canvas.drawColor(Color.argb((cover * 255).toInt(), Color.red(tint), Color.green(tint), Color.blue(tint)))
        canvas.drawPaint(sheen)
        canvas.drawPath(shape, rim)
        canvas.restore()
    }

    /**
     * The nearest source that this pane isn't part of. A source can't contain a pane that shows it.
     * One that's narrower than the pane belongs to something else, like a style's sample.
     */
    private fun findSource(): GlassSource? {
        var child: View = this
        var parent = child.parent
        while (parent is ViewGroup) {
            for (i in parent.indexOfChild(child) - 1 downTo 0) {
                parent.getChildAt(i).firstSource()?.let { return it }
            }
            child = parent
            parent = child.parent
        }
        return null
    }

    private fun View.firstSource(): GlassSource? =
        if (this is GlassSource) takeIf { it.width >= this@GlassView.width }
        else (this as? ViewGroup)?.children?.firstNotNullOfOrNull { it.firstSource() }

    private fun white(alpha: Float) = Color.argb((alpha * 255).toInt(), 255, 255, 255)

    private companion object {
        const val SOLID = 0.94f
    }
}
