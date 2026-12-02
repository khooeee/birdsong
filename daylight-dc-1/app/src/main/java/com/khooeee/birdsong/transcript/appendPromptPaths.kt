package com.khooeee.birdsong.transcript

/** Adds image paths to the end of a draft as the desktop's paste does, quoting any with spaces or quotes. */
fun appendPromptPaths(draft: String, paths: List<String>): String {
    val chunk = paths.joinToString(" ") { path ->
        if (Regex("""[\s'"\\]""").containsMatchIn(path)) "\"${path.replace("\"", "\\\"")}\"" else path
    }
    val separator = if (draft.isEmpty() || draft.last().isWhitespace()) "" else " "
    return "$draft$separator$chunk "
}
