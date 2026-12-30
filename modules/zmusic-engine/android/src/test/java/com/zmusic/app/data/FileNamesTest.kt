package com.zmusic.app.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class FileNamesTest {
    @Test
    fun splitsBaseAndExtension() {
        assertEquals("Song", FileNames.baseName("Song.mp3"))
        assertEquals("mp3", FileNames.extension("Song.mp3"))
        assertEquals("My.Live.Take", FileNames.baseName("My.Live.Take.flac"))
        assertEquals("README", FileNames.baseName("README"))
        assertEquals("", FileNames.extension("README"))
        assertEquals(".hidden", FileNames.baseName(".hidden"))
        assertEquals("", FileNames.extension(".hidden"))
    }

    @Test
    fun namesTheSongAfterItsFile() {
        assertEquals("Song", FileNames.titleFrom("Song.mp3", "Tagged title"))
        assertEquals("01 - Intro", FileNames.titleFrom("01 - Intro.flac", "Tagged title"))
        // A rename shows up as soon as the file name does.
        assertEquals("New name", FileNames.titleFrom("New name.mp3", "Tagged title"))
    }

    @Test
    fun fallsBackToTheTagWithoutAFileName() {
        assertEquals("Tagged title", FileNames.titleFrom(null, "Tagged title"))
        assertEquals("Tagged title", FileNames.titleFrom("", "Tagged title"))
        assertEquals("Tagged title", FileNames.titleFrom("   ", "Tagged title"))
    }

    @Test
    fun readsTheNameAServerGives() {
        assertEquals("Flickermood.m4a", FileNames.fromHeader("attachment; filename*=UTF-8''Flickermood.m4a"))
        assertEquals("A+B é.opus", FileNames.fromHeader("attachment; filename=\"x.opus\"; filename*=UTF-8''A+B%20%C3%A9.opus"))
        assertEquals("Song.opus", FileNames.fromHeader("attachment; filename=\"Song.opus\""))
        assertNull(FileNames.fromHeader(null))
        assertNull(FileNames.fromHeader("inline"))
        assertNull(FileNames.fromHeader("attachment; filename*=UTF-8''%zz.opus"))
    }

    @Test
    fun aServerCannotPickTheFolder() {
        assertEquals("_.._etc_x.opus", FileNames.fromHeader("attachment; filename*=UTF-8''..%2F..%2Fetc%2Fx.opus"))
        assertEquals("AC_DC_ Live_.opus", FileNames.fromHeader("attachment; filename*=UTF-8''AC%2FDC%3A%20Live%3F.opus"))
        val long = FileNames.fromHeader("attachment; filename*=UTF-8''" + "%F0%9F%8E%B5".repeat(100) + ".opus")!!
        assertEquals("\uD83C\uDFB5".repeat(58) + ".opus", long)
    }

    @Test
    fun keepsTheExtension() {
        assertEquals("New name.mp3", FileNames.rename("New name", "old.mp3"))
        assertEquals("New name.mp3", FileNames.rename("  New name  ", "old.mp3"))
        assertEquals("plain", FileNames.rename("plain", "noext"))
    }

    @Test
    fun typingTheExtensionDoesNotDoubleIt() {
        assertEquals("New.mp3", FileNames.rename("New.mp3", "old.mp3"))
        assertEquals("New.mp3", FileNames.rename("New.MP3", "old.mp3"))
        assertEquals("New.wav.mp3", FileNames.rename("New.wav", "old.mp3"))
    }

    @Test
    fun rejectsUnusableNames() {
        for (bad in listOf("", "   ", "a/b", "a\\b", "what?", "x:y", "quote\"", "<tag>", "pipe|", ".hidden", "tab\tname", ".mp3")) {
            assertNotNull("\"$bad\" should be rejected", FileNames.problem(bad, "old.mp3"))
            assertNull(FileNames.rename(bad, "old.mp3"))
        }
        assertNotNull(FileNames.problem("x".repeat(260), "old.mp3"))
    }

    @Test
    fun acceptsOrdinaryNames() {
        for (ok in listOf("Midnight City", "01 - Intro", "Café del Mar", "日本語", "a.b")) {
            assertNull("\"$ok\" should be accepted", FileNames.problem(ok, "old.mp3"))
        }
    }
}
