package com.khooeee.birdsong.transcript

/** One image path as a prompt takes it, like the desktop's paste: quoted when it holds spaces, quotes or backslashes. */
fun quotePromptPath(path: String): String =
    if (Regex("""[\s'"\\]""").containsMatchIn(path)) "\"${path.replace("\"", "\\\"")}\"" else path
