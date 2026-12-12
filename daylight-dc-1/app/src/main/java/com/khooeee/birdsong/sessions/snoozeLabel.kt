package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.SessionSnooze
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

/**
 * What a snooze waits for: "Snoozed until …", "Waiting for checks on owner/repo#12", "Waiting for owner/repo#12 to
 * merge or close" or "Waiting for … to finish".
 */
internal fun SessionSnooze.label(): String {
    if (kind == SessionSnooze.Kind.Manual) return "Snoozed in ${group.orEmpty()}"
    afterSession?.let { return "Waiting for ${it.title} to finish" }
    pullRequest?.let { watch ->
        val pr = GitHubPullRequest.parse(watch.url)?.label ?: watch.url
        return when (watch.condition) {
            "approval" -> "Waiting for approval on $pr"
            "merge" -> "Waiting for $pr to merge or close"
            "commitStatus" -> "Waiting for commit status on $pr"
            else -> "Waiting for checks on $pr"
        }
    }
    val at = Instant.ofEpochMilli((until ?: 0.0).toLong()).atZone(ZoneId.systemDefault())
    return "Snoozed until ${at.format(DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT))}"
}
