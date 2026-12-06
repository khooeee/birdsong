import SwiftUI

struct WatchSessionList: View {
    let phone: WatchPhoneConnection
    @Environment(\.scenePhase) private var phase
    @State private var rail: WatchSnapshot.Rail?
    @State private var error: String?
    @State private var path: [WatchSessionReference] = []

    var body: some View {
        NavigationStack(path: $path) {
            Group {
                if let rail, !rail.sessions.isEmpty {
                    List(rail.sessions) { session in
                        NavigationLink(value: WatchSessionReference(id: session.id, server: rail.server)) {
                            sessionRow(session)
                        }
                    }
                } else if let error {
                    ContentUnavailableView("Can’t Load Sessions", systemImage: "iphone.slash", description: Text(error))
                } else if rail != nil {
                    ContentUnavailableView("No Sessions", systemImage: "bubble.left.and.bubble.right")
                } else if !phone.reachable {
                    ContentUnavailableView("Waiting for iPhone", systemImage: "iphone")
                } else {
                    ProgressView()
                }
            }
            .navigationTitle("Birdsong")
            .navigationDestination(for: WatchSessionReference.self) { reference in
                WatchChatView(phone: phone, reference: reference)
            }
        }
        .onChange(of: phone.openedSession, initial: true) {
            guard let reference = phone.openedSession else { return }
            phone.openedSession = nil
            if path.last?.id != reference.id { path = [reference] }
        }
        .task(id: phase == .active && path.isEmpty && phone.reachable) {
            guard phase == .active, path.isEmpty, phone.reachable else { return }
            while !Task.isCancelled {
                await refresh()
                try? await Task.sleep(for: .seconds(6))
            }
        }
    }

    private func sessionRow(_ session: WatchSessionSummary) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Text(session.title).lineLimit(2)
            Spacer(minLength: 4)
            if session.status == "running" {
                Image(systemName: "bolt.fill")
                    .foregroundStyle(.orange)
                    .accessibilityLabel("Running")
            }
            if session.unread == true {
                Image(systemName: "circle.fill")
                    .font(.system(size: 7))
                    .foregroundStyle(.tint)
                    .accessibilityLabel("Unread")
            }
        }
    }

    private func refresh() async {
        do {
            guard case .sessions(let loaded) = try await phone.fetch(.sessions), !Task.isCancelled else { return }
            rail = loaded
            error = nil
        } catch {
            guard !Task.isCancelled else { return }
            self.error = error.localizedDescription
        }
    }
}
