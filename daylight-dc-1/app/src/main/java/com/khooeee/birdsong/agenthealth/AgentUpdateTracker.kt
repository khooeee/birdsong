package com.khooeee.birdsong.agenthealth

import com.khooeee.birdsong.model.AgentUpdates
import com.khooeee.birdsong.model.FinishedAgentUpdate

/** Follows the Mac's agent CLI updates: which are running, and which results are new since the last copy seen. */
class AgentUpdateTracker {
    /** Agents with an update queued or running on the Mac, started from any device. */
    var running: Set<String> = emptySet()
        private set
    private var revision: Long? = null

    /**
     * Takes a newer copy and returns the updates that finished since the previous one, including any missed while
     * the stream was down. The first copy only sets the baseline, since older results aren't news.
     */
    fun apply(updates: AgentUpdates): List<FinishedAgentUpdate> {
        val seen = revision
        if (seen != null && updates.revision <= seen) return emptyList()
        revision = updates.revision
        running = updates.running.toSet()
        return if (seen == null) emptyList() else updates.results.filter { it.revision > seen }
    }
}
