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
        val links = loadAll()
        return links.firstOrNull { it.link == saved.currentLink } ?: links.firstOrNull()
    }

    fun loadAll(): List<ServerConfig> {
        val saved = read() ?: return emptyList()
        return saved.links.mapIndexed { index, link ->
            ServerConfig.parse(link, saved.names?.getOrNull(index))
        }.filterNotNull()
    }

    fun save(config: ServerConfig) {
        val existing = loadAll()
        val current = config.copy(name = config.name ?: existing.firstOrNull { it.baseUrl == config.baseUrl }?.name)
        val links = listOf(current) + existing.filter { it.baseUrl != current.baseUrl }
        write(StoredPairings(links.map { it.link }, current.link, links.map { it.name }))
    }

    /** Saves [config]'s new name. The order and the current connection stay as they are. */
    fun rename(config: ServerConfig) {
        val saved = read() ?: return
        val all = loadAll().map { if (it.baseUrl == config.baseUrl) config else it }
        write(StoredPairings(all.map { it.link }, saved.currentLink, all.map { it.name }))
    }

    fun delete(config: ServerConfig) {
        val saved = read() ?: return
        val all = loadAll()
        val remaining = all.filter { it.baseUrl != config.baseUrl }
        if (remaining.size == all.size) return
        if (remaining.isEmpty()) {
            prefs.edit { remove(KEY) }
            return
        }
        write(
            StoredPairings(
                remaining.map { it.link },
                remaining.firstOrNull { it.link == saved.currentLink }?.link,
                remaining.map { it.name },
            ),
        )
    }

    private fun write(saved: StoredPairings) {
        prefs.edit {
            putString(KEY, cipher.encrypt(json.encodeToString(saved)))
        }
    }

    private fun read(): StoredPairings? {
        val sealed = prefs.getString(KEY, null) ?: return null
        val plaintext = cipher.decrypt(sealed) ?: return null
        return try {
            json.decodeFromString<StoredPairings>(plaintext)
        } catch (_: SerializationException) {
            null
        }
    }

    private companion object {
        const val KEY = "links"
    }
}

@Serializable
private data class StoredPairings(val links: List<String>, val currentLink: String?, val names: List<String?>? = null)
