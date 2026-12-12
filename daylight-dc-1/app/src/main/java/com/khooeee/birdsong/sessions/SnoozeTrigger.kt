package com.khooeee.birdsong.sessions

/** `pullRequestCondition` is the PR condition the Mac watches; null when the trigger does not watch a PR. */
internal enum class SnoozeTrigger(val title: String, val pullRequestCondition: String? = null) {
    Manual("I wake it"),
    Time("a specific time"),
    AfterSession("another session finishes"),
    Checks("GitHub PR checks finish", "checks"),
    Approval("GitHub PR is approved", "approval"),
    Merge("GitHub PR is merged/closed", "merge"),
    CommitStatus("GitHub commit status changes", "commitStatus"),
}
