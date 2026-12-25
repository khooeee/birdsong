package com.khooeee.birdsong.share

import com.khooeee.birdsong.transcript.quotePromptPath

/**
 * The message a share sends, the way you'd paste it into the composer: the note, the link under its title, the text
 * as a quote and the images' paths on the Mac, a blank line apart.
 */
fun sharePrompt(note: String, items: SharedItems, imagePaths: List<String>): String = listOfNotNull(
    note.trim().ifEmpty { null },
    items.link?.let { listOfNotNull(it.title, it.url).joinToString("\n") },
    items.text?.lines()?.joinToString("\n") { "> $it" },
    imagePaths.takeIf { it.isNotEmpty() }?.joinToString(" ", transform = ::quotePromptPath),
).joinToString("\n\n")
