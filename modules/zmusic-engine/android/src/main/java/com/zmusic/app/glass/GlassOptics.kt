package com.zmusic.app.glass

import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Matrix
import android.graphics.RenderEffect
import android.graphics.RenderNode
import android.graphics.RuntimeShader
import android.graphics.Shader
import android.os.Build
import androidx.annotation.RequiresApi

/** Draws a picture the way a thick, rounded pane shows it: soft, richer in color, bent near the edge. */
@RequiresApi(31)
internal class GlassOptics(private val density: Float) {
    private val node = RenderNode("Glass")
    private val blur = BLUR * density

    /** The blur needs some of the picture around the pane, or the edge smears. */
    private val margin = (blur * 2).toInt()

    private var made: Triple<Int, Int, Float>? = null

    fun draw(canvas: Canvas, picture: RenderNode, toGlass: Matrix, width: Int, height: Int, radius: Float) {
        val size = Triple(width, height, radius)
        if (made != size) {
            made = size
            node.setPosition(0, 0, width + 2 * margin, height + 2 * margin)
            node.setRenderEffect(effect(width.toFloat(), height.toFloat(), radius))
        }
        val recording = node.beginRecording()
        try {
            recording.translate(margin.toFloat(), margin.toFloat())
            recording.concat(toGlass)
            recording.drawRenderNode(picture)
        } finally {
            node.endRecording()
        }
        canvas.save()
        canvas.translate(-margin.toFloat(), -margin.toFloat())
        canvas.drawRenderNode(node)
        canvas.restore()
    }

    private fun effect(width: Float, height: Float, radius: Float): RenderEffect {
        val soft = RenderEffect.createColorFilterEffect(
            ColorMatrixColorFilter(ColorMatrix().apply { setSaturation(SATURATION) }),
            RenderEffect.createBlurEffect(blur, blur, Shader.TileMode.CLAMP),
        )
        if (Build.VERSION.SDK_INT < 33) return soft
        val lens = RuntimeShader(LENS).apply {
            setFloatUniform("size", width, height)
            setFloatUniform("margin", margin.toFloat())
            setFloatUniform("radius", radius)
            setFloatUniform("bevel", minOf(BEVEL * density, height / 2))
            setFloatUniform("bend", BEND * density)
        }
        return RenderEffect.createChainEffect(RenderEffect.createRuntimeShaderEffect(lens, "picture"), soft)
    }

    private companion object {
        const val BLUR = 6f
        const val SATURATION = 1.5f
        const val BEVEL = 22f
        const val BEND = 34f

        /**
         * The face of the pane is flat and its edge is a quarter circle. Near the edge each point shows
         * the picture from further in, red a bit less than blue, and the sides that face the light glow.
         */
        const val LENS = """
uniform shader picture;
uniform float2 size;
uniform float margin;
uniform float radius;
uniform float bevel;
uniform float bend;

float outside(float2 p) {
    float2 q = abs(p) - size / 2 + radius;
    return length(max(q, 0)) + min(max(q.x, q.y), 0) - radius;
}

half4 main(float2 at) {
    float2 p = at - margin - size / 2;
    float slope = 1 - clamp(-outside(p) / bevel, 0, 1);
    if (slope <= 0) return picture.eval(at);
    float2 normal = float2(
        outside(p + float2(1, 0)) - outside(p - float2(1, 0)),
        outside(p + float2(0, 1)) - outside(p - float2(0, 1)));
    normal /= max(length(normal), 0.001);
    float2 shift = -normal * bend * (1 - sqrt(1 - slope * slope));
    half3 color = half3(
        picture.eval(at + shift * 0.92).r,
        picture.eval(at + shift).g,
        picture.eval(at + shift * 1.08).b);
    float glow = pow(slope, 4) * abs(dot(normal, float2(0.55, 0.83)));
    return half4(color + 0.22 * glow, 1);
}
"""
    }
}
