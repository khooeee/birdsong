package com.khooeee.birdsong.share

/**
 * A new session's name until its agent names it: the start of the note, else the link's title or address, else the
 * text. Clipped like the Mac clips a first prompt.
 */
fun shareTitle(note: String, items: SharedItems): String {
    val source = listOfNotNull(note.trim().ifEmpty { null }, items.link?.title, items.link?.url, items.text).firstOrNull()
        ?: return "Shared screenshot"
    val flat = source.split(Regex("""\s+""")).filter { it.isNotEmpty() }.joinToString(" ")
    return if (flat.length > 60) flat.take(59) + "…" else flat
}
