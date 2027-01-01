package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import com.khooeee.birdsong.ui.HoldableTextButton

/**
 * New Session's Create button, with an arrow that opens a menu holding Create as Todo. Holding Create opens the same
 * menu. Without [offersTodo] it is Create alone.
 */
@Composable
internal fun CreateSessionButton(
    label: String,
    enabled: Boolean,
    offersTodo: Boolean,
    todoEnabled: Boolean,
    onCreate: () -> Unit,
    onCreateTodo: () -> Unit,
) {
    var menuOpen by remember { mutableStateOf(false) }
    val openMenu = { menuOpen = true }
    Box {
        Row(verticalAlignment = Alignment.CenterVertically) {
            HoldableTextButton(
                label,
                onClick = onCreate,
                onHold = openMenu.takeIf { offersTodo },
                holdLabel = MENU_LABEL,
                enabled = enabled,
            )
            if (offersTodo) {
                IconButton(
                    onClick = openMenu,
                    enabled = enabled,
                    colors = IconButtonDefaults.iconButtonColors(contentColor = MaterialTheme.colorScheme.primary),
                ) {
                    Icon(Icons.Filled.ArrowDropDown, contentDescription = MENU_LABEL)
                }
            }
        }
        DropdownMenu(expanded = menuOpen && offersTodo, onDismissRequest = { menuOpen = false }) {
            DropdownMenuItem(
                text = { Text("Create as Todo") },
                enabled = todoEnabled,
                onClick = {
                    menuOpen = false
                    onCreateTodo()
                },
            )
        }
    }
}

private const val MENU_LABEL = "More ways to create"
