import UIKit

/// A permission or question above the composer. A successful reply stays disabled until the Mac
/// removes the request. A failed reply can only re-enable the request it belongs to.
class AgentRequestView: UIView {
    private var client: BirdsongClient?
    private var sessionId = ""
    private(set) var busy = false
    var onError: ((any Error) -> Void)?
    var requestId: String? {
        didSet {
            isHidden = requestId == nil
            if requestId != oldValue { busy = false }
        }
    }

    func setUpCard(_ views: [UIView]) {
        isHidden = true
        backgroundColor = UIColor(resource: .accentSoft)
        layer.cornerRadius = 12
        let stack = UIStackView(arrangedSubviews: views)
        stack.axis = .vertical
        stack.spacing = 8
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        NSLayoutConstraint.activate(stack.edgeConstraints(to: self, inset: 12))
    }

    func connect(client: BirdsongClient, sessionId: String) {
        self.client = client
        self.sessionId = sessionId
    }

    /// Subclasses refresh their controls when a reply starts or fails.
    func updateControls() {}

    func send(_ call: @escaping (BirdsongClient, String, String) async throws -> Void) {
        guard let requestId, let client, !busy else { return }
        busy = true
        updateControls()
        Task { [sessionId] in
            do {
                try await call(client, requestId, sessionId)
            } catch {
                guard self.requestId == requestId else { return }
                busy = false
                updateControls()
                onError?(error)
            }
        }
    }
}
