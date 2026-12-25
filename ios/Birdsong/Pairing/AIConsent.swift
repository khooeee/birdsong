import Foundation
import Security

/// A separate item in the pairing keychain group so an upgrade must opt in before even an old pairing can be used.
enum AIConsent {
    private static var query: [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "com.khooeee.birdsong",
            kSecAttrAccount as String: "ai-consent-v1",
        ]
    }

    static var granted: Bool {
        SecItemCopyMatching(query as CFDictionary, nil) == errSecSuccess
    }

    static func setGranted(_ granted: Bool) -> Bool {
        if !granted {
            let status = SecItemDelete(query as CFDictionary)
            return status == errSecSuccess || status == errSecItemNotFound
        }
        var item = query
        item[kSecValueData as String] = Data([1])
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary, nil)
        return status == errSecSuccess || status == errSecDuplicateItem
    }
}
