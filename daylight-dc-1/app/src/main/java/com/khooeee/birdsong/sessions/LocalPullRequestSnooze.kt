package com.khooeee.birdsong.sessions

import androidx.compose.runtime.compositionLocalOf
import com.khooeee.birdsong.model.PullRequestSnooze

/** Opens the open session's Snooze dialog filled in for a pull request; null where links don't offer snoozes. */
internal val LocalPullRequestSnooze = compositionLocalOf<((PullRequestSnooze) -> Unit)?> { null }
