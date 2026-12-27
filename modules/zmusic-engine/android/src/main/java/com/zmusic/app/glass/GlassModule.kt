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

        View(RecordView::class) {
            Name("RecordView")
            Prop("disc") { view: RecordView, dp: Float -> view.disc = dp }
            Prop("vinyl") { view: RecordView, color: Color -> view.vinyl = color.toArgb() }
            Prop("ring") { view: RecordView, color: Color -> view.ring = color.toArgb() }
            Prop("playing") { view: RecordView, playing: Boolean -> view.playing = playing }
            OnViewDidUpdateProps { view: RecordView -> view.update() }
        }
    }
}
