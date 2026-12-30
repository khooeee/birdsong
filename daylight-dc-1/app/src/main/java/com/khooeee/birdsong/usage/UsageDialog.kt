package com.khooeee.birdsong.usage

import android.os.SystemClock
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleStartEffect
import com.khooeee.birdsong.model.AgentUsage
import com.khooeee.birdsong.model.UsageAgent
import com.khooeee.birdsong.model.UsageResetCredit
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.scaledBy
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val REFRESH_MS = 60_000L

/** Usage and limits for every agent installed on the Mac, refreshed while the dialog is visible. */
@Composable
fun UsageDialog(client: BirdsongClient, onDismiss: () -> Unit) {
    var nextRefresh by remember { mutableLongStateOf(0L) }
    var reading by remember { mutableStateOf(false) }
    var agents by remember { mutableStateOf<List<UsageAgent>?>(null) }
    val usage = remember { mutableStateMapOf<String, AgentUsage>() }
    var error by remember { mutableStateOf<String?>(null) }
    var resetting by remember { mutableStateOf(false) }
    var resetNotice by remember { mutableStateOf<String?>(null) }
    // The agent kind and the reset the user has yet to confirm.
    var confirming by remember { mutableStateOf<Pair<String, UsageResetCredit>?>(null) }
    val scope = rememberCoroutineScope()

    val busy = reading || resetting || confirming != null

    // Keep the last values until the corresponding agents answer, even on a manual refresh.
    fun refresh() {
        if (reading || resetting || confirming != null) return
        reading = true
        nextRefresh = SystemClock.elapsedRealtime() + REFRESH_MS
        scope.launch {
            try {
                val list = client.usageAgents()
                agents = list
                error = null
                coroutineScope {
                    list.forEach { agent -> launch { usage[agent.agent] = readUsage(client, agent) } }
                }
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                error = e.message ?: "Couldn't read usage."
            } finally {
                reading = false
            }
        }
    }

    // Cancel only the wait when hidden. An overdue refresh runs once on return.
    if (!busy) {
        LifecycleStartEffect(nextRefresh) {
            val timer = scope.launch {
                delay(nextRefresh - SystemClock.elapsedRealtime())
                refresh()
            }
            onStopOrDispose { timer.cancel() }
        }
    }

    // Spends one reset on the Mac, then re-reads usage only if a credit was actually spent.
    fun spend(agent: String, credit: UsageResetCredit) {
        resetting = true
        resetNotice = null
        scope.launch {
            try {
                val message = resetOutcomeText(client.useResetCredit(agent, credit.id))
                resetNotice = message
                if (message == null) nextRefresh = 0L
            } catch (e: Exception) {
                e.rethrowIfCancelled()
                resetNotice = e.message ?: "Couldn't use reset."
            } finally {
                resetting = false
            }
        }
    }

    val now = System.currentTimeMillis()
    val scale = rememberTextScale().scale
    val baseTypography = MaterialTheme.typography
    val typography = remember(baseTypography, scale) { baseTypography.scaledBy(scale) }
    MaterialTheme(typography = typography) {
        AlertDialog(
            onDismissRequest = onDismiss,
            title = { Text("Usage") },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    resetNotice?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error) }
                    error?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                    val current = agents
                    when {
                        current == null -> if (error == null) CircularProgressIndicator()
                        current.isEmpty() -> Text("No agents with usage are installed on the Mac.")
                        else -> current.forEachIndexed { index, agent ->
                            if (index > 0) HorizontalDivider()
                            AgentUsageBlock(agent.name, usage[agent.agent], now, busy) { credit ->
                                confirming = agent.agent to credit
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
            dismissButton = {
                TextButton(enabled = !busy, onClick = ::refresh) {
                    Text(if (reading) "Reading…" else "Refresh")
                }
            },
        )

        confirming?.let { (agent, credit) ->
            AlertDialog(
                onDismissRequest = { confirming = null },
                title = { Text("Use this reset?") },
                text = { Text("${credit.title} restores your usage limits and can't be undone.") },
                confirmButton = {
                    TextButton(onClick = {
                        confirming = null
                        spend(agent, credit)
                    }) { Text("Use reset") }
                },
                dismissButton = { TextButton(onClick = { confirming = null }) { Text("Cancel") } },
            )
        }
    }
}

private suspend fun readUsage(client: BirdsongClient, agent: UsageAgent): AgentUsage =
    try {
        client.usage(agent.agent)
    } catch (e: Exception) {
        e.rethrowIfCancelled()
        AgentUsage(agent.agent, agent.name, error = e.message ?: "Couldn't read usage.")
    }
