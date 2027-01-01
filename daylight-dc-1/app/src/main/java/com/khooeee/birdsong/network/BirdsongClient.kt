package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.AgentHealth
import com.khooeee.birdsong.model.AgentUpdates
import com.khooeee.birdsong.model.AgentUsage
import com.khooeee.birdsong.model.ResetCreditReply
import com.khooeee.birdsong.model.ConfigPickers
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.model.SessionList
import com.khooeee.birdsong.model.SessionMcpChoices
import com.khooeee.birdsong.model.UsageAgent
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.JsonObjectBuilder
import kotlinx.serialization.json.add
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.putJsonObject

/** The desktop app's remote API: sessions, prompts, settings and event streams. */
class BirdsongClient(val config: ServerConfig) {
    private val http = BirdsongHttp(config)

    /** Starts, answers and stops voice calls on this Mac. */
    val voice = VoiceClient(http, this)

    /** Lists, reads and saves files in a session's working folders. */
    val files = FileClient(http)

    val diff = DiffClient(http)
    val diagrams = DiagramClient(http)

    val drafts = DraftClient(http)
    val permissions = PermissionClient(http)
    val questions = QuestionClient(http)
    val workflows = WorkflowClient(http)
    val backgroundTasks = BackgroundTaskClient(http)
    val bookmarks = BookmarkClient(http)
    val tags = TagClient(http)

    /** Saves photos and sketches on the Mac for the prompt. */
    val images = ImageClient(http)

    /** Fails unless the server answers and accepts the token. */
    suspend fun checkConnection() {
        http.send(listOf("sessions"))
    }

    /** The rail as it is now; the app follows it live over `events`, and the share window reads it once. */
    suspend fun sessions(): SessionList = http.sendJson(listOf("sessions"))

    /**
     * Throws a 409 `ServerError` when `cwd` doesn't exist on the Mac, unless `createFolder` is set.
     * The [prompt] is the first message; a [todo] keeps it in the chat unsent. A [shell] command runs on the Mac.
     * Without a [title], agents that title sessions replace the placeholder one; [autoTitle] lets them replace a
     * given one too.
     * Without a [modelValue], [effortValue] and [speedValue], the agent starts with its last ones on the Mac.
     */
    suspend fun createSession(
        agent: SessionAgent,
        cwd: String,
        pin: Boolean,
        createFolder: Boolean = false,
        prompt: String? = null,
        title: String? = null,
        todo: Boolean = false,
        shell: String? = null,
        mcpServersOff: List<String>? = null,
        modelValue: String? = null,
        effortValue: String? = null,
        speedValue: String? = null,
        autoTitle: Boolean = agent.generatesTitles && title == null,
    ): Session {
        val body = buildJsonObject {
            put("agent", agent.raw)
            put("cwd", cwd)
            put("pin", pin)
            put("createFolder", createFolder)
            prompt?.let { put("prompt", it) }
            put("todo", todo)
            shell?.let { put("shell", it) }
            title?.let { put("title", it) }
            put("autoTitle", autoTitle)
            putMcpServersOff(mcpServersOff)
            modelValue?.let { put("modelValue", it) }
            effortValue?.let { put("effortValue", it) }
            speedValue?.let { put("speedValue", it) }
        }
        return http.sendJson(listOf("sessions"), "POST", body)
    }

    /** A new session's model, effort and speed choices. Previews [modelValue]'s without adding a session to the rail. */
    suspend fun newSessionConfig(
        agent: SessionAgent, cwd: String, mcpServersOff: List<String>?, modelValue: String?,
    ): ConfigPickers {
        val body = buildJsonObject {
            put("agent", agent.raw)
            put("cwd", cwd)
            putMcpServersOff(mcpServersOff)
            modelValue?.let { put("modelValue", it) }
        }
        return http.sendJson<ConfigPickers.Wire>(listOf("session-config"), "POST", body).toPickers()
    }

    /** MCP servers a new session can turn on or off, and the last choices. Macs without GET /mcp-servers throw. */
    suspend fun sessionMcpChoices(): SessionMcpChoices = http.sendJson(listOf("mcp-servers"))

    /** Session Folders the Mac suggests for new sessions, most recent first, including ones picked on the Mac. */
    suspend fun recentFolders(): List<String> = http.sendJson(listOf("recent-folders"))

