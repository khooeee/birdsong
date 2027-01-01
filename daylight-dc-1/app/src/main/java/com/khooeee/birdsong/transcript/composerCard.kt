package com.khooeee.birdsong.transcript

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.theme.Spacing

/** The ink outline around what sits above the composer: requests, the workflow and background tasks. */
@Composable
internal fun Modifier.composerCard(): Modifier =
    fillMaxWidth()
        .padding(start = Spacing.m, end = Spacing.m, top = Spacing.s)
        .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, MaterialTheme.shapes.large)
