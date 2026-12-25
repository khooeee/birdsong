import UIKit

/// The navigation bar waveform toggles voice, shows the agent’s activity and explains failures.
/// Voice that is on follows the open session, so its screen calls `follow()` when it appears.
final class VoiceBarButtonItem: UIBarButtonItem {
    let listening = UIBarButtonItem()
    private let voice: VoiceController
    private let sessionId: String
    private weak var presenter: UIViewController?

    init(voice: VoiceController, sessionId: String, presenter: UIViewController) {
        self.voice = voice
        self.sessionId = sessionId
        self.presenter = presenter
        super.init()
        target = self
        action = #selector(tapped)
        listening.target = self
        listening.action = #selector(toggleListening)
        NotificationCenter.default.addObserver(self, selector: #selector(voiceChanged), name: VoiceController.didChange, object: voice)
        update()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    @objc private func tapped() {
        voice.toggle(sessionId: sessionId, title: callTitle)
    }

    func follow() {
        voice.follow(sessionId: sessionId, title: callTitle)
    }

    /// The call's name on the lock screen: the session's title, as its screen shows it.
    private var callTitle: String {
        let title = presenter?.title ?? ""
        return title.isEmpty ? "Untitled session" : title
    }

    @objc private func toggleListening() {
        voice.toggleListening(sessionId: sessionId)
    }

    @objc private func voiceChanged() {
        update()
        guard voice.state == .off, voice.sessionId == sessionId, let error = voice.error, let presenter,
              presenter.viewIfLoaded?.window != nil, presenter.presentedViewController == nil
        else { return }
        let alert = UIAlertController(title: "Voice stopped", message: error, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .cancel))
        alert.addAction(UIAlertAction(title: "Try Again", style: .default) { [voice, sessionId, callTitle] _ in
            voice.start(sessionId: sessionId, title: callTitle)
        })
        presenter.present(alert, animated: true)
    }

    private func update() {
        let isVoiceOn = voice.isOn(sessionId: sessionId)
        if isVoiceOn, case .live = voice.state {
            listening.isHidden = false
            listening.image = UIImage(systemName: voice.micPaused ? "mic.slash.fill" : "mic.fill")
            listening.tintColor = voice.micPaused ? .systemRed : nil
            listening.accessibilityLabel = voice.micPaused ? "Resume Listening" : "Stop Listening"
        } else {
            listening.isHidden = true
        }
        style = isVoiceOn ? .prominent : .plain
        tintColor = isVoiceOn ? .systemIndigo : nil
        removeAllSymbolEffects()
        switch isVoiceOn ? voice.state : .off {
        case .off, .live(.idle):
            setSymbol("waveform")
        case .connecting:
            setSymbol("waveform")
            addSymbolEffect(.pulse)
        case .live(.thinking):
            setSymbol("ellipsis")
            addSymbolEffect(.variableColor.iterative)
        case .live(.speaking):
            setSymbol("waveform")
            addSymbolEffect(.variableColor.iterative)
        }
        accessibilityLabel = isVoiceOn ? "Stop Voice" : "Start Voice"
    }

    private func setSymbol(_ name: String) {
        setSymbolImage(UIImage(systemName: name)!, contentTransition: .replace)
    }
}
