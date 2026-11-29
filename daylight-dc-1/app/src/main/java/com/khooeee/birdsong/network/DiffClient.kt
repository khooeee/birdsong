package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.GitDiffFile
import com.khooeee.birdsong.model.GitDiffScope
import com.khooeee.birdsong.model.GitDiffSnapshot
import com.khooeee.birdsong.model.GitFilePatch
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Read-only Git review for a session's worktrees on the paired Mac. */
class DiffClient(private val http: BirdsongHttp) {
    suspend fun snapshot(sessionId: String, scope: GitDiffScope): GitDiffSnapshot {
        val body = try {
            http.send(listOf("sessions", sessionId, "diff"), query = mapOf("scope" to scope.wire))
        } catch (e: ServerError) {
            if (e.status == 404 && e.serverMessage == "Not found") {
                throw ServerError(404, "Update Birdsong on your Mac to use Diff.")
            }
            throw e
        }
        return withContext(Dispatchers.Default) { BirdsongJson.decodeFromString(body) }
    }

    suspend fun patch(sessionId: String, root: String, file: GitDiffFile, scope: GitDiffScope, fullContext: Boolean): GitFilePatch {
        val query = buildMap {
            put("scope", scope.wire)
            put("root", root)
            put("path", file.path)
            put("fullContext", fullContext.toString())
            file.oldPath?.let { put("oldPath", it) }
        }
        val body = http.send(listOf("sessions", sessionId, "diff", "patch"), query = query)
        return withContext(Dispatchers.Default) { BirdsongJson.decodeFromString(body) }
    }
}
