package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.DiagramImage
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class DiagramClient(private val http: BirdsongHttp) {
    /**
     * Mermaid source drawn by the Mac as desktop shows it, [scale] pixels to a dp or fewer when it is very large.
     * Throws a 422 `ServerError` when the source has a mistake; Macs without `POST /diagrams` throw a 404.
     */
    suspend fun draw(source: String, dark: Boolean, scale: Float): DiagramImage {
        val body = buildJsonObject {
            put("source", source)
            put("theme", if (dark) "dark" else "light")
            put("scale", scale)
        }
        return http.sendJson(listOf("diagrams"), "POST", body)
    }
}
