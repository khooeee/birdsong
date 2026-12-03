package com.khooeee.birdsong.schedules

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

/** Whether a schedule form is saving, and the error to show under it. */
class ScheduleFormState(private val scope: CoroutineScope) {
    var saving by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)

    /** Runs [save]; a failure shows its message, or [fallback] when it has none. */
    fun save(fallback: String, save: suspend () -> Unit) {
        saving = true
        error = null
        scope.launch {
            try {
                save()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                error = e.message ?: fallback
            } finally {
                saving = false
            }
        }
    }
}

@Composable
fun rememberScheduleFormState(): ScheduleFormState {
    val scope = rememberCoroutineScope()
    return remember(scope) { ScheduleFormState(scope) }
}