    /** Agents installed on the Mac, in the saved order; ones this build doesn't know are dropped. */
    suspend fun availableAgents(): List<SessionAgent> =
        http.sendJson<List<String>>(listOf("agents")).mapNotNull(SessionAgent::fromRaw)

    /** Saved agent order, including agents that are not installed. Ones this build doesn't know are dropped. */
    suspend fun agentOrder(): List<SessionAgent> =
        http.sendJson<List<String>>(listOf("agent-order")).mapNotNull(SessionAgent::fromRaw)

    /** Installed agents with usage to show, in display order. */
    suspend fun usageAgents(): List<UsageAgent> = http.sendJson(listOf("usage"))

    /** Runs the agent's own usage command on the Mac now; a failed read comes back with `error` set. */
    suspend fun usage(agent: String): AgentUsage = http.sendJson(listOf("usage", agent))

    /** Spends one earned Codex reset on the Mac and returns its outcome. Call only after the user confirms. */
    suspend fun useResetCredit(agent: String, creditId: String): String =
        http.sendJson<ResetCreditReply>(listOf("usage", agent, "reset-credits", creditId), "POST").outcome

    /** Checks one agent's CLI on the Mac now: install, versions and sign-in. */
    suspend fun agentHealth(agent: String): AgentHealth = http.sendJson(listOf("agent-health", agent))

    /** Starts updating one agent's CLI on the Mac and answers at once; the result arrives on `agent-health/events`. */
    suspend fun startAgentUpdate(agent: String): AgentUpdates =
        http.sendJson(listOf("agent-health", agent, "update"), "POST", query = mapOf("wait" to "false"))

    /** Continue with: the same session carries on with `agent`, which gets a brief of the work so far. */
    suspend fun continueSession(sessionId: String, agent: SessionAgent): Session {
        val body = buildJsonObject { put("agent", agent.raw) }
        return http.sendJson(listOf("sessions", sessionId, "continue"), "POST", body)
    }

    /** [stopAgent] with an unpin also stops the session's agent once it has no work left. */
    suspend fun setPinned(pinned: Boolean, sessionId: String, stopAgent: Boolean = false) {
        val query = if (stopAgent) mapOf("stopAgent" to "true") else emptyMap()
        http.send(listOf("sessions", sessionId, if (pinned) "pin" else "unpin"), "POST", query = query)
    }

    /** Snoozes with an enabled type from the desktop and its inputs. Replaces any snooze the session has. */
    suspend fun snoozeSession(
        sessionId: String, type: String, inputs: Map<String, String>, rememberUrl: Boolean?,
    ) {
        val body = buildJsonObject {
            put("type", type)
            putJsonObject("inputs") { inputs.forEach { (key, value) -> put(key, value) } }
            rememberUrl?.let { put("rememberPullRequest", it) }
        }
        http.send(listOf("sessions", sessionId, "snooze"), "POST", body)
    }

    /** Cancels the snooze and pins the session. */
    suspend fun cancelSnooze(sessionId: String) {
        http.send(listOf("sessions", sessionId, "snooze"), "DELETE")
    }

    /** Cancels the snooze and moves the session to the top of Recent. */
    suspend fun cancelSnoozeToRecent(sessionId: String) {
        http.send(listOf("sessions", sessionId, "snooze"), "DELETE", query = mapOf("to" to "recent"))
    }

    suspend fun snoozePullRequests(sessionId: String): List<String> =
        http.sendJson(listOf("sessions", sessionId, "snooze"))

    suspend fun addSessionPullRequest(sessionId: String, url: String) {
        http.send(listOf("sessions", sessionId, "pull-requests"), "POST", buildJsonObject { put("url", url) })
    }

    suspend fun removeSessionPullRequest(sessionId: String, url: String) {
        http.send(listOf("sessions", sessionId, "pull-requests"), "DELETE", buildJsonObject { put("url", url) })
    }

    suspend fun wakeSnoozeGroup(group: String) {
        val body = buildJsonObject { put("group", group) }
        http.send(listOf("snooze-groups", "wake"), "POST", body)
    }

    /** Shows or clears the unread dot, here and on the Mac. */
    suspend fun setUnread(unread: Boolean, sessionId: String) {
        http.send(listOf("sessions", sessionId, if (unread) "unread" else "read"), "POST")
    }

