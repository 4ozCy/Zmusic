package com.zmusic.app.data

import java.net.URLDecoder

/**
 * File name rules for renaming a song and for one the server names. Plain functions so they can be unit tested.
 *
 * The user edits the name without its extension; the extension of the current file is kept, so
 * a rename can never turn an .mp3 into something the player no longer recognises.
 */
object FileNames {
    /** Characters Android refuses on FAT and exFAT storage, which is what most SD cards use. */
    private const val FORBIDDEN = "/\\:*?\"<>|"
    private const val MAX_BYTES = 255

    /** "Song.mp3" -> "Song". A name without a dot is all base. A leading dot is not an extension. */
    fun baseName(fileName: String): String {
        val dot = fileName.lastIndexOf('.')
        return if (dot > 0) fileName.substring(0, dot) else fileName
    }

    /**
     * What the app calls a song: its file name without the extension, so renaming the file
     * renames the song. [fallback] (the title tag) is used only when there is no usable file
     * name, for example on rows stored before file names were kept.
     */
    fun titleFrom(fileName: String?, fallback: String): String {
        val base = fileName?.let(::baseName)?.trim()
        return if (base.isNullOrEmpty()) fallback else base
    }

    /** "Song.mp3" -> "mp3", or "" when there is none. */
    fun extension(fileName: String): String {
        val dot = fileName.lastIndexOf('.')
        return if (dot > 0 && dot < fileName.lastIndex) fileName.substring(dot + 1) else ""
    }

    /**
     * The full new name for [input] typed against [current], or null if [input] is not usable
     * (see [problem]). Typing the extension too ("New.mp3") does not double it.
     */
    fun rename(input: String, current: String): String? {
        if (problem(input, current) != null) return null
        val ext = extension(current)
        var base = input.trim()
        if (ext.isNotEmpty() && base.endsWith(".$ext", ignoreCase = true)) base = base.dropLast(ext.length + 1).trimEnd()
        return if (ext.isEmpty()) base else "$base.$ext"
    }

    /**
     * The file name in a Content-Disposition header, made safe to save: it comes from a server, and
     * may hold a path. Null when there is none.
     */
    fun fromHeader(header: String?): String? {
        val star = Regex("""filename\*\s*=\s*UTF-8'[^']*'([^;]+)""", RegexOption.IGNORE_CASE).find(header.orEmpty())?.groupValues?.get(1)
        val name = if (star != null) {
            // URLDecoder is for forms, where a plus is a space.
            runCatching { URLDecoder.decode(star.trim().replace("+", "%2B"), "UTF-8") }.getOrNull()
        } else {
            Regex("""filename\s*=\s*"?([^";]+)""", RegexOption.IGNORE_CASE).find(header.orEmpty())?.groupValues?.get(1)
        } ?: return null
        val clean = name.map { if (it in FORBIDDEN || it.code < 32 || it.code == 127) '_' else it }.joinToString("").trim().trimStart('.')
        val ext = extension(clean)
        if (ext.isEmpty()) return null
        var base = baseName(clean).trimEnd()
        // Room for " (1)", which goes behind a name that is taken.
        while (base.toByteArray(Charsets.UTF_8).size + ext.length > MAX_BYTES - 16) base = base.dropLast(1)
        if (base.lastOrNull()?.isHighSurrogate() == true) base = base.dropLast(1)
        return "$base.$ext"
    }

    /** Why [input] cannot be used as a new name for [current], in a sentence, or null if it can. */
    fun problem(input: String, current: String): String? {
        val ext = extension(current)
        var base = input.trim()
        if (ext.isNotEmpty() && base.endsWith(".$ext", ignoreCase = true)) base = base.dropLast(ext.length + 1).trimEnd()
        return when {
            base.isEmpty() -> "Type a name."
            base.any { it in FORBIDDEN } -> "Names can't contain / \\ : * ? \" < > |"
            base.any { it.code < 32 || it.code == 127 } -> "That name has a character files can't use."
            base.startsWith(".") -> "Names can't start with a dot. Android would hide the file."
            (if (ext.isEmpty()) base else "$base.$ext").toByteArray(Charsets.UTF_8).size > MAX_BYTES -> "That name is too long."
            else -> null
        }
    }
}
