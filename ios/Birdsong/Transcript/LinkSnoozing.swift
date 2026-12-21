import UIKit

/// A screen whose pull request and issue links offer snoozes. Its text finds it through the responder chain.
@MainActor
protocol LinkSnoozing: UIViewController {
    var snoozeMenu: LinkSnoozeMenu { get }
}
