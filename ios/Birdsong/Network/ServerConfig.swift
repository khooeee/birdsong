import Foundation

/// Where the desktop app is and the token it pairs with, from `birdsong://<mac>.ts.net[:port]?token=…` for Tailscale
/// or `birdsong://<mac>.local:<port>?token=…&cert=…` for the local network.
struct ServerConfig: Sendable, Equatable {
    let link: String
    let baseURL: URL
    let token: String
    let name: String?
    /// Fingerprint of the only certificate to accept, on the local network; nil over Tailscale.
    let certificate: String?

    var displayName: String {
        if let name { return name }
        guard let host = baseURL.host else { return baseURL.absoluteString }
        return baseURL.port.map { "\(host):\($0)" } ?? host
    }

    /// No pairing link can construct this configuration or turn it into an HTTP endpoint.
    static let demo = ServerConfig()

    private init() {
        link = ""
        baseURL = URL(string: "birdsong-demo://offline")!
        token = ""
        name = "Offline Demo"
        certificate = nil
    }

    init?(link raw: String, name rawName: String? = nil) {
        let link = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let components = URLComponents(string: link),
              components.scheme?.lowercased() == "birdsong",
              let host = components.host?.lowercased(),
              let token = components.queryItems?.first(where: { $0.name == "token" })?.value, !token.isEmpty
        else { return nil }
        let local = host.hasSuffix(".local")
        let certificate = local ? components.queryItems?.first(where: { $0.name == "cert" })?.value : nil
        guard local ? certificate?.isEmpty == false : Self.allowedHost(host) else { return nil }
        var base = URLComponents()
        // Tailscale and the local network are https; plain http is only for the simulator on this Mac.
        base.scheme = ["localhost", "127.0.0.1"].contains(host) ? "http" : "https"
        base.host = host
        base.port = components.port
        guard let baseURL = base.url else { return nil }
        self.link = link
        self.baseURL = baseURL
        self.token = token
        self.certificate = certificate
        self.name = rawName?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
    }

    /// Links to one Mac over Tailscale and the local network differ in address but share its token.
    func isSameMac(as other: ServerConfig) -> Bool {
        baseURL == other.baseURL || token == other.token
    }

    /// What to check when the Mac can't be reached.
    var reachHint: String {
        certificate == nil
            ? "Check Tailscale is on and Birdsong is open."
            : "Check this device is on your Mac's network, Local Network is on for Birdsong in Settings, and Birdsong is open."
    }

    /// A session that accepts this Mac's certificate. Invalidate it when done, as it holds on to its delegate.
    func urlSession(_ configuration: URLSessionConfiguration) -> URLSession {
        let delegate = certificate.map(PinnedCertificate.init(sha256:))
        return URLSession(configuration: configuration, delegate: delegate, delegateQueue: nil)
    }

    /// A WebSocket URL for a path under the Mac (http→ws, https→wss); auth rides in the query.
    func webSocketURL(path: [String], query: [URLQueryItem] = []) -> URL? {
        guard self != .demo, var components = URLComponents(url: baseURL, resolvingAgainstBaseURL: false) else { return nil }
        components.scheme = baseURL.scheme == "https" ? "wss" : "ws"
        components.path = "/" + path.joined(separator: "/")
        components.queryItems = query.isEmpty ? nil : query
        components.percentEncodedQuery = components.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B")
        return components.url
    }

    /// An authorized request for a path under the Mac's base URL.
    func request(_ path: [String], query: [URLQueryItem] = [], method: String = "GET") -> URLRequest {
        var url = path.reduce(baseURL) { $0.appending(component: $1) }
        if !query.isEmpty, var components = URLComponents(url: url, resolvingAgainstBaseURL: false) {
            components.queryItems = query
            // URLSearchParams interprets a bare plus as a space.
            components.percentEncodedQuery = components.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B")
            if let built = components.url { url = built }
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        return request
    }

    func jsonRequest(_ path: [String], method: String = "POST", body: some Encodable) throws -> URLRequest {
        var request = request(path, method: method)
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(body)
        return request
    }

    /// The server name the desktop suggests in its link (`&name=…`), for the pair form to fill in.
    static func suggestedName(inLink raw: String) -> String? {
        URLComponents(string: raw.trimmingCharacters(in: .whitespacesAndNewlines))?
            .queryItems?.first(where: { $0.name == "name" })?.value?
            .trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
    }

    /// Your tailnet, or this Mac for the simulator; a `.local` name needs a certificate instead. A link to any other host would send your prompts there.
    private static func allowedHost(_ host: String) -> Bool {
        host == "localhost" || host == "127.0.0.1" || host.hasSuffix(".ts.net")
    }
}

private extension String {
    var nilIfEmpty: String? { isEmpty ? nil : self }
}
