package com.khooeee.birdsong.transcript

import android.content.SharedPreferences
import com.khooeee.birdsong.model.ComposerDraft
import com.khooeee.birdsong.network.BirdsongClient
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

/** Saved drafts and local edits waiting to reach the paired desktop. */
class Drafts(
    private val client: BirdsongClient,
    private val scope: CoroutineScope,
    private val cache: SharedPreferences,
) {
    private class Pending(val text: String)

    private class Entry(cached: String?) {
        var pending = cached?.let(::Pending)
        var saved: ComposerDraft? = null
        val text = MutableStateFlow(cached.orEmpty())
        var timer: Job? = null
        var writing: Job? = null

        fun publish() {
            text.value = pending?.text ?: saved?.text.orEmpty()
        }
    }

    private val entries = mutableMapOf<String, Entry>()
    private val prefix = "${client.config.baseUrl}|"

    private fun entry(id: String): Entry = entries.getOrPut(id) { Entry(cache.getString(prefix + id, null)) }

    fun text(id: String): StateFlow<String> = entry(id).text

    fun edit(id: String, text: String) {
        val entry = entry(id)
        setPending(id, entry, Pending(text))
        entry.publish()
        entry.timer?.cancel()
        entry.timer = scope.launch {
            delay(300)
            entry.timer = null
            flushSoon(id)
        }
    }

    fun receive(id: String, draft: ComposerDraft) {
        val entry = entry(id)
        val saved = entry.saved
        if (saved != null && draft.revision <= saved.revision) return
        entry.saved = draft
        entry.publish()
    }

    fun flushSoon(id: String) {
        scope.launch { flush(id) }
    }

    fun flushCached() {
        for (key in cache.all.keys) {
            if (key.startsWith(prefix)) flushSoon(key.removePrefix(prefix))
        }
    }

    suspend fun submit(id: String, text: String, action: suspend (Long?) -> Unit) {
        val entry = entry(id)
        val submitting = entry.pending
        flush(id)
        val revision = entry.saved?.takeIf { it.text == text }?.revision
        action(revision)
        if (entry.pending === submitting && submitting?.text == text) setPending(id, entry, null)
        if (revision != null && entry.saved?.revision == revision) entry.saved = ComposerDraft("", revision)
        entry.publish()
    }

    private suspend fun flush(id: String) {
        val entry = entry(id)
        entry.timer?.cancel()
        entry.timer = null
        entry.writing?.let {
            it.join()
            return
        }
        if (entry.pending == null) return
        val job = scope.launch { writePending(id, entry) }
        entry.writing = job
        job.invokeOnCompletion { if (entry.writing === job) entry.writing = null }
        job.join()
    }

    private suspend fun writePending(id: String, entry: Entry) {
        while (true) {
            val sending = entry.pending ?: return
            try {
                receive(id, client.drafts.save(id, sending.text))
            } catch (error: CancellationException) {
                throw error
            } catch (_: Exception) {
                // Keep the local edit for the next reconnect or edit.
                return
            }
            if (entry.pending === sending) setPending(id, entry, null)
            entry.publish()
        }
    }

    private fun setPending(id: String, entry: Entry, pending: Pending?) {
        entry.pending = pending
        cache.edit().putString(prefix + id, pending?.text).apply()
    }
}
