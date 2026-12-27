package com.zmusic.app.glass

import android.graphics.Color
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GlassModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("ZmusicGlass")

        View(GlassSource::class) { Name("GlassSource") }

        View(GlassView::class) {
            Name("GlassView")
            Prop("cornerRadius") { view: GlassView, dp: Float -> view.cornerRadius = dp }
            Prop("tint") { view: GlassView, color: Color -> view.tint = color.toArgb() }
            Prop("strength") { view: GlassView, strength: Float -> view.strength = strength }
            OnViewDidUpdateProps { view: GlassView -> view.invalidate() }
        }
    }
}
