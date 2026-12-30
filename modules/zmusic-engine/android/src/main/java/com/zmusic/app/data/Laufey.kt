package com.zmusic.app.data

import java.text.Normalizer
import kotlin.math.abs

/** Finds Laufey's songs among files that name someone else, or nobody: a download names the channel. */
object Laufey {
    const val NAME = "Laufey"

    private const val SLACK_SECONDS = 3

    /** Titles that are hers alone, so a sped-up or cut version counts too. Others share the rest. */
    private val HERS_ALONE = setOf(
        "from the start", "street by street", "above the chinese restaurant", "dear soulmate",
        "what love will do to you", "just like chet", "everything i know about love",
        "questions for the universe", "california and me", "letter to my 13 year old self",
        "let you break my heart again", "castle in hollywood", "cuckoo ballet", "mr eclectic",
        "a cautionary tale", "i wait i wait i wait", "i ll forget about you",
    )

    private val songs = LAUFEY_SONGS.entries.groupBy({ plain(it.key) }, { it.value }).mapValues { it.value.flatten() }

    private val name = Regex("\\blaufey\\b")
    private val byOthers = Regex("\\b(karaoke|tutorial|tribute|cover by|covered by|laufey cover)\\b")
    private val cover = Regex("\\bcover\\b")

    /** Between an artist and a title. File names have "_" for "|". */
    private val separator = Regex("\\s+[-–—|_~•]+\\s+")

    fun sings(title: String, artist: String, durationMs: Long): Boolean {
        val all = plain(title)
        if (byOthers.containsMatchIn(all)) return false
        val parts = title.replace(Regex("[(\\[].*?([)\\]]|$)"), " ").trim().split(separator).map(::plain)
        val first = parts.first()
        // She sings covers herself: "Laufey - Misty (cover)".
        if (name.containsMatchIn(first)) return true
        if (cover.containsMatchIn(all)) return false
        if (name.containsMatchIn(all) || name.containsMatchIn(plain(artist))) return true
        // Only in front: "Good Kid - From The Start" is Good Kid's.
        val lengths = songs[first] ?: return false
        return (first in HERS_ALONE && parts.size == 1) || lengths.any { abs(it - durationMs / 1000.0) <= SLACK_SECONDS }
    }

    /** Small letters and digits, one space between words. */
    private fun plain(text: String): String =
        Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{Mn}+"), "").lowercase()
            .replace(Regex("[^\\p{L}\\p{N}]+"), " ").trim()
}
