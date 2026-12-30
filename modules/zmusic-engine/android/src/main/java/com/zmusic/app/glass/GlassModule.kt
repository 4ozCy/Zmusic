package com.zmusic.app.glass

import android.graphics.Color
import com.facebook.react.common.assets.ReactFontManager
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
            Prop("halo") { view: RecordView, color: Color -> view.halo = color.toArgb() }
            Prop("playing") { view: RecordView, playing: Boolean -> view.playing = playing }
            Prop("progress") { view: RecordView, progress: Float -> view.progress = progress }
            Prop("windable") { view: RecordView, windable: Boolean -> view.windable = windable }
            Events("onWind")
            OnViewDidUpdateProps { view: RecordView -> view.update() }
        }

        View(BarsView::class) {
            Name("BarsView")
            Prop("fill") { view: BarsView, color: Color -> view.fill = color.toArgb() }
            Prop("playing") { view: BarsView, playing: Boolean -> view.playing = playing }
            OnViewDidUpdateProps { view: BarsView -> view.update() }
        }

        View(SceneryView::class) {
            Name("SceneryView")
            Prop("shape") { view: SceneryView, path: String -> view.shape = path }
            Prop("fill") { view: SceneryView, color: Color -> view.fill = color.toArgb() }
            Prop("count") { view: SceneryView, count: Int -> view.count = count }
            Prop("grain") { view: SceneryView, dp: Float -> view.grain = dp }
            Prop("windX") { view: SceneryView, dp: Float -> view.windX = dp }
            Prop("windY") { view: SceneryView, dp: Float -> view.windY = dp }
            Prop("flaps") { view: SceneryView, flaps: Boolean -> view.flaps = flaps }
            OnViewDidUpdateProps { view: SceneryView -> view.update() }
        }

        View(ShoreView::class) {
            Name("ShoreView")
            Prop("fill") { view: ShoreView, color: Color -> view.fill = color.toArgb() }
            Prop("edge") { view: ShoreView, color: Color -> view.edge = color.toArgb() }
            Prop("crest") { view: ShoreView, dp: Float -> view.crest = dp }
            Prop("shape") { view: ShoreView, shape: String -> view.shape = shape }
            Prop("playing") { view: ShoreView, playing: Boolean -> view.playing = playing }
            OnViewDidUpdateProps { view: ShoreView -> view.update() }
        }

        View(TunnelView::class) {
            Name("TunnelView")
            Prop("bands") { view: TunnelView, colors: List<Color> -> view.bands = colors.map { it.toArgb() }.toIntArray() }
            Prop("edges") { view: TunnelView, colors: List<Color> -> view.edges = colors.map { it.toArgb() }.toIntArray() }
            Prop("ground") { view: TunnelView, color: Color -> view.ground = color.toArgb() }
            Prop("ink") { view: TunnelView, color: Color -> view.ink = color.toArgb() }
            Prop("accent") { view: TunnelView, color: Color -> view.accent = color.toArgb() }
            Prop("middleX") { view: TunnelView, dp: Float -> view.middleX = dp }
            Prop("middleY") { view: TunnelView, dp: Float -> view.middleY = dp }
            Prop("leaving") { view: TunnelView, leaving: Boolean -> view.leaving = leaving }
            Events("onShow", "onGone")
            OnViewDidUpdateProps { view: TunnelView -> view.update() }
        }

        View(FaderBoard::class) {
            Name("FaderBoard")
            Prop("gains") { view: FaderBoard, gains: List<Float> -> view.gains = gains }
            Prop("on") { view: FaderBoard, on: Boolean -> view.on = on }
            Prop("playing") { view: FaderBoard, playing: Boolean -> view.playing = playing }
            Prop("fill") { view: FaderBoard, color: Color -> view.fill = color.toArgb() }
            Prop("ink") { view: FaderBoard, color: Color -> view.ink = color.toArgb() }
            Prop("text") { view: FaderBoard, color: Color -> view.text = color.toArgb() }
            Prop("track") { view: FaderBoard, color: Color -> view.track = color.toArgb() }
            Prop("rest") { view: FaderBoard, color: Color -> view.rest = color.toArgb() }
            Prop("cornerRadius") { view: FaderBoard, radius: Float -> view.cornerRadius = radius }
            Prop("fontFamily") { view: FaderBoard, name: String ->
                view.typeface = ReactFontManager.getInstance().getTypeface(name, 800, false, view.context.assets)
            }
            Events("onSet")
            OnViewDidUpdateProps { view: FaderBoard -> view.update() }
        }
    }
}
