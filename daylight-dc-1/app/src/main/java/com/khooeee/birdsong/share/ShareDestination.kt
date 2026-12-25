package com.khooeee.birdsong.share

import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent

/** Where Send goes: a session on the Mac, or a new one in a folder. */
sealed interface ShareDestination {
    data class ToSession(val session: Session) : ShareDestination

    data class NewSession(val agent: SessionAgent, val cwd: String) : ShareDestination
}
