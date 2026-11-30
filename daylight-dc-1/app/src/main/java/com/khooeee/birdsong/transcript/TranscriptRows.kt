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

    data class Steer(val turnId: String, val index: Int, val text: String) : TranscriptRow {
        override val key = "steer:$turnId:$index"
        override val contentType = "steer"
    }

    data class Prompt(val turn: RemoteTurn) : TranscriptRow {
        override val key = "prompt:${turn.id}"
        override val contentType = "prompt"
    }
}

internal fun transcriptRows(turns: List<RemoteTurn>): List<TranscriptRow> = buildList {
    for (turn in turns.asReversed()) {
        add(TranscriptRow.Reply(turn))
        for (index in turn.steers.indices.reversed()) {
            val text = turn.steers[index]
            if (text.isNotEmpty()) add(TranscriptRow.Steer(turn.id, index, text))
        }
        if (turn.agentStarted != true) add(TranscriptRow.Prompt(turn))
    }
}
