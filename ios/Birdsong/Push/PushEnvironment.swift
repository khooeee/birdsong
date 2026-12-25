import Foundation

/// Which of Apple's push gateways this install's token works on. It follows how the app was signed, so it is read from
/// the provisioning profile inside the app.
enum PushEnvironment {
    /// True for a development-signed install, from Xcode or a development IPA. Shareable IPAs use the production
    /// gateway, as do TestFlight and App Store installs, which carry no profile.
    static let isSandbox: Bool = {
        #if targetEnvironment(simulator)
        return true
        #else
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let signed = try? Data(contentsOf: url)
        else { return false }
        return entitlement(inProfile: signed) == "development"
        #endif
    }()

    /// The profile is a property list wrapped in a signature, so this reads just the list in the middle.
    private static func entitlement(inProfile signed: Data) -> String? {
        guard let start = signed.range(of: Data("<?xml".utf8))?.lowerBound,
              let end = signed.range(of: Data("</plist>".utf8), in: start..<signed.endIndex)?.upperBound,
              let profile = try? PropertyListSerialization.propertyList(from: signed[start..<end], format: nil),
              let entitlements = (profile as? [String: Any])?["Entitlements"] as? [String: Any]
        else { return nil }
        return entitlements["aps-environment"] as? String
    }
}
