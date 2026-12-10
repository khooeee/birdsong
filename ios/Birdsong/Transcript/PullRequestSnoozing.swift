import UIKit

/// A screen whose pull request links offer snoozes. Its text finds it through the responder chain.
@MainActor
protocol PullRequestSnoozing: UIViewController {
    var snoozeMenu: PullRequestSnoozeMenu { get }
}
