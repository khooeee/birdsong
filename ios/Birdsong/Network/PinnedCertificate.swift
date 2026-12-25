import CryptoKit
import Foundation

/// Trusts only the certificate whose fingerprint came in the pairing link, since no public authority can vouch for a
/// Mac on the local network. Any other one is refused before the token is sent.
final class PinnedCertificate: NSObject, URLSessionDelegate {
    /// Unpadded base64url of the certificate's SHA-256.
    private let sha256: String

    init(sha256: String) {
        self.sha256 = sha256
    }

    func urlSession(
        _ session: URLSession,
        didReceive challenge: URLAuthenticationChallenge,
        completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void
    ) {
        guard let trust = challenge.protectionSpace.serverTrust else {
            return completionHandler(.performDefaultHandling, nil)
        }
        guard let chain = SecTrustCopyCertificateChain(trust) as? [SecCertificate], let certificate = chain.first,
              Self.fingerprint(of: certificate) == sha256
        else { return completionHandler(.cancelAuthenticationChallenge, nil) }
        Self.accept(certificate, in: trust)
        completionHandler(.useCredential, URLCredential(trust: trust))
    }

    /// Makes `trust` itself pass, now that the fingerprint matched. By the rules for public websites it fails: nobody
    /// signed the certificate, it lasts ten years and it doesn't name the Mac's address.
    private static func accept(_ certificate: SecCertificate, in trust: SecTrust) {
        SecTrustSetPolicies(trust, SecPolicyCreateBasicX509())
        SecTrustSetAnchorCertificates(trust, [certificate] as CFArray)
        SecTrustSetAnchorCertificatesOnly(trust, true)
        _ = SecTrustEvaluateWithError(trust, nil)
    }

    private static func fingerprint(of certificate: SecCertificate) -> String {
        Data(SHA256.hash(data: SecCertificateCopyData(certificate) as Data)).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}
