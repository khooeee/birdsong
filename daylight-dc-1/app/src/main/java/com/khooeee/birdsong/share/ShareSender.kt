package com.khooeee.birdsong.share

import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.BirdsongClient

/**
 * Sends one share. It remembers the steps that worked, so Try Again carries on: a new session is made once and the
 * images are saved on the Mac once.
 */
class ShareSender(private val client: BirdsongClient, private val items: SharedItems) {
    /** A new session's agent failed to start. */
    class AgentFailed(message: String) : Exception(message)

    private var created: Session? = null
    private var imagePaths: List<String>? = null

    /** Returns the session it went to. */
    suspend fun send(note: String, destination: ShareDestination): Session {
        val session = session(destination, note)
        val paths = upload(session.id)
        client.sendPrompt(sharePrompt(note, items, paths), session.id, draftRevision = null)
        return session
    }

    private suspend fun session(destination: ShareDestination, note: String): Session = when (destination) {
        is ShareDestination.ToSession -> destination.session
        is ShareDestination.NewSession -> created ?: run {
            // The first message follows separately, so the images can be saved on the Mac first.
            val session = client.createSession(
                destination.agent, destination.cwd, pin = false, title = shareTitle(note, items),
                autoTitle = destination.agent.generatesTitles,
            )
            if (session.status == Session.Status.Error) throw AgentFailed(session.error ?: "The session failed to start.")
            session.also { created = it }
        }
    }

    /** The Mac keeps uploads in one folder whatever the session, so paths saved for one session work for another. */
    private suspend fun upload(sessionId: String): List<String> =
        imagePaths ?: items.images.map { client.images.upload(it, sessionId) }.also { imagePaths = it }
}
