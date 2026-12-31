import Foundation
import Synchronization

/// REST calls and event streams against the desktop app's remote server.
final class BirdsongClient: Sendable {
    private struct CreateSessionBody: Encodable {
        let agent: String
        let cwd: String
        let pin: Bool
        let createFolder: Bool
        let prompt: String?
        let todo: Bool
        let shell: String?
        let title: String?
        let autoTitle: Bool
        let mcpServersOff: [String]?
        let modelValue: String?
        let effortValue: String?
        let speedValue: String?
    }

    private struct ContinueBody: Encodable {
        let agent: String
    }

    private struct ConfigBody: Encodable {
        let configId: String
        let value: String
    }

    private struct DeviceBody: Encodable {
        let token: String
        let sandbox: Bool
        let topic: String
    }

    let config: ServerConfig
    let demo: DemoWorkspace?
    private let current: Mutex<HTTPConnection>
    private let shortcuts = Mutex<[String: [String]]>([:])

    static let snoozeTypesChanged = Notification.Name("BirdsongSnoozeTypesChanged")
    @MainActor var snoozeTypes: [SnoozeType]? {
        didSet {
            if oldValue != snoozeTypes {
                NotificationCenter.default.post(name: Self.snoozeTypesChanged, object: self)
            }
        }
    }

    /// Servers the Mac's GitHub CLI is signed in to, whose links can be snoozed on.
    @MainActor var githubHosts = ["github.com"]

    @MainActor private var composerDrafts: [String: ComposerDraftSync] = [:]

    @MainActor
    func composerDraft(sessionId: String) -> ComposerDraftSync {
        if let draft = composerDrafts[sessionId] { return draft }
        let draft = ComposerDraftSync(client: self, sessionId: sessionId)
        composerDrafts[sessionId] = draft
        return draft
    }

    var keybindings: [String: [String]] { shortcuts.withLock { $0 } }

    func updateKeybindings(_ bindings: [String: [String]]) {
        shortcuts.withLock { $0 = bindings }
    }

    init(config: ServerConfig) {
        self.config = config
        demo = config == .demo ? DemoWorkspace() : nil
        current = Mutex(HTTPConnection(config: config))
    }

    /// What new requests go over; hand it to `retire` if it seems dead.
    var connection: HTTPConnection {
        current.withLock { $0 }
    }

    /// Sends new requests over a fresh connection. `tailscale serve` speaks HTTP/2, so otherwise they queue on
    /// one that died silently until it times out. Does nothing if `connection` was already replaced, so every
    /// stream on it can report it.
    func retire(_ connection: HTTPConnection) {
        current.withLock { if $0 === connection { $0 = HTTPConnection(config: config) } }
    }

    /// Fails unless the server answers and accepts the token.
    func checkConnection() async throws {
        _ = try await send(config.request(["sessions"]))
    }

    /// Throws a 409 `ServerError` when `cwd` doesn't exist on the Mac, unless `createFolder` is set.
    /// The prompt is the first message; a `todo` keeps it in the chat unsent. A shell command runs on the Mac.
    /// Without a `title`, agents that title sessions replace the placeholder one.
    func createSession(
        agent: SessionAgent, cwd: String, pin: Bool, createFolder: Bool = false,
        prompt: String? = nil, todo: Bool = false, shell: String? = nil, title: String? = nil,
        mcpServersOff: [String]? = nil, modelValue: String? = nil, effortValue: String? = nil, speedValue: String? = nil
    ) async throws -> Session {
        if let demo {
            return await demo.create(agent: agent, folder: cwd, pinned: pin, title: title,
                                     prompt: shell.map { "!" + $0 } ?? prompt, todo: todo)
        }
        let body = CreateSessionBody(
            agent: agent.rawValue, cwd: cwd, pin: pin, createFolder: createFolder,
            prompt: prompt, todo: todo, shell: shell, title: title,
            autoTitle: agent.generatesTitles && title == nil,
            mcpServersOff: mcpServersOff, modelValue: modelValue, effortValue: effortValue, speedValue: speedValue
        )
        return try await sendJSON(config.jsonRequest(["sessions"], body: body), as: Session.self)
    }

