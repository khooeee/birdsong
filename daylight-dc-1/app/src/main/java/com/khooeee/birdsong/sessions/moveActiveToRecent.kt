package com.khooeee.birdsong.sessions

/** Ctrl+D: unpins or unsnoozes the open session and opens its neighbor. Home and sessions in Recent stay put. */
fun MainViewModel.moveActiveToRecent(filter: SessionFilter) {
    val current = list.value ?: return
    val session = activeSession()?.takeUnless { it.isHome } ?: return
    val isPinned = current.pinned.any { it.id == session.id }
    if (!isPinned && !session.isSnoozed) return
    SessionNavigation.neighbor(current, session.id, filter)?.let(::select)
    if (isPinned) actions.setPinned(false, session.id) else actions.cancelSnoozeToRecent(session.id)
}
