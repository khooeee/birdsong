package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.AgentUpdates
import com.khooeee.birdsong.model.ComposerDraft
import com.khooeee.birdsong.model.FindInSessionsHit
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.model.RemoteTurnDetail
import com.khooeee.birdsong.model.SessionBookmarkSnapshot
import com.khooeee.birdsong.model.SessionList
import com.khooeee.birdsong.model.SnoozeType
import com.khooeee.birdsong.model.SystemLoad
import kotlinx.serialization.Serializable

/**
 * One server-sent event from `/events`, `/sessions/:id/events`, `/sessions/:id/turns/:turnId/events`, `/sessions/find`,
 * or `/agent-health/events`.
 */
sealed interface RemoteEvent {
    data class Sessions(val list: SessionList) : RemoteEvent
    data class Keybindings(val chords: Map<String, List<String>>) : RemoteEvent
    data class SnoozeTypes(val types: List<SnoozeType>) : RemoteEvent
    data class GitHubHosts(val hosts: List<String>) : RemoteEvent
    data class Reset(val turns: List<RemoteTurn>) : RemoteEvent
    data class Turn(val turn: RemoteTurn) : RemoteEvent
    data class Draft(val draft: ComposerDraft) : RemoteEvent
    data class Bookmarks(val snapshot: SessionBookmarkSnapshot) : RemoteEvent
    data class TurnDetail(val detail: RemoteTurnDetail) : RemoteEvent
    data class FindProgress(val scanned: Int, val total: Int, val matchCount: Int) : RemoteEvent
    data class FindChunk(val added: List<FindInSessionsHit>) : RemoteEvent
    data class FindDone(val stopped: Boolean) : RemoteEvent
    data class AgentUpdatesChanged(val updates: AgentUpdates) : RemoteEvent
    data class SystemLoadChanged(val load: SystemLoad) : RemoteEvent

    /** The turn was removed, so there is nothing to reconnect to. */
    data object TurnGone : RemoteEvent

    companion object {
        @Serializable
        private data class ResetBody(val turns: List<RemoteTurn> = emptyList())

        @Serializable
        private data class TurnBody(val turn: RemoteTurn)

        @Serializable
        private data class FindProgressBody(val scanned: Int = 0, val total: Int = 0, val matchCount: Int = 0)

        @Serializable
        private data class FindChunkBody(val added: List<FindInSessionsHit> = emptyList())

        @Serializable
        private data class FindDoneBody(val stopped: Boolean = false)

        /** null for event names this app does not know yet. */
        fun decode(name: String, data: String): RemoteEvent? = when (name) {
            "sessions" -> Sessions(BirdsongJson.decodeFromString<SessionList>(data))
            "keybindings" -> Keybindings(BirdsongJson.decodeFromString<Map<String, List<String>>>(data))
            "snoozeTypes" -> SnoozeTypes(BirdsongJson.decodeFromString<List<SnoozeType>>(data).filter { it.supported })
            "githubHosts" -> GitHubHosts(BirdsongJson.decodeFromString<List<String>>(data))
            "reset" -> Reset(BirdsongJson.decodeFromString<ResetBody>(data).turns)
            "turn" -> Turn(BirdsongJson.decodeFromString<TurnBody>(data).turn)
            "draft" -> Draft(BirdsongJson.decodeFromString<ComposerDraft>(data))
            "bookmarks" -> Bookmarks(BirdsongJson.decodeFromString<SessionBookmarkSnapshot>(data))
            "turnDetail" -> TurnDetail(BirdsongJson.decodeFromString<RemoteTurnDetail>(data))
            "turnGone" -> TurnGone
            "findProgress" -> {
                val body = BirdsongJson.decodeFromString<FindProgressBody>(data)
                FindProgress(body.scanned, body.total, body.matchCount)
            }
            "findChunk" -> FindChunk(BirdsongJson.decodeFromString<FindChunkBody>(data).added)
            "findDone" -> FindDone(BirdsongJson.decodeFromString<FindDoneBody>(data).stopped)
            "agentUpdates" -> AgentUpdatesChanged(BirdsongJson.decodeFromString<AgentUpdates>(data))
            "systemLoad" -> SystemLoadChanged(BirdsongJson.decodeFromString<SystemLoad>(data))
            else -> null
        }
    }
}