    /// Session Folders the Mac suggests for new sessions, most recent first, including ones picked on the Mac.
    func recentFolders() async throws -> [String] {
        try await sendJSON(config.request(["recent-folders"]), as: [String].self)
    }

    /// Agents installed on the Mac, in the saved order; ones this build doesn't know are dropped.
    func availableAgents() async throws -> [SessionAgent] {
        if demo != nil { return [.codex, .claude] }
        let kinds = try await sendJSON(config.request(["agents"]), as: [String].self)
        return kinds.compactMap(SessionAgent.init(rawValue:))
    }

    /// Saved agent order, including agents that are not installed. Ones this build doesn't know are dropped.
    func agentOrder() async throws -> [SessionAgent] {
        let kinds = try await sendJSON(config.request(["agent-order"]), as: [String].self)
        return kinds.compactMap(SessionAgent.init(rawValue:))
    }

    /// Installed agents with usage to show, in display order.
    func usageAgents() async throws -> [UsageAgent] {
        try await sendJSON(config.request(["usage"]), as: [UsageAgent].self)
    }

    /// Runs the agent's own usage command on the Mac now; a failed read comes back with `error` set.
    func usage(agent: String) async throws -> AgentUsage {
        try await sendJSON(config.request(["usage", agent]), as: AgentUsage.self)
    }

    /// Continue with: the same session carries on with `agent`, which gets a brief of the work so far.
    func continueSession(_ sessionId: String, with agent: SessionAgent) async throws -> Session {
        if let demo { return try await demo.edit(sessionId) { $0.agent = agent }.snapshot }
        let body = ContinueBody(agent: agent.rawValue)
        return try await sendJSON(config.jsonRequest(["sessions", sessionId, "continue"], body: body), as: Session.self)
    }

    func setPinned(_ pinned: Bool, sessionId: String) async throws {
        if let demo { try await demo.edit(sessionId) { $0.pinned = pinned }; return }
        _ = try await send(config.request(["sessions", sessionId, pinned ? "pin" : "unpin"], method: "POST"))
    }

    /// Shows or clears the unread dot, here and on the Mac.
    func setUnread(_ unread: Bool, sessionId: String) async throws {
        if let demo { try await demo.edit(sessionId) { $0.unread = unread }; return }
        _ = try await send(config.request(["sessions", sessionId, unread ? "unread" : "read"], method: "POST"))
    }

    /// A copy of the session with the same agent, folders and history, pinned if the source is.
    func forkSession(_ sessionId: String) async throws -> Session {
        if let demo { return try await demo.fork(sessionId) }
        return try await sendJSON(config.request(["sessions", sessionId, "fork"], method: "POST"), as: Session.self)
    }

    /// Replaces the title; the agent stops naming the session.
    func rename(sessionId: String, title: String) async throws {
        if let demo { try await demo.edit(sessionId) { $0.title = title }; return }
        _ = try await send(config.jsonRequest(["sessions", sessionId, "rename"], body: ["title": title]))
    }

    /// Replaces the session's tags and returns them as the Mac saved them.
    func setTags(_ tags: [String], sessionId: String) async throws -> [String] {
        if let demo { return try await demo.edit(sessionId) { $0.tags = tags }.tags }
        struct Reply: Decodable { let tags: [String] }
        let request = try config.jsonRequest(["sessions", sessionId, "tags"], body: ["tags": tags])
        return try await sendJSON(request, as: Reply.self).tags
    }

    /// Sends, or steers into the running turn where the agent supports it.
    func sendPrompt(_ text: String, sessionId: String, draftRevision: Int?) async throws {
        if let demo { return try await demo.respond(text, in: sessionId) }
        struct Body: Encodable { let text: String; let draftRevision: Int? }
        let body = Body(text: text, draftRevision: draftRevision)
        _ = try await send(config.jsonRequest(["sessions", sessionId, "prompt"], body: body))
    }

