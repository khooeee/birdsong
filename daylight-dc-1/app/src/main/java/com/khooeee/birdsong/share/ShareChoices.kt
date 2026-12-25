package com.khooeee.birdsong.share

import android.content.Context
import androidx.core.content.edit
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent

/** The last session, agent and folder you shared to, so the next share starts there. */
class ShareChoices(context: Context) {
    private val prefs = context.getSharedPreferences("share", Context.MODE_PRIVATE)

    val sessionId: String? get() = prefs.getString(LAST_SESSION, null)
    val agent: SessionAgent? get() = prefs.getString(LAST_AGENT, null)?.let(SessionAgent::fromRaw)
    val folder: String? get() = prefs.getString(LAST_FOLDER, null)

    fun remember(destination: ShareDestination, sentTo: Session) {
        prefs.edit {
            putString(LAST_SESSION, sentTo.id)
            if (destination is ShareDestination.NewSession) {
                putString(LAST_AGENT, destination.agent.raw)
                putString(LAST_FOLDER, destination.cwd)
            }
        }
    }

    private companion object {
        const val LAST_SESSION = "lastSession"
        const val LAST_AGENT = "lastAgent"
        const val LAST_FOLDER = "lastFolder"
    }
}
