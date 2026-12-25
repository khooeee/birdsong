package com.khooeee.birdsong.network

import kotlinx.serialization.json.JsonObject
import java.util.concurrent.TimeUnit
import okhttp3.HttpUrl
import okhttp3.OkHttpClient

/** Mobile voice uses the Mac's audio socket. Stop also works during a reconnect. */
class VoiceClient(private val http: BirdsongHttp, private val client: BirdsongClient) {
    suspend fun stop() {
        http.send(listOf("voice", "stop"), "POST", JsonObject(emptyMap()))
    }

    /** Opens voice sockets. */
    val sockets: OkHttpClient by lazy { client.config.httpClient().pingInterval(15, TimeUnit.SECONDS).build() }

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
}
