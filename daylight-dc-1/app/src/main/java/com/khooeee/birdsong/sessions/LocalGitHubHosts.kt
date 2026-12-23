package com.khooeee.birdsong.sessions

import androidx.compose.runtime.compositionLocalOf

/** Servers the desktop's GitHub CLI is signed in to, whose links can be snoozed on. */
internal val LocalGitHubHosts = compositionLocalOf { listOf("github.com") }
