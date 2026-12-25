import Foundation

/// One URLSession and the sockets it pools. Invalidated once the last request using it lets go.
final class HTTPConnection: Sendable {
    private let session: URLSession

    init(config: ServerConfig) {
        let configuration = URLSessionConfiguration.default
        // Event streams ping every 20s, so a minute of silence means the Mac is gone.
        configuration.timeoutIntervalForRequest = 60
        // The local network is HTTP/1.1, where each open event stream holds a connection; the default is 6.
        configuration.httpMaximumConnectionsPerHost = 16
        session = config.urlSession(configuration)
    }

    deinit {
        session.finishTasksAndInvalidate()
    }

    func data(for request: URLRequest) async throws -> (Data, URLResponse) {
        try await checkingMac { try await session.data(for: request) }
    }

    func bytes(for request: URLRequest) async throws -> (URLSession.AsyncBytes, URLResponse) {
        try await checkingMac { try await session.bytes(for: request) }
    }

    /// Refusing a certificate reads as a cancelled request, though nobody cancelled it.
    private func checkingMac<T>(_ request: () async throws -> T) async throws -> T {
        do {
            return try await request()
        } catch let error as URLError where error.code == .cancelled && !Task.isCancelled {
            throw WrongMacError()
        }
    }
}
