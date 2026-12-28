import AVFoundation
import UIKit
import VisionKit

/// The camera, looking for the pairing QR code the desktop shows. Hands over its link and closes; other codes only
/// get a hint.
final class PairingScannerViewController: UIViewController {
    private let onLink: (String) -> Void
    private let scanner = DataScannerViewController(recognizedDataTypes: [.barcode(symbologies: [.qr])], isHighlightingEnabled: true)
    private let hint = UILabel()
    private var finished = false

    /// Why the camera can't scan, or nil when it can. Asks for camera access the first time.
    static func unavailableReason() async -> String? {
        guard DataScannerViewController.isSupported else { return "This device can't scan QR codes. Paste the pairing link instead." }
        guard await AVCaptureDevice.requestAccess(for: .video) else {
            return "Turn on Camera for Birdsong in the Settings app to scan, or paste the pairing link instead."
        }
        return DataScannerViewController.isAvailable ? nil : "The camera isn't available. Paste the pairing link instead."
    }

    init(onLink: @escaping (String) -> Void) {
        self.onLink = onLink
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Scan QR Code"
        navigationItem.leftBarButtonItem = dismissButton(.cancel)

        scanner.delegate = self
        addChild(scanner)
        scanner.view.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(scanner.view)
        scanner.didMove(toParent: self)

        hint.text = "Point at the QR code in Birdsong Settings → Mobile on your desktop, or from birdsong-server pair."
        hint.font = .preferredFont(forTextStyle: .callout)
        hint.adjustsFontForContentSizeCategory = true
        hint.textColor = .white
        hint.textAlignment = .center
        hint.numberOfLines = 0
        hint.translatesAutoresizingMaskIntoConstraints = false
        let banner = UIView()
        banner.backgroundColor = .black.withAlphaComponent(0.7)
        banner.layer.cornerRadius = 12
        banner.translatesAutoresizingMaskIntoConstraints = false
        banner.addSubview(hint)
        view.addSubview(banner)

        NSLayoutConstraint.activate(scanner.view.edgeConstraints(to: view) + hint.edgeConstraints(to: banner, inset: 12) + [
            banner.leadingAnchor.constraint(equalTo: view.layoutMarginsGuide.leadingAnchor),
            banner.trailingAnchor.constraint(equalTo: view.layoutMarginsGuide.trailingAnchor),
            banner.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -16),
        ])
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        do {
            try scanner.startScanning()
        } catch {
            showHint("Couldn't start the camera: \(error.localizedDescription)")
        }
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        scanner.stopScanning()
    }

    private func showHint(_ text: String) {
        hint.text = text
        UIAccessibility.post(notification: .announcement, argument: text)
    }

    private func read(_ items: [RecognizedItem]) {
        guard !finished else { return }
        let codes = items.compactMap { item -> String? in
            guard case .barcode(let barcode) = item else { return nil }
            return barcode.payloadStringValue
        }
        guard !codes.isEmpty else { return }
        guard let link = codes.first(where: { ServerConfig(link: $0) != nil }) else {
            return showHint("That isn't a Birdsong QR code. Open Birdsong Settings → Mobile on your desktop and click Show QR Code, or run birdsong-server pair.")
        }
        finished = true
        scanner.stopScanning()
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        onLink(link)
        dismiss(animated: true)
    }
}

extension PairingScannerViewController: DataScannerViewControllerDelegate {
    func dataScanner(_ dataScanner: DataScannerViewController, didAdd addedItems: [RecognizedItem], allItems: [RecognizedItem]) {
        read(addedItems)
    }

    /// The code in view can be swapped for another without leaving the frame.
    func dataScanner(_ dataScanner: DataScannerViewController, didUpdate updatedItems: [RecognizedItem], allItems: [RecognizedItem]) {
        read(updatedItems)
    }

    func dataScanner(_ dataScanner: DataScannerViewController, becameUnavailableWithError error: DataScannerViewController.ScanningUnavailable) {
        showHint("The camera isn't available. Cancel and paste the pairing link instead.")
    }
}
