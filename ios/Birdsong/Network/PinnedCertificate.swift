import CryptoKit
import Foundation

/// Trusts only the certificate whose fingerprint came in the pairing link, since no public authority can vouch for a
/// Mac on the local network. Any other one is refused before the token is sent.
///
/// It answers for each task, not for the session: `URLSession.bytes(for:)`, which the event streams use, never asks the
/// session's version of this method and would refuse the Mac. Data requests and web sockets ask this one too.
final class PinnedCertificate: NSObject, URLSessionTaskDelegate {
    /// Unpadded base64url of the certificate's SHA-256.
    private let sha256: String

    init(sha256: String) {
        self.sha256 = sha256
    }

    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        didReceive challenge: URLAuthenticationChallenge,
        completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void
    ) {
        guard let trust = challenge.protectionSpace.serverTrust else {
            return completionHandler(.performDefaultHandling, nil)
        }
        guard let chain = SecTrustCopyCertificateChain(trust) as? [SecCertificate], let certificate = chain.first,
              Self.fingerprint(of: certificate) == sha256
        else { return completionHandler(.cancelAuthenticationChallenge, nil) }
        completionHandler(.useCredential, URLCredential(trust: trust))
    }

    private static func fingerprint(of certificate: SecCertificate) -> String {
        Data(SHA256.hash(data: SecCertificateCopyData(certificate) as Data)).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}