    /// Runs a `!` command on the Mac in the session's folder, as its own turn; the agent sees it with its next prompt.
    func runShell(_ command: String, sessionId: String, draftRevision: Int?) async throws {
        if let demo { return try await demo.respond("!" + command, in: sessionId) }
        struct Body: Encodable { let command: String; let draftRevision: Int? }
        let body = Body(command: command, draftRevision: draftRevision)
        _ = try await send(config.jsonRequest(["sessions", sessionId, "shell"], body: body))
    }

    /// The model, effort and per-model choices; the Mac connects the session's agent first if needed.
    func configPickers(sessionId: String) async throws -> ConfigPickers {
        try await sendJSON(config.request(["sessions", sessionId, "config"]), as: ConfigPickers.self)
    }

    /// Picks a model, effort or per-model setting and returns the updated choices.
    func setConfigOption(configId: String, value: String, sessionId: String) async throws -> ConfigPickers {
        let body = ConfigBody(configId: configId, value: value)
        return try await sendJSON(config.jsonRequest(["sessions", sessionId, "config"], body: body), as: ConfigPickers.self)
    }

    /// Registers this phone for an alert when a turn finishes. `sandbox` comes from `PushEnvironment`.
    func registerDevice(token: String, sandbox: Bool, topic: String) async throws {
        let body = DeviceBody(token: token, sandbox: sandbox, topic: topic)
        _ = try await send(config.jsonRequest(["devices"], body: body))
    }

    /// Stops alerts from a Mac this phone no longer pairs with.
    func unregisterDevice(token: String, sandbox: Bool, topic: String) async throws {
        let body = DeviceBody(token: token, sandbox: sandbox, topic: topic)
        _ = try await send(config.jsonRequest(["devices"], method: "DELETE", body: body))
    }

    func cancel(sessionId: String) async throws {
        _ = try await send(config.request(["sessions", sessionId, "cancel"], method: "POST"))
    }

    /// `path` is `["events"]` for the rail, `["sessions", id, "events"]` for one transcript,
    /// `["sessions", id, "turns", turnId, "events"]` for one turn in full, or `["sessions", "find"]`.
    /// Fails unless an event arrives within `timeout`; the desktop always sends one on opening.
    func events(
        _ path: [String],
        query: [URLQueryItem] = [],
        over connection: HTTPConnection,
        firstWithin timeout: Duration
    ) -> AsyncThrowingStream<RemoteEvent, any Error> {
        if let demo { return demo.events(path) }
        let request = config.request(path, query: query)
        return AsyncThrowingStream { continuation in
            let deadline = Task {
                try await Task.sleep(for: timeout)
                let message = "Your Mac isn't answering."
                continuation.finish(throwing: URLError(.timedOut, userInfo: [NSLocalizedDescriptionKey: message]))
            }
            let task = Task {
                do {
                    let (bytes, response) = try await connection.bytes(for: request)
                    let status = (response as? HTTPURLResponse)?.statusCode ?? 0
                    guard status == 200 else { throw ServerError(status: status, body: Data()) }
                    var parser = ServerSentEventParser()
                    for try await byte in bytes {
                        guard let (name, data) = parser.consume(byte),
                              let event = try RemoteEvent.decode(name: name, data: data)
                        else { continue }
                        deadline.cancel()
                        continuation.yield(event)
                    }
                    continuation.finish()
                } catch {
                    continuation.finish(throwing: error)
                }
            }
            continuation.onTermination = { _ in
                deadline.cancel()
                task.cancel()
            }
        }
    }

    /// The reply body, or a `ServerError` for a non-2xx status.
    func send(_ request: URLRequest) async throws -> Data {
        guard demo == nil else { throw CocoaError(.featureUnsupported) }
        let (data, response) = try await connection.data(for: request)
        try ServerError.requireSuccess(response, body: data)
        return data
    }

    func sendJSON<T: Decodable>(_ request: URLRequest, as type: T.Type) async throws -> T {
        try JSONDecoder().decode(type, from: await send(request))
    }
}
