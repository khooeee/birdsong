// swift-tools-version: 6.0
import PackageDescription

/// Rattle (.rt) and AnTT (.antt) for the file editor, laid out like the packages in simonbs/TreeSitterLanguages.
let package = Package(
    name: "TreeSitterRattle",
    platforms: [.iOS(.v18)],
    products: [.library(name: "TreeSitterRattleRunestone", targets: ["TreeSitterRattleRunestone"])],
    dependencies: [.package(url: "https://github.com/simonbs/Runestone", exact: "0.5.2")],
    targets: [
        .target(name: "TreeSitterRattle", cSettings: [.headerSearchPath("src")]),
        .target(name: "TreeSitterAnTT", cSettings: [.headerSearchPath("src")]),
        .target(
            name: "TreeSitterRattleRunestone",
            dependencies: ["Runestone", "TreeSitterRattle", "TreeSitterAnTT"],
            resources: [.copy("Queries")]
        ),
    ]
)
