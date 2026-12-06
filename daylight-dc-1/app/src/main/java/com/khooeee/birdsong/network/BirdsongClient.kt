package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.AgentHealth
import com.khooeee.birdsong.model.AgentUpdates
import com.khooeee.birdsong.model.AgentUsage
import com.khooeee.birdsong.model.CronsSnapshot
import com.khooeee.birdsong.model.ReminderItem
import com.khooeee.birdsong.model.RemindersSnapshot
import com.khooeee.birdsong.model.ResetCreditReply
import com.khooeee.birdsong.model.ConfigPickers
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.model.UsageAgent
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** The desktop app's remote API: sessions, prompts, settings and event streams. */
class BirdsongClient(val config: ServerConfig) {
    private val http = BirdsongHttp(config)

    /** Starts, answers and stops voice calls on this Mac. */
    val voice = VoiceClient(http)

    /** Lists, reads and saves files in a session's working folders. */
    val files = FileClient(http)

    val diff = DiffClient(http)

    /** Saves photos and sketches on the Mac for the prompt. */
    val images = ImageClient(http)

    /** Fails unless the server answers and accepts the token. */
    suspend fun checkConnection() {
        http.send(listOf("sessions"))
    }

    /** Throws a 409 `ServerError` when `cwd` doesn't exist on the Mac, unless `createFolder` is set. */
    /**
     * A [prompt] is sent as the first message; a [shell] command runs on the Mac instead, like `!` in the composer.
     * Without a [title], agents that title sessions replace the placeholder one.
     */
    suspend fun createSession(
        agent: SessionAgent,
        cwd: String,
        pin: Boolean,
        createFolder: Boolean = false,
        prompt: String? = null,
        title: String? = null,
        plan: Boolean? = null,
        shell: String? = null,
    ): Session {
        val body = buildJsonObject {
            put("agent", agent.raw)
            put("cwd", cwd)
            put("pin", pin)
            plan?.let { put("plan", it) }
            put("createFolder", createFolder)
            prompt?.let { put("prompt", it) }
            shell?.let { put("shell", it) }
            title?.let { put("title", it) }
            put("autoTitle", agent.generatesTitles && title == null)
        }
        return BirdsongJson.decodeFromString(http.send(listOf("sessions"), "POST", body.toString()))
    }

    /** Session Folders the Mac suggests for new sessions, most recent first, including ones picked on the Mac. */
    suspend fun recentFolders(): List<String> = BirdsongJson.decodeFromString(http.send(listOf("recent-folders")))

    /** Agents installed on the Mac; ones this build doesn't know are dropped. */
    suspend fun availableAgents(): List<SessionAgent> =
        BirdsongJson.decodeFromString<List<String>>(http.send(listOf("agents"))).mapNotNull(SessionAgent::fromRaw)

    suspend fun planningAgents(): Set<SessionAgent> =
        BirdsongJson.decodeFromString<List<String>>(http.send(listOf("agents", "planning")))
            .mapNotNull(SessionAgent::fromRaw).toSet()

    suspend fun setPlanMode(active: Boolean, sessionId: String) {
        val body = buildJsonObject { put("active", active) }
        http.send(listOf("sessions", sessionId, "plan-mode"), "POST", body.toString())
    }

    suspend fun buildPlan(eventId: String, sessionId: String) {
        val body = buildJsonObject { put("eventId", eventId) }
        http.send(listOf("sessions", sessionId, "build-plan"), "POST", body.toString())
    }

    /** Installed agents with usage to show, in display order. */
    suspend fun usageAgents(): List<UsageAgent> = BirdsongJson.decodeFromString(http.send(listOf("usage")))

    /** Runs the agent's own usage command on the Mac now; a failed read comes back with `error` set. */
    suspend fun usage(agent: String): AgentUsage = BirdsongJson.decodeFromString(http.send(listOf("usage", agent)))

    /** Spends one earned Codex reset on the Mac and returns its outcome. Call only after the user confirms. */
    suspend fun useResetCredit(agent: String, creditId: String): String =
        BirdsongJson.decodeFromString<ResetCreditReply>(http.send(listOf("usage", agent, "reset-credits", creditId), "POST")).outcome

    /** Checks one agent's CLI on the Mac now: install, versions and sign-in. */
    suspend fun agentHealth(agent: String): AgentHealth = BirdsongJson.decodeFromString(http.send(listOf("agent-health", agent)))

    /** Starts updating one agent's CLI on the Mac and answers at once; the result arrives on `agent-health/events`. */
    suspend fun startAgentUpdate(agent: String): AgentUpdates =
        BirdsongJson.decodeFromString(http.send(listOf("agent-health", agent, "update"), "POST", query = mapOf("wait" to "false")))

    /** Every cron in the Mac's crons.json, in file order. */
    suspend fun crons(): CronsSnapshot = BirdsongJson.decodeFromString(http.send(listOf("crons")))

