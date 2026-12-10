package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.Session

/** Whether a tag list holds [tag]. Tags ignore case, as on the Mac. */
fun List<String>.hasTag(tag: String): Boolean = any { it.equals(tag, ignoreCase = true) }

/** Every tag on the sessions, once each ignoring case, in alphabetical order. */
fun List<Session>.tagsInUse(): List<String> =
    flatMap { it.tags.orEmpty() }.distinctBy { it.lowercase() }.sortedWith(String.CASE_INSENSITIVE_ORDER)
