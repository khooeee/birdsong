/// What the rail shows: titles containing `text`, sessions with every one of `tags`, and under `unreadOnly` only unread
/// or running sessions, and ones with a background task running. Unread only and tags both keep `openId`, the last one
/// opened: opening marks it read, and a new one has no tags yet. Home always shows.
struct SessionListFilter {
    var text = ""
    var unreadOnly = false
    var tags: [String] = []
    var openId: String?

    func shows(_ session: Session) -> Bool {
        if session.home == true { return true }
        if session.id != openId {
            if unreadOnly && session.unread != true && !session.isBusy && !session.hasRunningBackgroundTask { return false }
            if !tags.allSatisfy({ (session.tags ?? []).containsTag($0) }) { return false }
        }
        return text.isEmpty || session.title.localizedCaseInsensitiveContains(text)
    }
}
