import SwiftUI

struct WatchChatView: View {
    let phone: WatchPhoneConnection
    let reference: WatchSessionReference
    @Environment(\.scenePhase) private var phase
    @State private var chat: WatchSnapshot.Chat?
    @State private var error: String?

    private struct Refresh: Equatable {
        let active: Bool
        let revision: Int
    }

    private var currentReference: WatchSessionReference {
        .init(id: reference.id, server: chat?.server ?? reference.server)
    }

    var body: some View {
        VStack(spacing: 4) {
            if let chat {
                transcript(chat)
                WatchReplyControls(phone: phone, reference: currentReference)
                    .padding(.horizontal, 8)
            } else if let error {
                ContentUnavailableView("Can’t Load Chat", systemImage: "exclamationmark.bubble", description: Text(error))
            } else if !phone.reachable {
                ContentUnavailableView("Waiting for iPhone", systemImage: "iphone")
            } else {
                ProgressView()
            }
        }
        .navigationTitle(chat?.session.title ?? "Chat")
        .task(id: Refresh(active: phase == .active && phone.reachable, revision: phone.replyRevision)) {
            guard phase == .active, phone.reachable else { return }
            while !Task.isCancelled {
                await refresh()
                try? await Task.sleep(for: .seconds(5))
            }
        }
    }

    private func transcript(_ chat: WatchSnapshot.Chat) -> some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 12) {
                    if let error {
                        Text(error).font(.footnote).foregroundStyle(.secondary)
                    }
                    if chat.turns.isEmpty {
                        Text("No messages yet").foregroundStyle(.secondary)
                    }
                    ForEach(chat.turns) { turn in
                        watchTurn(turn)
                    }
                    Color.clear.frame(height: 1).id("latest")
                }
                .padding(.horizontal, 8)
            }
            .defaultScrollAnchor(.bottom, for: .initialOffset)
            .onChange(of: chat.turns.last?.id) {
                proxy.scrollTo("latest", anchor: .bottom)
            }
        }
    }

    private func watchTurn(_ turn: WatchSnapshot.Turn) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            if !turn.user.isEmpty {
                message(turn.user, label: turn.systemPrompt ? "Birdsong" : "You")
            }
            if !turn.steers.isEmpty {
                message(turn.steers, label: "You")
            }
            if !turn.assistant.isEmpty {
                message(turn.assistant, label: "Birdsong")
            }
            if let status = status(for: turn) {
                Text(status).font(.footnote).foregroundStyle(.secondary)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func message(_ text: String, label: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.caption2).foregroundStyle(.secondary)
            Text((try? AttributedString(markdown: text, options: .init(interpretedSyntax: .inlineOnlyPreservingWhitespace)))
                 ?? AttributedString(text))
                .font(.footnote)
                .fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .combine)
    }

    private func status(for turn: WatchSnapshot.Turn) -> String? {
        if turn.queued == true { return "Queued" }
        if turn.status == "running" { return "Working…" }
        if turn.status == "stopped" { return "Stopped" }
        return nil
    }

    private func refresh() async {
        do {
            guard case .chat(let loaded) = try await phone.fetch(.chat(currentReference)),
                  !Task.isCancelled else { return }
            chat = loaded
            error = nil
        } catch {
            guard !Task.isCancelled else { return }
            self.error = error.localizedDescription
        }
    }
}
