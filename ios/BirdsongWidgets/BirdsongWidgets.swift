import ActivityKit
import SwiftUI
import WidgetKit

@main
struct BirdsongWidgets: WidgetBundle {
    var body: some Widget {
        SessionLiveActivityWidget()
    }
}

/// The Lock Screen card and Dynamic Island for one running Birdsong session.
struct SessionLiveActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SessionActivityAttributes.self) { context in
            LockScreenView(context: context)
                .widgetURL(sessionURL(context.attributes.sessionId))
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Label(context.state.status, systemImage: context.state.needsYou ? "exclamationmark.circle.fill" : "play.circle.fill")
                        .font(.caption)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.state.startedDate, style: .timer)
                        .font(.caption.monospacedDigit())
                        .frame(maxWidth: 56)
                }
                DynamicIslandExpandedRegion(.center) {
                    Text(context.state.title).lineLimit(1).font(.headline)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(context.state.detail).lineLimit(1).font(.caption).foregroundStyle(.secondary)
                }
            } compactLeading: {
                Image(systemName: context.state.needsYou ? "exclamationmark.circle.fill" : "play.circle.fill")
                    .foregroundStyle(context.state.needsYou ? .orange : .green)
            } compactTrailing: {
                Text(context.state.startedDate, style: .timer)
                    .font(.caption2.monospacedDigit())
                    .frame(maxWidth: 44)
            } minimal: {
                Image(systemName: context.state.needsYou ? "exclamationmark.circle.fill" : "play.circle.fill")
                    .foregroundStyle(context.state.needsYou ? .orange : .green)
            }
            .widgetURL(sessionURL(context.attributes.sessionId))
        }
    }
}

private struct LockScreenView: View {
    let context: ActivityViewContext<SessionActivityAttributes>

    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: context.state.needsYou ? "exclamationmark.circle.fill" : "play.circle.fill")
                .foregroundStyle(context.state.needsYou ? .orange : .green)
            VStack(alignment: .leading, spacing: 2) {
                Text(context.state.title).lineLimit(1).font(.headline)
                Text(context.state.detail).lineLimit(1).font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer()
            VStack(alignment: .trailing, spacing: 2) {
                Text(context.state.status).font(.caption.weight(.semibold))
                    .foregroundStyle(context.state.needsYou ? .orange : .primary)
                Text(context.state.startedDate, style: .timer)
                    .font(.caption.monospacedDigit()).foregroundStyle(.secondary)
            }
        }
        .padding(12)
        .activityBackgroundTint(Color.black.opacity(0.35))
        .activitySystemActionForegroundColor(.white)
    }
}

/// Tapping opens the app at the session; AppCoordinator routes this host.
private func sessionURL(_ sessionId: String) -> URL {
    URL(string: "birdsong://session/\(sessionId)")!
}
