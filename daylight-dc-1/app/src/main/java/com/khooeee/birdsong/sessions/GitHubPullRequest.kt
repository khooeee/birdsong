package com.khooeee.birdsong.sessions

internal data class GitHubPullRequest(val url: String, val label: String) {
    companion object {
        private val pattern = Regex(
            """https://github\.com/([A-Za-z0-9_-]+)/([A-Za-z0-9_.-]+)/pull/([1-9][0-9]*)(?:[/?#][^\s]*)?""",
            RegexOption.IGNORE_CASE,
        )

        fun parse(input: String): GitHubPullRequest? {
            val match = pattern.matchEntire(input.trim()) ?: return null
            val (owner, repo, digits) = match.destructured
            val number = digits.toIntOrNull() ?: return null
            if (repo == "." || repo == "..") return null
            val repository = "$owner/$repo".lowercase()
            return GitHubPullRequest("https://github.com/$repository/pull/$number", "$repository#$number")
        }
    }
}
