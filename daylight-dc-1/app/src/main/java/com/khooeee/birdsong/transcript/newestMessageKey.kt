package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.RemoteTurn

/** Changes when a prompt, steer or reply arrives or a turn ends, but not as a reply streams. Null with no turns. */
internal fun newestMessageKey(turns: List<RemoteTurn>): String? {
    val newest = turns.lastOrNull() ?: return null
    // Queued prompts wait below the turn that is still replying.
    val active = turns.lastOrNull { it.queued != true } ?: newest
    val reply = active.assistantEventId ?: if (active.assistant == null) "" else "reply"
    return "${newest.id}:${active.id}:${active.steers.size}:$reply:${active.status}"
}
