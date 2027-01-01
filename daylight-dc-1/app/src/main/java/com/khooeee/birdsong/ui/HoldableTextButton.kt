package com.khooeee.birdsong.ui

import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow

/** A text button that can also be held, which TextButton lacks. Put the menu [onHold] opens in [menu]. */
@Composable
fun HoldableTextButton(
    label: String,
    onClick: () -> Unit,
    onHold: (() -> Unit)?,
    holdLabel: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    menu: @Composable BoxScope.() -> Unit = {},
) {
    Box(
        modifier
            .minimumInteractiveComponentSize()
            .clip(ButtonDefaults.textShape)
            .combinedClickable(
                enabled = enabled,
                role = Role.Button,
                onLongClickLabel = holdLabel.takeIf { onHold != null },
                onLongClick = onHold,
                onClick = onClick,
            )
            .defaultMinSize(ButtonDefaults.MinWidth, ButtonDefaults.MinHeight)
            .padding(ButtonDefaults.TextButtonContentPadding),
        contentAlignment = Alignment.Center,
    ) {
        val colors = ButtonDefaults.textButtonColors()
        Text(
            label,
            style = MaterialTheme.typography.labelLarge,
            color = if (enabled) colors.contentColor else colors.disabledContentColor,
            maxLines = 1,
            overflow = TextOverflow.MiddleEllipsis,
        )
        menu()
    }
}
