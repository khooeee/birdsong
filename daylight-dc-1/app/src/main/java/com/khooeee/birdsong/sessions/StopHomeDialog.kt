package com.khooeee.birdsong.sessions

import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable

/** Asks before Start Fresh replaces a Home chat that is working, with the desktop's words. */
@Composable
fun StopHomeDialog(onConfirm: () -> Unit, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Home is working.") },
        text = { Text("This stops its turn and starts a new Home chat. Find in History still has the old one.") },
        confirmButton = { TextButton(onClick = onConfirm) { Text("Start Fresh") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}
