import Foundation
import Security

/// Pairing links (they hold tokens) in the Keychain.
struct PairingStore {
    private let query: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "com.khooeee.birdsong",
        kSecAttrAccount as String: "pairing-link",
    ]

    func load() -> ServerConfig? {
        let saved = read()
        return saved?.currentLink.flatMap(ServerConfig.init(link:)) ?? loadAll().first
    }

    func loadAll() -> [ServerConfig] {
        guard let saved = read() else { return [] }
        return saved.links.compactMap(ServerConfig.init(link:))
    }

    func save(_ config: ServerConfig) {
        let links = ([config] + loadAll()).reduce(into: [ServerConfig]()) { result, next in
            if !result.contains(where: { $0.baseURL == next.baseURL }) {
                result.append(next)
            }
        }
        guard let data = try? JSONEncoder().encode(StoredPairings(
            links: links.map(\.link),
            currentLink: config.link
        )) else { return }

        let update = [kSecValueData as String: data] as CFDictionary
        if SecItemUpdate(query as CFDictionary, update) == errSecItemNotFound {
            var item = query
            item[kSecValueData as String] = data
            // ThisDeviceOnly: tokens never move to another phone through a backup restore.
            item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            SecItemAdd(item as CFDictionary, nil)
        }
    }

    private func read() -> StoredPairings? {
        var lookup = query
        lookup[kSecReturnData as String] = true
        lookup[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        guard SecItemCopyMatching(lookup as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data
        else { return nil }

        if let saved = try? JSONDecoder().decode(StoredPairings.self, from: data) {
            return saved
        }
        guard let legacyLink = String(data: data, encoding: .utf8),
              ServerConfig(link: legacyLink) != nil
        else { return nil }
        return StoredPairings(links: [legacyLink], currentLink: legacyLink)
    }
}

private struct StoredPairings: Codable {
    let links: [String]
    let currentLink: String?
}
