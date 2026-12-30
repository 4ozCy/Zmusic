package com.zmusic.app.glass

import android.content.Context
import android.graphics.Canvas
import android.graphics.RenderNode
import android.os.Build
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/**
 * Keeps a recording of what its children draw, so a [GlassView] in front of it can draw the same
 * thing again, blurred and bent. The recording points at the children's own ones, so a scroll or an
 * animation inside shows through the glass without a new recording.
 */
class GlassSource(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
    internal val picture: RenderNode? = if (Build.VERSION.SDK_INT >= 31) RenderNode("GlassSource") else null

    // ExpoView is a LinearLayout, which would put the children side by side. React Native places them.
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
        setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) = Unit

    override fun dispatchDraw(canvas: Canvas) {
        val picture = picture
        if (picture == null || Build.VERSION.SDK_INT < 31 || !canvas.isHardwareAccelerated) {
            return super.dispatchDraw(canvas)
        }
        picture.setPosition(0, 0, width, height)
        val recording = picture.beginRecording()
        try {
            super.dispatchDraw(recording)
        } finally {
            picture.endRecording()
        }
        canvas.drawRenderNode(picture)
    }
}
