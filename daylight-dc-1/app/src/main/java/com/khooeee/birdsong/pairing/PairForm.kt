package com.khooeee.birdsong.pairing

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.ServerConfig
import com.khooeee.birdsong.network.ServerError
import kotlinx.coroutines.launch

private const val STEPS = """1. On your desktop app, open Birdsong Settings → Mobile.
2. To connect on the same local network, tick "Allow the mobile apps" on the local network.
3. To connect from anywhere, tick "Allow the mobile apps" over Tailscale, and run the tailscale server command it shows.
4. Under the one you ticked, click Copy Pairing Link and paste it here.

If the computer runs birdsong-server, run birdsong-server pair in its terminal instead."""

/** Paste the desktop's `birdsong://` link; Connect checks it before saving. */
@Composable
fun PairForm(
    prefill: String?,
    onPaired: (ServerConfig) -> Unit,
    modifier: Modifier = Modifier,
    savedServers: List<ServerConfig> = emptyList(),
) {
    var link by remember(prefill) { mutableStateOf(prefill.orEmpty()) }
    // Names a pasted or opened link's server: its saved name, else the one the desktop suggests.
    val suggestedName = { raw: String ->
        ServerConfig.parse(raw)?.let { config ->
            savedServers.firstOrNull { it.baseUrl == config.baseUrl }?.name ?: ServerConfig.suggestedName(raw)
        }
    }
    var name by remember(prefill) { mutableStateOf(prefill?.let(suggestedName).orEmpty()) }
    // The name last filled in from a link, so a later paste can replace it but never a name the user typed.
    var filledName by remember(prefill) { mutableStateOf(name) }
    val fillSuggestedName = {
        if (name.isEmpty() || name == filledName) {
            suggestedName(link)?.let {
                name = it
                filledName = it
            }
        }
    }
    // Renaming a saved connection renames it here too, or Connect would bring the old name back.
    LaunchedEffect(savedServers) { fillSuggestedName() }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    val connect = connect@{
        if (name.isBlank()) {
            error = "Enter a server name."
            return@connect
        }
        val config = ServerConfig.parse(link, name)
        if (config == null) {
            error = "That isn't a Birdsong link. Copy it from Birdsong's Settings → Mobile or birdsong-server pair."
            return@connect
        }
        error = null
        busy = true
        scope.launch {
            try {
                BirdsongClient(config).checkConnection()
                onPaired(config)
            } catch (e: Exception) {
                // An answer means the Mac was reached, so there is nothing to check.
                val hint = if (e is ServerError) "" else "\n${config.reachHint}"
                error = "Couldn't reach Birdsong: ${e.message}$hint"
            } finally {
                busy = false
            }
        }
        Unit
    }

    Column(modifier, verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text(STEPS, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
        OutlinedTextField(
            value = name,
            onValueChange = { name = it },
            modifier = Modifier.fillMaxWidth(),
            enabled = !busy,
            singleLine = true,
            placeholder = { Text("Server name (required)") },
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
        )
        OutlinedTextField(
            value = link,
            onValueChange = { changed ->
                link = changed
                fillSuggestedName()
            },
            modifier = Modifier.fillMaxWidth(),
            enabled = !busy,
            singleLine = true,
            placeholder = { Text("birdsong://…") },
            textStyle = MaterialTheme.typography.bodyLarge.copy(fontFamily = FontFamily.Monospace),
            keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Uri, imeAction = ImeAction.Go),
            keyboardActions = KeyboardActions(onGo = { connect() }),
        )
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Button(onClick = connect, enabled = !busy && link.isNotBlank()) { Text("Connect") }
            if (busy) CircularProgressIndicator(Modifier.size(24.dp), strokeWidth = 2.dp)
        }
        error?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
    }
}