    /**
     * Adds one cron on the Mac and returns the full list after adding. A `home` cron sends its prompt to Home,
     * so `agent`, `cwd` and `pin` are left out.
     */
    suspend fun addCron(
        home: Boolean, agent: SessionAgent, cwd: String, pin: Boolean,
        cron: String, prompt: String, title: String?, enabled: Boolean,
    ): CronsSnapshot {
        val body = buildJsonObject {
            if (home) {
                put("target", "home")
            } else {
                put("agent", agent.raw)
                put("cwd", cwd)
                put("pin", pin)
            }
            put("cron", cron)
            put("prompt", prompt)
            title?.let { put("title", it) }
            put("enabled", enabled)
        }
        return BirdsongJson.decodeFromString(http.send(listOf("crons"), "POST", body.toString()))
    }

    /** Pending reminders soonest first, then the ones that already fired. */
    suspend fun reminders(): RemindersSnapshot = BirdsongJson.decodeFromString(http.send(listOf("reminders")))

    /** Adds one reminder on the Mac, due at an ISO 8601 time with an offset. */
    suspend fun addReminder(message: String, dueAt: String): ReminderItem {
        val body = buildJsonObject {
            put("message", message)
            put("dueAt", dueAt)
        }
        return BirdsongJson.decodeFromString(http.send(listOf("reminders"), "POST", body.toString()))
    }

    /** Deletes one reminder that already fired and returns it. */
    suspend fun deleteTriggeredReminder(id: String): ReminderItem =
        BirdsongJson.decodeFromString(http.send(listOf("reminders", id), "DELETE"))

    /** A new session with `agent` in this one's folders, prompted to read its transcript and carry on. */
    suspend fun continueSession(sessionId: String, agent: SessionAgent, pin: Boolean): Session {
        val body = buildJsonObject {
            put("agent", agent.raw)
            put("pin", pin)
        }
        return BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "continue"), "POST", body.toString()))
    }

    suspend fun setPinned(pinned: Boolean, sessionId: String) {
        http.send(listOf("sessions", sessionId, if (pinned) "pin" else "unpin"), "POST")
    }

    suspend fun snoozeSession(sessionId: String, at: String) {
        http.send(listOf("sessions", sessionId, "snooze"), "POST", buildJsonObject { put("at", at) }.toString())
    }

    /** Shows or clears the unread dot, here and on the Mac. */
    suspend fun setUnread(unread: Boolean, sessionId: String) {
        http.send(listOf("sessions", sessionId, if (unread) "unread" else "read"), "POST")
    }

    /** A copy of the session with the same agent, folders and history, pinned if the source is. */
    suspend fun forkSession(sessionId: String): Session =
        BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "fork"), "POST"))

    /** Replaces the title; the agent stops naming the session. */
    suspend fun rename(sessionId: String, title: String) {
        http.send(listOf("sessions", sessionId, "rename"), "POST", buildJsonObject { put("title", title) }.toString())
    }

    /** Sends, or steers into the running turn where the agent supports it. */
    suspend fun sendPrompt(text: String, sessionId: String) {
        http.send(listOf("sessions", sessionId, "prompt"), "POST", buildJsonObject { put("text", text) }.toString())
    }

    /** Runs a `!` command on the Mac in the session's folder, as its own turn; the agent sees it with its next prompt. */
    suspend fun runShell(command: String, sessionId: String) {
        http.send(listOf("sessions", sessionId, "shell"), "POST", buildJsonObject { put("command", command) }.toString())
    }

    suspend fun cancel(sessionId: String) {
        http.send(listOf("sessions", sessionId, "cancel"), "POST")
    }

    /** The model, effort and per-model choices; the Mac connects the session's agent first if needed. */
    suspend fun configPickers(sessionId: String): ConfigPickers =
        BirdsongJson.decodeFromString<ConfigPickers.Wire>(http.send(listOf("sessions", sessionId, "config"))).toPickers()

    /** Picks a model, effort or per-model setting and returns the updated choices. */
    suspend fun setConfigOption(configId: String, value: String, sessionId: String): ConfigPickers {
        val body = buildJsonObject {
            put("configId", configId)
            put("value", value)
        }
        val reply = http.send(listOf("sessions", sessionId, "config"), "POST", body.toString())
        return BirdsongJson.decodeFromString<ConfigPickers.Wire>(reply).toPickers()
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
        http.send(listOf("sessions", "find", "stop"), "POST", buildJsonObject { put("id", id) }.toString())
    }

    /** Reopens an archived on-disk session onto the rail without changing focus on the Mac. */
    suspend fun reopenSession(sessionId: String): Session =
        BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "reopen"), "POST"))

    suspend fun dropConnections() = http.dropConnections()

    private fun deviceBody(token: String) = buildJsonObject {
        put("platform", "fcm")
        put("token", token)
    }.toString()
}
