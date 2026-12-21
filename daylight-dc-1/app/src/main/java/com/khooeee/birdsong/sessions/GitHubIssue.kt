package com.khooeee.birdsong.sessions

/** A GitHub issue link, normalized, with its `owner/repo#12` label. */
internal data class GitHubIssue(val url: String, val label: String) {
    companion object {
        private val pattern = Regex(
            """https://github\.com/([A-Za-z0-9_-]+)/([A-Za-z0-9_.-]+)/issues/([1-9][0-9]*)(?:[/?#][^\s]*)?""",
            RegexOption.IGNORE_CASE,
        )

        fun parse(input: String): GitHubIssue? {
            val match = pattern.matchEntire(input.trim()) ?: return null
            val (owner, repo, digits) = match.destructured
            val number = digits.toIntOrNull() ?: return null
            if (repo == "." || repo == "..") return null
            val repository = "$owner/$repo".lowercase()
            return GitHubIssue("https://github.com/$repository/issues/$number", "$repository#$number")
        }
    }
}
