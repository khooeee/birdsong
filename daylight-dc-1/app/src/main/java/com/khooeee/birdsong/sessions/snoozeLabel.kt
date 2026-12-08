package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.SessionSnooze
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

/** What one snooze waits for: "Snoozed until …", "Waiting for checks on owner/repo#12" or "Waiting for … to finish". */
internal fun SessionSnooze.label(): String {
    afterSession?.let { return "Waiting for ${it.title} to finish" }
    pullRequest?.let { watch ->
        val pr = GitHubPullRequest.parse(watch.url)?.label ?: watch.url
        return "Waiting for ${if (watch.waitsForApproval) "approval" else "checks"} on $pr"
    }
    val at = Instant.ofEpochMilli((until ?: 0.0).toLong()).atZone(ZoneId.systemDefault())
    return "Snoozed until ${at.format(DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT))}"
}
