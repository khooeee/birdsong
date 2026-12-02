package com.khooeee.birdsong.network

import com.khooeee.birdsong.images.PromptImage
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** Sends images to the Mac for a prompt. */
class ImageClient(private val http: BirdsongHttp) {
    /** Saves `image` on the Mac and returns its path there, to put in the prompt for the agent to read. */
    suspend fun upload(image: PromptImage, sessionId: String): String {
        val reply = http.sendBytes(listOf("sessions", sessionId, "images"), image.bytes, image.mimeType)
        return BirdsongJson.parseToJsonElement(reply).jsonObject.getValue("path").jsonPrimitive.content
    }
}
