import Foundation

extension URL {
    /// Whether a link in a message opens: web, email, or an app install over https. Anything else stays plain text.
    var isOpenableLink: Bool {
        switch scheme?.lowercased() {
        case "http", "https", "mailto": return true
        case "itms-services":
            let items = URLComponents(url: self, resolvingAgainstBaseURL: false)?.queryItems
            guard items?.first(where: { $0.name == "action" })?.value == "download-manifest",
                  let manifest = items?.first(where: { $0.name == "url" })?.value,
                  let manifestURL = URL(string: manifest)
            else { return false }
            return manifestURL.scheme?.lowercased() == "https" && manifestURL.host != nil
        default: return false
        }
    }
}
