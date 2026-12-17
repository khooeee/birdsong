package com.khooeee.birdsong.sessions

import androidx.compose.runtime.compositionLocalOf
import com.khooeee.birdsong.model.SnoozeType

/** Snoozes the open session on a pull request's URL; null where links don't offer snoozes. */
internal val LocalPullRequestSnooze = compositionLocalOf<((url: String, type: SnoozeType) -> Unit)?> { null }
