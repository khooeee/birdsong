package com.khooeee.birdsong.agenthealth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.AgentHealth

/** One agent in the Agent Health dialog: installed and latest versions, install source, adapter, sign-in and Update. */
@Composable
fun AgentHealthBlock(
    name: String,
    health: AgentHealth?,
    readError: String?,
    note: AgentUpdateNote?,
    /** This agent is updating on the Mac. */
    updating: Boolean,
    /** Some agent is updating; the Mac runs one update at a time. */
    updateBusy: Boolean,
    onUpdate: () -> Unit,
) {
    val dim = MaterialTheme.colorScheme.onSurfaceVariant
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(name, style = MaterialTheme.typography.titleSmall)
        when {
            readError != null -> Text(readError, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error)
            health == null -> Text("Checking…", style = MaterialTheme.typography.bodyMedium, color = dim)
            health.path == null -> Text("Not installed", style = MaterialTheme.typography.bodyMedium, color = dim)
            else -> InstalledDetails(health)
        }
        if (health != null && (updating || (health.updateAvailable == true && health.updateCommand != null))) {
            OutlinedButton(enabled = !updateBusy, onClick = onUpdate) { Text(if (updating) "Updating…" else "Update") }
            health.updateCommand?.let { Text("Runs $it", style = MaterialTheme.typography.bodySmall, color = dim) }
        }
        note?.let {
            val color = if (it.ok) dim else MaterialTheme.colorScheme.error
            Text(it.message, style = MaterialTheme.typography.bodySmall, color = color)
        }
    }
}

@Composable
private fun InstalledDetails(health: AgentHealth) {
    val dim = MaterialTheme.colorScheme.onSurfaceVariant
    Text(versionText(health), style = MaterialTheme.typography.bodyMedium)
    if (health.updateAvailable == true) {
        Text("Outdated", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Bold)
    }
    val extra = listOfNotNull(health.source, health.adapterVersion?.let { "ACP adapter $it" })
    if (extra.isNotEmpty()) Text(extra.joinToString(" · "), style = MaterialTheme.typography.bodySmall, color = dim)
    val signIn = health.signIn
    val state = when (signIn.state) {
        "signedIn" -> "Signed in"
        "signedOut" -> "Not signed in"
        else -> "Sign-in unknown"
    }
    val signInColor = if (signIn.state == "signedOut") MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface
    Text(listOfNotNull(state, signIn.detail).joinToString(" · "), style = MaterialTheme.typography.bodyMedium, color = signInColor)
    if (signIn.state != "signedIn") {
        Text("Run ${health.loginCommand} in a terminal on the Mac to sign in.", style = MaterialTheme.typography.bodySmall, color = dim)
    }
}

private fun versionText(health: AgentHealth): String {
    val installed = health.version ?: "Unknown version"
    val latest = health.latestVersion ?: return "$installed · Couldn't check latest"
    if (health.version != null && health.updateAvailable == null) return "$installed · Latest $latest · Couldn't compare"
    return "$installed · Latest $latest"
}
