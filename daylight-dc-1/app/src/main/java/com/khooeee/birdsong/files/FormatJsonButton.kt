package com.khooeee.birdsong.files

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue

/** A JSON file's Format menu: Prettify or Stringify the text as currently edited. */
@Composable
fun FormatJsonButton(onFormat: (pretty: Boolean) -> Unit) {
    var open by remember { mutableStateOf(false) }
    val pick: (Boolean) -> Unit = { pretty ->
        open = false
        onFormat(pretty)
    }
    Box {
        TextButton(onClick = { open = true }) { Text("Format") }
        DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
            DropdownMenuItem(text = { Text("Prettify") }, onClick = { pick(true) })
            DropdownMenuItem(text = { Text("Stringify") }, onClick = { pick(false) })
        }
    }
}
