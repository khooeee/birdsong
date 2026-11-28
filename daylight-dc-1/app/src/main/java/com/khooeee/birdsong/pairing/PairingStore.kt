package com.khooeee.birdsong.pairing

import android.content.Context
import androidx.core.content.edit
import com.khooeee.birdsong.network.ServerConfig
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.encodeToString
import kotlinx.serialization.decodeFromString

/** The pairing link (it holds the token), encrypted with a keystore key. */
class PairingStore(context: Context) {
    private val prefs = context.getSharedPreferences("pairing", Context.MODE_PRIVATE)
    private val cipher = LinkCipher()
    private val json = Json

    fun load(): ServerConfig? {
        val saved = read() ?: return null
        return saved.currentLink?.let(ServerConfig::parse) ?: loadAll().firstOrNull()
    }

    fun loadAll(): List<ServerConfig> {
        return read()?.links.orEmpty().mapNotNull(ServerConfig::parse)
    }

    fun save(config: ServerConfig) {
        val links = (listOf(config) + loadAll()).distinctBy { it.baseUrl }
        val saved = StoredPairings(links.map { it.link }, config.link)
        prefs.edit {
            putString(KEY, cipher.encrypt(json.encodeToString(saved)))
            remove(LEGACY_KEY)
        }
    }

    private fun read(): StoredPairings? {
        val sealed = prefs.getString(KEY, null)
        if (sealed != null) {
            val plaintext = cipher.decrypt(sealed) ?: return null
            return try {
                json.decodeFromString<StoredPairings>(plaintext)
            } catch (_: SerializationException) {
                null
            }
        }

        val legacy = prefs.getString(LEGACY_KEY, null)?.let(cipher::decrypt) ?: return null
        val config = ServerConfig.parse(legacy) ?: return null
        return StoredPairings(listOf(config.link), config.link)
    }

    private companion object {
        const val KEY = "links"
        const val LEGACY_KEY = "link"
    }
}

@Serializable
private data class StoredPairings(val links: List<String>, val currentLink: String?)
