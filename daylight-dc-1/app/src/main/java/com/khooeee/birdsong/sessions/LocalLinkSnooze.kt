package com.khooeee.birdsong.sessions

import androidx.compose.runtime.compositionLocalOf
import com.khooeee.birdsong.model.SnoozeType

/** Snoozes the open session on a pull request or issue link; null where links don't offer snoozes. */
internal val LocalLinkSnooze = compositionLocalOf<((link: GitHubSnoozeLink, type: SnoozeType) -> Unit)?> { null }
