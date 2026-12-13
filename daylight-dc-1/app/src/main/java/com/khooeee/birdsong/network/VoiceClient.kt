package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.VoiceMic
import kotlinx.coroutines.CoroutineScope
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.HttpUrl

/** The Mac coordinates the mic and drives the call. Audio goes straight to Inworld. */
class VoiceClient(private val http: BirdsongHttp, private val client: BirdsongClient) {
    data class Start(val iceServers: List<VoiceIceServer>, val mic: VoiceMic?)

    fun micEvents(scope: CoroutineScope, onMic: (VoiceMic) -> Unit) =
        EventSubscription(client, listOf("voice", "events"), scope) { event ->
            if (event is RemoteEvent.VoiceMicChanged) onMic(event.mic)
        }

    suspend fun setMic(id: String, paused: Boolean) {
        post("mic", buildJsonObject {
            put("id", id)
            put("paused", paused)
        })
    }

    /**
     * ICE servers for a new call on a session. `resume` after a drop fails with a 409 `ServerError` if voice was
     * stopped or moved to another session meanwhile.
     */
    suspend fun start(sessionId: String, resume: Boolean, micPaused: Boolean, reason: String?): Start {
        val body = buildJsonObject {
            put("sessionId", sessionId)
            put("resume", resume)
            put("micPaused", micPaused)
            reason?.let { put("reason", it) }
        }
        val reply = BirdsongJson.parseToJsonElement(post("start", body)).jsonObject
        val servers = reply["iceServers"]?.jsonArray.orEmpty().map(VoiceIceServer::decode)
        return Start(servers, reply["mic"]?.let { BirdsongJson.decodeFromJsonElement<VoiceMic>(it) })
    }

    /** The tablet's SDP offer → Inworld's answer; the Mac attaches to the call before replying. */
    suspend fun answer(offer: String): String {
        val reply = post("answer", buildJsonObject { put("sdp", offer) })
        return BirdsongJson.parseToJsonElement(reply).jsonObject.getValue("sdp").jsonPrimitive.content
    }

    /** The call's media is up, so the Mac can start speaking notices. */
    suspend fun opened() {
        post("open")
    }

    suspend fun stop() {
        post("stop")
    }

    /** GET /voice's `directVoice` flag: current Macs take voice over the `/voice/phone` socket. */
    suspend fun supportsDirectVoice(): Boolean = runCatching {
        BirdsongJson.parseToJsonElement(http.send(listOf("voice"))).jsonObject["directVoice"]
            ?.jsonPrimitive?.booleanOrNull == true
    }.getOrDefault(false)

    /** The direct voice socket URL; connecting it starts (or resumes) the call on the Mac. OkHttp upgrades the https request itself. */
    fun directVoiceUrl(sessionId: String, resume: Boolean, micPaused: Boolean): HttpUrl =
        client.config.baseUrl.newBuilder()
            .encodedPath("/voice/phone")
            .query(null)
            .addQueryParameter("token", client.config.token)
            .addQueryParameter("sessionId", sessionId)
            .addQueryParameter("ackGain", "0.25") // Lower the chime by 12 dB without changing speech.
            .apply {
                if (resume) addQueryParameter("resume", "1")
                if (micPaused) addQueryParameter("micPaused", "1")
            }
            .build()

    private suspend fun post(route: String, json: JsonObject = JsonObject(emptyMap())) =
        http.send(listOf("voice", route), "POST", json)
}
