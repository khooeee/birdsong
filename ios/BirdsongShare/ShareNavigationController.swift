import UIKit

/// What iOS opens when you pick Birdsong in another app's share menu: the share form in a navigation bar.
final class ShareNavigationController: UINavigationController {
    override func viewDidLoad() {
        super.viewDidLoad()
        guard let context = extensionContext else { return }
        setViewControllers([ShareFormViewController(context: context)], animated: false)
    }
}
