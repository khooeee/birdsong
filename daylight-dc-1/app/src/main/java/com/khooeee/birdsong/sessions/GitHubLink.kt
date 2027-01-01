package com.khooeee.birdsong.sessions

/** An issue or pull request link on github.com or a GitHub Enterprise server, normalized, with its `owner/repo#12` label. */
internal data class GitHubLink(val url: String, val label: String) {
    companion object {
        private val issue = pattern("issues")
        private val pullRequest = pattern("pull")

        fun issue(input: String): GitHubLink? = parse(input, issue, "issues")

        fun pullRequest(input: String): GitHubLink? = parse(input, pullRequest, "pull")

        private fun pattern(path: String) = Regex(
            """https://([A-Za-z0-9.-]+)/([A-Za-z0-9_-]+)/([A-Za-z0-9_.-]+)/$path/([1-9][0-9]*)(?:[/?#][^\s]*)?""",
            RegexOption.IGNORE_CASE,
        )

        private fun parse(input: String, pattern: Regex, path: String): GitHubLink? {
            val match = pattern.matchEntire(input.trim()) ?: return null
            val (host, owner, repo, digits) = match.destructured
            val number = digits.toIntOrNull() ?: return null
            if (repo == "." || repo == "..") return null
            val repository = "$owner/$repo".lowercase()
            return GitHubLink("https://${host.lowercase()}/$repository/$path/$number", "$repository#$number")
        }
    }
}
