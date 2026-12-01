package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.padding
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.theme.Spacing

private val railWidth = 2.dp

/**
 * The desktop's steer line: a rule at the card's left edge, with the card pushed in past it. It spans the card, or
 * the whole row toward a neighboring steer so a group reads as one line. Apply before PromptCard's own padding.
 */
internal fun Modifier.steerRail(color: Color, joinsAbove: Boolean, joinsBelow: Boolean): Modifier =
    drawBehind {
        val gap = Spacing.s.toPx()
        val top = if (joinsAbove) 0f else gap
        val bottom = if (joinsBelow) size.height else size.height - gap
        drawRect(color, Offset(Spacing.l.toPx(), top), Size(railWidth.toPx(), bottom - top))
    }.padding(start = railWidth + Spacing.m)
