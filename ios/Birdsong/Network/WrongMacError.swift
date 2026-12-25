import Foundation

/// What answered on the local network doesn't have the certificate from the pairing link.
struct WrongMacError: LocalizedError {
    var errorDescription: String? {
        "This isn't the Mac you paired with, or its certificate changed. Copy a new link from Birdsong's Settings."
    }
}
