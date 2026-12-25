package com.khooeee.birdsong.share

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.app.BirdsongApplication
import com.khooeee.birdsong.ui.theme.BirdsongTheme

/** Birdsong in other apps' share menus: a window over that app that sends a link, text or images to a session. */
class ShareActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val config = (application as BirdsongApplication).pairing.load()
        val shared = intent
        setContent {
            BirdsongTheme {
                if (config == null) {
                    ShareWindow("Pair Birdsong first", subtitle = null, onDismiss = ::finish) {
                        Text(
                            "Open Birdsong on this tablet and pair it with your Mac, then share again.",
                            Modifier.padding(24.dp),
                        )
                    }
                    return@BirdsongTheme
                }
                var items by remember { mutableStateOf<SharedItems?>(null) }
                LaunchedEffect(Unit) { items = readSharedItems(shared, contentResolver) }
                ShareScreen(config, items, onClose = ::finish) { session ->
                    Toast.makeText(this, "Sent to ${session.title}", Toast.LENGTH_SHORT).show()
                    finish()
                }
            }
        }
    }
}
