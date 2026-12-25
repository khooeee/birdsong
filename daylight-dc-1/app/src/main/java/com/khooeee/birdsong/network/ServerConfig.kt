package com.khooeee.birdsong.network

import java.net.URI
import java.net.URLDecoder
import okhttp3.HttpUrl
import okhttp3.OkHttpClient

/**
 * Where the desktop app is and the token it pairs with, from `birdsong://<mac>.ts.net[:port]?token=…` for Tailscale
 * or `birdsong://<mac>.local:<port>?token=…&cert=…&ip=…` for the local network.
 */
data class ServerConfig(
    val link: String,
    val baseUrl: HttpUrl,
    val token: String,
    val name: String? = null,
    /** Fingerprint of the only certificate to accept, on the local network; null over Tailscale. */
    val certificate: String? = null,
) {
    val displayName: String
        get() = name ?: baseUrl.host + if (baseUrl.port != if (baseUrl.isHttps) 443 else 80) ":${baseUrl.port}" else ""

    /** What to check when the Mac can't be reached. */
    val reachHint: String
        get() = if (certificate == null) {
            "Check Tailscale is on and Birdsong is open."
        } else {
            "Check this tablet is on your Mac's network and Birdsong is open."
        }

    /** Links to one Mac over Tailscale and the local network differ in address but share its token. */
    fun isSameMac(other: ServerConfig) = baseUrl == other.baseUrl || token == other.token

    /** A client builder that can find this Mac and accepts its certificate. */
    fun httpClient(): OkHttpClient.Builder {
        val builder = OkHttpClient.Builder()
        if (certificate == null) return builder
        val savedAddress = runCatching { URI(link) }.getOrNull()?.let { queryValue(it, "ip") }
        return PinnedCertificate(certificate).applyTo(builder).dns(LocalNetworkDns(savedAddress))
    }

    companion object {
        fun parse(raw: String, name: String? = null): ServerConfig? {
            val link = raw.trim()
            val uri = runCatching { URI(link) }.getOrNull() ?: return null
            if (uri.scheme?.lowercase() != "birdsong") return null
            val host = uri.host?.lowercase() ?: return null
            val local = host.endsWith(".local")
            val certificate = if (local) queryValue(uri, "cert") else null
            if (if (local) certificate.isNullOrEmpty() else !allowedHost(host)) return null
            val token = queryValue(uri, "token")
            if (token.isNullOrEmpty()) return null
            if (uri.port != -1 && uri.port !in 1..65535) return null
            val base = HttpUrl.Builder()
                // Tailscale and the local network are https; plain http only to loopback, for an emulator.
                .scheme(if (isLoopback(host)) "http" else "https")
                .host(host)
                .apply { if (uri.port != -1) port(uri.port) }
                .build()
            return ServerConfig(link, base, token, name?.trim()?.takeIf(String::isNotEmpty), certificate)
        }

        /** The server name the desktop suggests in its link (`&name=…`), for the pair form to fill in. */
        fun suggestedName(link: String): String? {
            val uri = runCatching { URI(link.trim()) }.getOrNull() ?: return null
            return queryValue(uri, "name")?.trim()?.takeIf(String::isNotEmpty)
        }

        private fun queryValue(uri: URI, key: String): String? = uri.rawQuery.orEmpty().split("&")
            .map { it.split("=", limit = 2) }
            .firstOrNull { it.size == 2 && it[0] == key }
            ?.let { runCatching { URLDecoder.decode(it[1], "UTF-8") }.getOrNull() }

        /** Your tailnet, or loopback for an emulator; a `.local` name needs a certificate instead. A link to any other host would send your prompts there. */
        private fun allowedHost(host: String) = isLoopback(host) || host.endsWith(".ts.net")

        private fun isLoopback(host: String) = host == "localhost" || host == "127.0.0.1"
    }
}
