package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent

/** "folder · agent" so sessions with similar titles are tellable apart; the agent alone when the cwd has no name. */
fun sessionSubtitle(session: Session): String {
    val agent = SessionAgent.labelFor(session.agent)
    val folder = session.cwd.split('/').lastOrNull { it.isNotEmpty() } ?: return agent
    return "$folder · $agent"
}
