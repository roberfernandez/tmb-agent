// swift-tools-version: 6.0
import PackageDescription

// Nucli portable del motor: es compila i es prova igual a Linux que a macOS/iOS.
let package = Package(
    name: "ServeiMotorCore",
    platforms: [.iOS(.v18), .macOS(.v14)],
    products: [.library(name: "ServeiMotorCore", targets: ["ServeiMotorCore"])],
    dependencies: [
        // Port de jsoup, la mateixa llibreria que fa servir el motor Android.
        .package(url: "https://github.com/scinfu/SwiftSoup.git", exact: "2.15.1")
    ],
    targets: [
        .target(name: "ServeiMotorCore", dependencies: ["SwiftSoup"]),
        .executableTarget(name: "paritat", dependencies: ["ServeiMotorCore"]),
        .executableTarget(name: "paritat-motor", dependencies: ["ServeiMotorCore"], swiftSettings: [.swiftLanguageMode(.v5)]),
        .testTarget(name: "ServeiMotorCoreTests", dependencies: ["ServeiMotorCore"])
    ]
)
