package com.zmusic.app.data

import org.junit.Assert.assertEquals
import org.junit.Test

class LaufeyTest {
    private fun check(expected: Boolean, title: String, seconds: Int = 100, artist: String = "Lyrics Channel") =
        assertEquals(title, expected, Laufey.sings(title, artist, seconds * 1000L))

    @Test
    fun findsHerNameInADownload() {
        check(true, "Laufey - Valentine (Official Audio)")
        check(true, "From The Start - Laufey (Lyrics)")
        check(true, "beabadoobee & LAUFEY _ A Night To Remember")
        check(true, "Laufey - Misty (cover)")
        check(true, "Something new", artist = "Laufey - Topic")
    }

    @Test
    fun findsHerSongsWithoutHerName() {
        check(true, "From The Start (Sped Up)")
        check(true, "From_The_Start")
        check(true, "I’ll Forget About You (In Time)")
        check(true, "Mr. Eclectic [Lyrics]")
        check(true, "Valentine (lyrics)", 170)
        check(true, "Bewitched - Lyrics", 246)
    }

    @Test
    fun leavesOtherSingersAlone() {
        check(false, "Valentine", 210)
        check(false, "Bewitched", 180)
        check(false, "Good Kid - From The Start", 170)
        check(false, "From The Start (Laufey cover)")
        check(false, "Laufey - From The Start (Karaoke)")
        check(false, "From The Start (cover)", 170)
        check(false, "Amber", 170)
    }
}
