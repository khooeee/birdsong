package com.khooeee.birdsong.markdown

/** Only web and email links open; anything else stays plain text. */
internal fun isOpenableLink(destination: String): Boolean {
    val scheme = destination.substringBefore(':', "").lowercase()
    return scheme == "http" || scheme == "https" || scheme == "mailto"
}
