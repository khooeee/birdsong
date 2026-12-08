package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** What New Session shows for MCP servers, from GET /mcp-servers. */
@Serializable
data class SessionMcpChoices(
    /** Birdsong's own server, then the ones in the Mac's Settings → MCP. */
    val servers: List<Server> = emptyList(),
    /** The listed servers the last new session left out; the next one starts with them off. */
    val off: List<String> = emptyList(),
) {
    @Serializable
    data class Server(
        val name: String,
        /** Why sessions would leave it out even when on, such as a variable not set in the Mac's shell. */
        val problem: String? = null,
    )
}
