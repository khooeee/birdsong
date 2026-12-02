package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.khooeee.birdsong.model.Session

/** Continue with, for a session a usage limit stopped: the other agents, since its own is out of quota. */
@Composable
fun ContinueWithButton(session: Session, pinned: Boolean, actions: SessionActions) {
    var expanded by remember { mutableStateOf(false) }
    Box {
        TextButton(onClick = { expanded = true }) { Text("Continue with") }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            ContinueWithAgentItems(session, pinned, actions, onPicked = { expanded = false }, excluding = session.agent)
        }
    }
}
