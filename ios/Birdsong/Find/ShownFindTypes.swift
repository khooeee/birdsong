import Foundation

/// Which types of match show: the choice saved on this iPhone, plus any revealed for the current search only.
struct ShownFindTypes {
    private static let savedKey = "findHistoryTypes"
    private var saved: Set<FindHitType>
    private var revealed: Set<FindHitType> = []

    /// Starts from the last choice, or only messages before the first one.
    init() {
        let names = UserDefaults.standard.stringArray(forKey: Self.savedKey) ?? [FindHitType.messages.rawValue]
        saved = Set(names.compactMap(FindHitType.init(rawValue:)))
    }

    /// The shown types in button order.
    var all: [FindHitType] { FindHitType.allCases.filter(contains) }

    func contains(_ type: FindHitType) -> Bool { saved.contains(type) || revealed.contains(type) }

    mutating func toggle(_ type: FindHitType) {
        if contains(type) {
            saved.remove(type)
            revealed.remove(type)
        } else {
            saved.insert(type)
        }
        UserDefaults.standard.set(saved.map(\.rawValue), forKey: Self.savedKey)
    }

    mutating func reveal(_ type: FindHitType) { revealed.insert(type) }

    mutating func hideRevealed() { revealed = [] }
}
