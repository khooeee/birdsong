package com.khooeee.birdsong.voice

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.network.VoiceClient
import com.khooeee.birdsong.ui.BirdsongIcons

/**
 * The header waveform toggles voice, shows the agent’s activity and explains failures.
 * The button is filled while live, gray while connecting and outlined when a tap moves voice here.
 */
@Composable
fun VoiceButton(voice: VoiceController, client: VoiceClient, sessionId: String) {
    val status by voice.status.collectAsStateWithLifecycle()
    val context = LocalContext.current
    // Starts either way: when refused, the controller says how to allow the mic.
    val askForMic = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        voice.start(client, sessionId)
    }
    val toggle = {
        val permission = Manifest.permission.RECORD_AUDIO
        when {
            status.isOn(sessionId) -> voice.stop()
            context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED -> voice.start(client, sessionId)
            else -> askForMic.launch(permission)
        }
    }

    val state = if (status.sessionId == sessionId) status.state else VoiceState.Off
    val elsewhere = status.voicedId.let { it != null && it != sessionId }
    val label = if (state != VoiceState.Off) "Stop voice" else if (elsewhere) "Move voice here" else "Start voice"
    if (state is VoiceState.Live) {
        val paused = status.micPaused
        val listen = { voice.toggleListening(sessionId) }
        if (paused) {
            FilledTonalIconButton(onClick = listen) { Icon(BirdsongIcons.MicOff, "Resume listening") }
        } else {
            IconButton(onClick = listen) { Icon(BirdsongIcons.Mic, "Stop listening") }
        }
    }
    when (state) {
        VoiceState.Off -> if (elsewhere) {
            OutlinedIconButton(onClick = toggle) { Icon(BirdsongIcons.Voice, label) }
        } else {
            IconButton(onClick = toggle) { Icon(BirdsongIcons.Voice, label) }
        }
        VoiceState.Connecting -> FilledTonalIconButton(onClick = toggle) { Icon(BirdsongIcons.Voice, label) }
        is VoiceState.Live -> FilledIconButton(onClick = toggle) { Icon(icon(state.activity), label) }
    }

    val error = status.error
    if (state == VoiceState.Off && error != null && status.sessionId == sessionId) {
        AlertDialog(
            onDismissRequest = voice::dismissError,
            confirmButton = {
                TextButton(onClick = {
                    voice.dismissError()
                    toggle()
                }) { Text("Try Again") }
            },
            dismissButton = { TextButton(onClick = voice::dismissError) { Text("OK") } },
            title = { Text("Voice stopped") },
            text = { Text(error) },
        )
    }
}

private fun icon(activity: VoiceActivity) = when (activity) {
    VoiceActivity.Idle -> BirdsongIcons.Voice
    VoiceActivity.Thinking -> BirdsongIcons.MoreHoriz
    VoiceActivity.Speaking -> BirdsongIcons.Speaking
}
