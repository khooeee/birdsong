package com.khooeee.birdsong.schedules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.CronsSnapshot
import com.khooeee.birdsong.network.BirdsongClient
import kotlinx.coroutines.CancellationException

/** The Mac's crons: view them or add one, as on iOS. Other edits stay in the Mac's Settings. */
@Composable
fun CronsDialog(client: BirdsongClient, onDismiss: () -> Unit) {
    var revision by remember { mutableIntStateOf(0) }
    var crons by remember { mutableStateOf<CronsSnapshot?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var adding by remember { mutableStateOf(false) }

    LaunchedEffect(revision) {
        crons = null
        error = null
        try {
            crons = client.crons()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = e.message ?: "Couldn't read Crons."
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Crons") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                val loaded = crons
                when {
                    error != null -> Text(error.orEmpty(), style = MaterialTheme.typography.bodyMedium)
                    loaded == null -> CircularProgressIndicator()
                    adding -> AddCronForm(
                        client,
                        onSaved = {
                            adding = false
                            revision++
                        },
                        onCancel = { adding = false },
                    )
                    else -> CronList(loaded, onAdd = { adding = true })
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
        dismissButton = {
            if (!adding) {
                TextButton(enabled = error != null || crons != null, onClick = { revision++ }) { Text("Refresh") }
            }
        },
    )
}
