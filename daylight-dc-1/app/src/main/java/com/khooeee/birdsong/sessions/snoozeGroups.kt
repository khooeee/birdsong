package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionSnooze
import java.text.Collator

/** Names from the full rail, including sessions hidden by the current filter. */
internal fun List<Session>.snoozeGroups(): List<String> =
    mapNotNull { it.snooze?.takeIf { snooze -> snooze.kind == SessionSnooze.Kind.Manual }?.group }
        .distinct()
        .sortedWith(Collator.getInstance())
