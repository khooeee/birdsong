import SwiftUI

struct WatchReplyControls: View {
    let phone: WatchPhoneConnection
    let reference: WatchSessionReference
    @State private var recorder = WatchRecorder()
    @State private var starting = false

    var body: some View {
        VStack(spacing: 4) {
            if let error = recorder.error {
                Text(error).font(.caption2).foregroundStyle(.red)
            }
            if let startedAt = recorder.startedAt {
                recordingControls(startedAt)
            } else if let pending = phone.outbox.pending[reference] {
                pendingControls(pending)
            } else {
                if phone.outbox.lastSent == reference {
                    Label("Sent", systemImage: "checkmark").font(.caption2).foregroundStyle(.secondary)
                }
                Button("Reply", systemImage: "mic.fill") { starting = true }
                    .buttonStyle(.borderedProminent)
                    .disabled(starting)
            }
        }
        .controlSize(.small)
        .task(id: starting) {
            guard starting else { return }
            await recorder.start()
            starting = false
        }
        .onDisappear { recorder.cancel() }
    }

    private func recordingControls(_ startedAt: Date) -> some View {
        VStack(spacing: 4) {
            TimelineView(.periodic(from: startedAt, by: 1)) { timeline in
                let elapsed = max(0, Int((recorder.endedAt ?? timeline.date).timeIntervalSince(startedAt)))
                Label(
                    "\(elapsed / 60):\(elapsed % 60, format: .number.precision(.integerLength(2)))",
                    systemImage: recorder.endedAt == nil ? "record.circle.fill" : "stop.circle"
                )
                .font(.caption.monospacedDigit())
                .foregroundStyle(recorder.endedAt == nil ? Color.red : Color.secondary)
                .accessibilityLabel(recorder.endedAt == nil ? "Recording" : "Recording finished")
            }

            HStack {
                Button("Cancel", role: .cancel) {
                    recorder.cancel()
                    recorder.error = nil
                }
                Button("Send") {
                    recorder.send { try phone.send($0, to: reference) }
                }
                .buttonStyle(.borderedProminent)
            }
        }
    }

    private func pendingControls(_ pending: WatchOutbox.Pending) -> some View {
        TimelineView(.periodic(from: pending.sentAt, by: 5)) { timeline in
            VStack(spacing: 4) {
                if let error = pending.error {
                    Text(error).font(.caption2).foregroundStyle(.red)
                } else {
                    Text(phone.reachable ? "Sending…" : "Waiting for iPhone…")
                        .font(.caption2).foregroundStyle(.secondary)
                }
                if pending.error != nil || timeline.date.timeIntervalSince(pending.sentAt) >= 35 {
                    HStack {
                        if pending.error != nil {
                            Button("Discard", role: .destructive) { phone.outbox.discard(pending) }
                        }
                        Button("Retry") { phone.retry(pending) }
                            .buttonStyle(.bordered)
                    }
                }
            }
        }
    }
}
