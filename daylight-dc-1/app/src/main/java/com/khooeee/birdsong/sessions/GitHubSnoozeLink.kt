package com.khooeee.birdsong.sessions

/** A pull request or issue link a session can snooze on. `kind` is the kind of snooze type that fits it. */
internal data class GitHubSnoozeLink(val url: String, val kind: String) {
    constructor(pr: GitHubPullRequest) : this(pr.url, "pullRequest")

    val host: String get() = url.removePrefix("https://").substringBefore('/')

    companion object {
        fun parse(input: String): GitHubSnoozeLink? =
            GitHubPullRequest.parse(input)?.let(::GitHubSnoozeLink)
                ?: GitHubIssue.parse(input)?.let { GitHubSnoozeLink(it.url, "issue") }
    }
}
