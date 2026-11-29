package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.DirListing
import com.khooeee.birdsong.model.FileContent
import com.khooeee.birdsong.model.FileWriteResult
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.WorkingFolder
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** A session's files on the Mac, limited to its working folders. Paths are absolute. */
class FileClient(private val http: BirdsongHttp) {
    /** The session's working folders as the Mac has them now. */
    suspend fun workingFolders(sessionId: String): List<WorkingFolder> =
        BirdsongJson.decodeFromString<Session>(http.send(listOf("sessions", sessionId))).workingFolders.orEmpty()

    suspend fun listFolder(path: String, sessionId: String): DirListing =
        BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "files"), query = mapOf("path" to path)))

    suspend fun read(path: String, sessionId: String): FileContent =
        BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "file"), query = mapOf("path" to path)))

    /** Saves `text`; refused with `conflict` if the file changed since `baseMtimeMs`. Null overwrites. */
    suspend fun write(path: String, text: String, baseMtimeMs: Double?, sessionId: String): FileWriteResult {
        val body = buildJsonObject {
            put("path", path)
            put("text", text)
            put("baseMtimeMs", baseMtimeMs)
        }
        return BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "file"), "PUT", body.toString()))
    }
}
