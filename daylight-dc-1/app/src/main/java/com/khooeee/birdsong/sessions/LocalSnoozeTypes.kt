package com.khooeee.birdsong.sessions

import androidx.compose.runtime.compositionLocalOf
import com.khooeee.birdsong.model.SnoozeType

/** The desktop's enabled snooze types in preference order; null until it sends them. */
internal val LocalSnoozeTypes = compositionLocalOf<List<SnoozeType>?> { null }
