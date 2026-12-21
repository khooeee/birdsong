package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.SessionSnooze
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

/**
 * What a snooze waits for: "Snoozed until …", "Waiting for checks on owner/repo#12", "Waiting for owner/repo#12 to
 * merge or close", "Waiting for changes on owner/repo#3" or "Waiting for … to finish".
 */
internal fun SessionSnooze.label(): String {
    if (kind == SessionSnooze.Kind.Manual) return "Snoozed in ${group.orEmpty()}"
    if (kind == SessionSnooze.Kind.Issue) {
        return label ?: "Waiting for changes on ${GitHubIssue.parse(url.orEmpty())?.label ?: url.orEmpty()}"
    }
    afterSession?.let { return "Waiting for ${it.title} to finish" }
    pullRequest?.let { watch ->
        watch.label?.let { return it }
        val pr = GitHubPullRequest.parse(watch.url)?.label ?: watch.url
        return "Waiting for ${watch.condition} on $pr"
    }
    val at = Instant.ofEpochMilli((until ?: 0.0).toLong()).atZone(ZoneId.systemDefault())
    return "Snoozed until ${at.format(DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT))}"
}
