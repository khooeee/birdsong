package com.khooeee.birdsong.sessions

/** A pull request link on github.com or a GitHub Enterprise server, normalized, with its `owner/repo#12` label. */
internal data class GitHubPullRequest(val url: String, val label: String) {
    companion object {
        private val pattern = Regex(
            """https://([A-Za-z0-9.-]+)/([A-Za-z0-9_-]+)/([A-Za-z0-9_.-]+)/pull/([1-9][0-9]*)(?:[/?#][^\s]*)?""",
            RegexOption.IGNORE_CASE,
        )

        fun parse(input: String): GitHubPullRequest? {
            val match = pattern.matchEntire(input.trim()) ?: return null
            val (host, owner, repo, digits) = match.destructured
            val number = digits.toIntOrNull() ?: return null
            if (repo == "." || repo == "..") return null
            val repository = "$owner/$repo".lowercase()
            return GitHubPullRequest("https://${host.lowercase()}/$repository/pull/$number", "$repository#$number")
        }
    }
}
