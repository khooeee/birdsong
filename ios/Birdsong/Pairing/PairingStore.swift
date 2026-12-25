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
        write(StoredPairings(
            links: links.map(\.link),
            currentLink: current.link,
            names: links.map(\.name)
        ))
    }

    /// Saves `config`'s new name. The order and the current connection stay as they are.
    func rename(_ config: ServerConfig) {
        guard let saved = read() else { return }
        let all = configs(from: saved).map { $0.baseURL == config.baseURL ? config : $0 }
        write(StoredPairings(links: all.map(\.link), currentLink: saved.currentLink, names: all.map(\.name)))
    }

    func delete(_ config: ServerConfig) {
        guard let saved = read() else { return }
        let all = loadAll()
        let remaining = all.filter { $0.baseURL != config.baseURL }
        guard remaining.count != all.count else { return }
        if remaining.isEmpty {
            SecItemDelete(query as CFDictionary)
            return
        }
        write(StoredPairings(
            links: remaining.map(\.link),
            currentLink: remaining.contains(where: { $0.link == saved.currentLink }) ? saved.currentLink : nil,
            names: remaining.map(\.name)
        ))
    }

    private func write(_ stored: StoredPairings) {
        guard let data = try? JSONEncoder().encode(stored) else { return }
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

        return try? JSONDecoder().decode(StoredPairings.self, from: data)
    }
}

private struct StoredPairings: Codable {
    let links: [String]
    let currentLink: String?
    let names: [String?]?
}
