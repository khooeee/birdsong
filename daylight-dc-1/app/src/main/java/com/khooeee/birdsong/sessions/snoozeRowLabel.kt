package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.SessionSnooze

/** A row's snooze line: the soonest timed snooze, else the first PR watch, and how many more are pending. */
internal fun List<SessionSnooze>.rowLabel(): String? {
    val next = filter { it.until != null }.minByOrNull { it.until!! } ?: firstOrNull() ?: return null
    return if (size > 1) "${next.label()} · +${size - 1} more" else next.label()
}