    /** A copy of the session with the same agent, folders and history, pinned if the source is. */
    suspend fun forkSession(sessionId: String): Session =
        http.sendJson(listOf("sessions", sessionId, "fork"), "POST")

    /**
     * Start Fresh: closes the Home chat, which Find in History keeps, and returns the new, empty one.
     * Throws a 409 `ServerError` while Home is working, unless [stop] is set.
     */
    suspend fun startFreshHome(stop: Boolean): Session =
        http.sendJson(listOf("home", "fresh"), "POST", buildJsonObject { put("stop", stop) })

    /** Replaces the title; the agent stops naming the session. */
    suspend fun rename(sessionId: String, title: String) {
        http.send(listOf("sessions", sessionId, "rename"), "POST", buildJsonObject { put("title", title) })
    }

    /** Sends, or steers into the running turn where the agent supports it. */
    suspend fun sendPrompt(text: String, sessionId: String, draftRevision: Long?) {
        sendComposerEntry(sessionId, "prompt", "text", text, draftRevision)
    }

    /** Runs a `!` command on the Mac in the session's folder, as its own turn; the agent sees it with its next prompt. */
    suspend fun runShell(command: String, sessionId: String, draftRevision: Long?) {
        sendComposerEntry(sessionId, "shell", "command", command, draftRevision)
    }

    private suspend fun sendComposerEntry(
        sessionId: String, route: String, field: String, value: String, draftRevision: Long?,
    ) {
        val body = buildJsonObject {
            put(field, value)
            draftRevision?.let { put("draftRevision", it) }
        }
        http.send(listOf("sessions", sessionId, route), "POST", body)
    }

    suspend fun cancel(sessionId: String) {
        http.send(listOf("sessions", sessionId, "cancel"), "POST")
    }

    /** The model, effort and per-model choices; the Mac connects the session's agent first if needed. */
    suspend fun configPickers(sessionId: String): ConfigPickers =
        http.sendJson<ConfigPickers.Wire>(listOf("sessions", sessionId, "config")).toPickers()

    /** Picks a model, effort or per-model setting and returns the updated choices. */
    suspend fun setConfigOption(configId: String, value: String, sessionId: String): ConfigPickers {
        val body = buildJsonObject {
            put("configId", configId)
            put("value", value)
        }
        return http.sendJson<ConfigPickers.Wire>(listOf("sessions", sessionId, "config"), "POST", body).toPickers()
    }

    /** Registers this tablet's FCM token for an alert when a turn finishes. */
    suspend fun registerDevice(fcmToken: String) {
        http.send(listOf("devices"), "POST", deviceBody(fcmToken))
    }

    /** Stops alerts to this tablet, e.g. after pairing with another Mac. */
    suspend fun unregisterDevice(fcmToken: String) {
        http.send(listOf("devices"), "DELETE", deviceBody(fcmToken))
    }

    /**
     * `path` is `["events"]` for the rail, `["sessions", id, "events"]` for one transcript,
     * `["sessions", id, "turns", turnId, "events"]` for one turn in full, or `["sessions", "find"]`.
     */
    fun events(
        path: List<String>,
        firstWithin: Duration,
        query: Map<String, String> = emptyMap(),
    ): Flow<RemoteEvent> = http.events(path, firstWithin, query)

    /** Streams Find in History hits across all sessions on disk until `findDone`. */
    fun findInHistory(query: String, id: String): Flow<RemoteEvent> =
        http.events(listOf("sessions", "find"), 15.seconds, mapOf("q" to query, "id" to id))

    /** Asks the Mac to stop scanning and flush any matches already found. */
    suspend fun stopFindInHistory(id: String) {
        http.send(listOf("sessions", "find", "stop"), "POST", buildJsonObject { put("id", id) })
    }

    /** Reopens an archived on-disk session onto the rail without changing focus on the Mac. */
    suspend fun reopenSession(sessionId: String): Session =
        http.sendJson(listOf("sessions", sessionId, "reopen"), "POST")

    suspend fun dropConnections() = http.dropConnections()

    /** Leaves the field out when there is no choice, so the Mac uses the last one. */
    private fun JsonObjectBuilder.putMcpServersOff(names: List<String>?) {
        if (names != null) putJsonArray("mcpServersOff") { names.forEach { add(it) } }
    }

    private fun deviceBody(token: String) = buildJsonObject {
        put("platform", "fcm")
        put("token", token)
    }
}
