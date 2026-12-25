import UIKit

/// Also available from the first screen, without pairing or going online.
final class OpenSourceViewController: UIViewController {
    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Open Source Licenses"
        let text = UITextView()
        text.isEditable = false
        text.font = .preferredFont(forTextStyle: .body)
        text.adjustsFontForContentSizeCategory = true
        text.backgroundColor = UIColor(resource: .canvas)
        text.textContainerInset = UIEdgeInsets(top: 16, left: 16, bottom: 16, right: 16)
        text.text = ["OpenSource", "antt-LICENSE"].compactMap { name -> String? in
            guard let url = Bundle.main.url(forResource: name, withExtension: "txt") else { return nil }
            return try? String(contentsOf: url, encoding: .utf8)
        }.joined(separator: "\n")
        view = text
    }
}
