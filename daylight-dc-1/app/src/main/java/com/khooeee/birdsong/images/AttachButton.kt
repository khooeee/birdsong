package com.khooeee.birdsong.images

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.UserAlert
import com.khooeee.birdsong.ui.theme.Spacing
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * The composer's paperclip: pick photos or draw a sketch, save them on the Mac, and hand back their paths there for
 * the prompt, like pasting an image on the desktop.
 */
@Composable
fun AttachButton(
    client: BirdsongClient,
    sessionId: String,
    onAttached: (List<String>) -> Unit,
    onAlert: (UserAlert) -> Unit,
    modifier: Modifier = Modifier,
) {
    val resolver = LocalContext.current.contentResolver
    val scope = rememberCoroutineScope()
    var menuOpen by remember { mutableStateOf(false) }
    var sketching by remember { mutableStateOf(false) }
    var uploading by remember(sessionId) { mutableStateOf(false) }
    val attach = { load: () -> List<PromptImage> ->
        uploading = true
        scope.launch {
            try {
                val images = withContext(Dispatchers.Default) { load() }
                onAttached(images.map { client.images.upload(it, sessionId) })
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                onAlert(UserAlert("Couldn't attach the image", e.message.orEmpty()))
            } finally {
                uploading = false
            }
        }
    }
    val pickPhotos = rememberLauncherForActivityResult(PickMultipleVisualMedia(MAX_PHOTOS)) { uris ->
        if (uris.isNotEmpty()) attach { uris.map { loadPickedImage(resolver, it) } }
    }
    val ink = MaterialTheme.colorScheme.onSurface
    Box(modifier) {
        OutlinedIconButton(
            onClick = { menuOpen = true },
            enabled = !uploading,
            modifier = Modifier.size(56.dp),
            border = BorderStroke(Spacing.ink, ink),
        ) {
            if (uploading) {
                CircularProgressIndicator(Modifier.size(22.dp), color = ink, strokeWidth = 2.dp)
            } else {
                Icon(BirdsongIcons.Attach, contentDescription = "Attach an image", modifier = Modifier.size(24.dp))
            }
        }
        DropdownMenu(expanded = menuOpen, onDismissRequest = { menuOpen = false }) {
            DropdownMenuItem(text = { Text("Photo…") }, onClick = {
                menuOpen = false
                pickPhotos.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly))
            })
            DropdownMenuItem(text = { Text("Sketch…") }, onClick = {
                menuOpen = false
                sketching = true
            })
        }
    }
    if (sketching) {
        SketchDialog(
            onAttach = { render ->
                sketching = false
                attach { listOf(render()) }
            },
            onDismiss = { sketching = false },
        )
    }
}

private const val MAX_PHOTOS = 5
