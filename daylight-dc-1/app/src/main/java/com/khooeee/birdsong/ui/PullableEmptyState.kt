package com.khooeee.birdsong.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/** An `EmptyState` inside a pull to refresh: scrollable, so a drag reaches the pull, yet still centered in the pane. */
@Composable
fun PullableEmptyState(text: String? = null, detail: String? = null, loading: Boolean = false) {
    BoxWithConstraints(Modifier.fillMaxSize()) {
        Box(Modifier.verticalScroll(rememberScrollState()).height(maxHeight)) {
            EmptyState(text, detail, loading)
        }
    }
}
