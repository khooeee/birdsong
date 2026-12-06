package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.RemoteTurn

/** One transcript row. Listed for a bottom-up feed: reply, steers newest first, then the prompt. */
internal sealed interface TranscriptRow {
    val key: String
    val contentType: String

    data class Reply(val turn: RemoteTurn) : TranscriptRow {
        override val key = "reply:${turn.id}"
        override val contentType = "reply"
    }

    /** [joinsAbove] and [joinsBelow] say whether an earlier or later steer shares its left line. */
    data class Steer(
        val turnId: String,
        val index: Int,
        val text: String,
        val joinsAbove: Boolean = false,
        val joinsBelow: Boolean = false,
    ) : TranscriptRow {
        override val key = "steer:$turnId:$index"
        override val contentType = "steer"
    }

    data class Prompt(val turn: RemoteTurn) : TranscriptRow {
        override val key = "prompt:${turn.id}"
        override val contentType = "prompt"
    }

    /** Where Continue with moved the session to another agent. */
    data class Handoff(val turn: RemoteTurn) : TranscriptRow {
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
            add(TranscriptRow.Steer(turn.id, index, turn.steers[index], joinsAbove, joinsBelow))
        }
        if (turn.agentStarted != true) add(TranscriptRow.Prompt(turn))
    }
}
