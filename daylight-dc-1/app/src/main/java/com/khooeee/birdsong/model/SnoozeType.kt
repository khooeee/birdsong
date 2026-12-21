package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A choice from the desktop. New conditions can reuse an existing input form. */
@Serializable
data class SnoozeType(val type: String, val key: String, val label: String, val kind: String) {
    val supported: Boolean get() = kind in setOf("manual", "time", "session", "pullRequest", "issue")
}
