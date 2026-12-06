package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.model.MessageBookmark

/** One transcript row. Listed for a bottom-up feed: reply, steers newest first, then the prompt. */
internal sealed interface TranscriptRow {
    val key: String
    val contentType: String
    val turnId: String
    val bookmarkEventId: String? get() = null

    data class Reply(val turn: RemoteTurn) : TranscriptRow {
        override val turnId = turn.id
        override val key = "reply:${turn.id}"
        override val contentType = "reply"
        override val bookmarkEventId = turn.assistantEventId?.takeUnless { turn.status == RemoteTurn.Status.Running }
    }

    /** [joinsAbove] and [joinsBelow] say whether an earlier or later steer shares its left line. */
    data class Steer(
        override val turnId: String,
        val index: Int,
        val text: String,
        val joinsAbove: Boolean = false,
        val joinsBelow: Boolean = false,
        override val bookmarkEventId: String? = null,
    ) : TranscriptRow {
        override val key = "steer:$turnId:$index"
        override val contentType = "steer"
    }

    data class Prompt(val turn: RemoteTurn) : TranscriptRow {
        override val turnId = turn.id
        override val key = "prompt:${turn.id}"
        override val contentType = "prompt"
        override val bookmarkEventId = turn.userEventId?.takeUnless { turn.queued == true }
    }

    /** Where Continue with moved the session to another agent. */
    data class Handoff(val turn: RemoteTurn) : TranscriptRow {
        override val turnId = turn.id
        override val key = "handoff:${turn.id}"
        override val contentType = "handoff"
    }
}

internal fun transcriptRows(turns: List<RemoteTurn>): List<TranscriptRow> = buildList {
    for (turn in turns.asReversed()) {
        if (turn.handoff == true) {
            add(TranscriptRow.Handoff(turn))
            continue
        }
        add(TranscriptRow.Reply(turn))
        val shown = turn.steers.indices.filter { turn.steers[it].isNotEmpty() }
        for (index in shown.reversed()) {
            val joinsAbove = index != shown.first()
            val joinsBelow = index != shown.last()
            add(TranscriptRow.Steer(turn.id, index, turn.steers[index], joinsAbove, joinsBelow, turn.steerEventIds.getOrNull(index)))
        }
        if (turn.agentStarted != true) add(TranscriptRow.Prompt(turn))
    }
}

internal fun bookmarkRowKey(turn: RemoteTurn?, bookmark: MessageBookmark): String? {
    if (turn == null) return null
    if (turn.userEventId == bookmark.eventId && turn.agentStarted != true) return "prompt:${turn.id}"
    if (turn.assistantEventId == bookmark.eventId) return "reply:${turn.id}"
    val steer = turn.steerEventIds.indexOf(bookmark.eventId)
    return if (turn.steers.getOrNull(steer)?.isNotEmpty() == true) "steer:${turn.id}:$steer" else null
}
