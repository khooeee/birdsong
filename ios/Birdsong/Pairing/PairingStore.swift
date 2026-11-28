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
        guard let saved = read() else { return nil }
        let links = configs(from: saved)
        return links.first(where: { $0.link == saved.currentLink }) ?? links.first
    }

    func loadAll() -> [ServerConfig] {
        guard let saved = read() else { return [] }
        return configs(from: saved)
    }

    private func configs(from saved: StoredPairings) -> [ServerConfig] {
        return saved.links.enumerated().compactMap { index, link in
            let name = saved.names.flatMap { $0.indices.contains(index) ? $0[index] : nil }
            return ServerConfig(link: link, name: name)
        }
    }

    func save(_ config: ServerConfig) {
        let existing = loadAll()
        let name = config.name ?? existing.first(where: { $0.baseURL == config.baseURL })?.name
        guard let current = ServerConfig(link: config.link, name: name) else { return }
        let links = [current] + existing.filter { $0.baseURL != current.baseURL }
        guard let data = try? JSONEncoder().encode(StoredPairings(
            links: links.map(\.link),
            currentLink: current.link,
            names: links.map(\.name)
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
        return StoredPairings(links: [legacyLink], currentLink: legacyLink, names: nil)
    }
}

private struct StoredPairings: Codable {
    let links: [String]
    let currentLink: String?
    let names: [String?]?
}
