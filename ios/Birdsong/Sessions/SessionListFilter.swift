/// What the rail shows: titles containing `text`, and under `unreadOnly` only unread or running sessions plus `openId`,
/// the last one opened, which opening marks read. Home always shows.
struct SessionListFilter {
    var text = ""
    var unreadOnly = false
    var openId: String?

    func shows(_ session: Session) -> Bool {
        if session.home == true { return true }
        if unreadOnly && session.unread != true && !session.isBusy && session.id != openId { return false }
        return text.isEmpty || session.title.localizedCaseInsensitiveContains(text)
    }
}
