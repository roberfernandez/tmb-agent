import Foundation
import XCTest
@testable import ServeiMotorCore

/// Contra `simulador/simulador.mjs`: `MIRALIN_SIM=http://127.0.0.1:8413 swift test`.
final class ClientTests: XCTestCase {
    private typealias E = CorporateMiralinClient.ClientError
    private func base() throws -> URL {
        guard let s = ProcessInfo.processInfo.environment["MIRALIN_SIM"] else { throw XCTSkip("Cal el simulador HTTP") }
        return URL(string: s)!
    }
    private func fetch(_ user: String, stop: Int = 417) async throws -> CorporateBoardParser.Board {
        try await CorporateMiralinClient(testBase: base()).fetch(username: user, password: "demo", stop: stop)
    }
    private func error(_ user: String) async throws -> E? {
        do { _ = try await fetch(user); return nil } catch let e as E { return e }
    }
    private func hits(_ user: String) async throws -> [String] {
        let u = try base().appendingPathComponent("_hits/\(user)")
        return try await Task.detached { try JSONDecoder().decode([String].self, from: Data(contentsOf: u)) }.value
    }

    func testLlegeixLesTaules() async throws {
        let b = try await fetch("demo")
        XCTAssertTrue(b.via1.present && b.via2.present)
        XCTAssertFalse(b.via2.rows.isEmpty)
    }
    func testContrasenyaRebutjadaNomesSenviaUnaVegada() async throws {
        let e = try await error("denegat")
        XCTAssertEqual(e, .accessDenied(401))
        XCTAssertEqual(e?.blocks, true)
        let h = try await hits("denegat")
        XCTAssertEqual(h.count, 1)
    }
    func testNoSegueixUnaRedireccioExterna() async throws {
        let e = try await error("sso")
        XCTAssertEqual(e?.blocks, true)
        XCTAssertFalse("\(e!)".contains("tiquet"), "el tiquet de Location no s'ha de mostrar")
        let leaked = try await hits("_extern")
        XCTAssertEqual(leaked, [], "la credencial no surt de l'origen")
    }
    func testRedireccioInternaIBucle() async throws {
        _ = try await fetch("intern")
        let e = try await error("bucle")
        XCTAssertEqual(e?.blocks, true)
        let h = try await hits("bucle")
        XCTAssertEqual(h.count, 6)
    }
    func testPaginaDidentificacioIAltresRespostes() async throws {
        let login = try await error("login"), json = try await error("json"), big = try await error("gran"), down = try await error("caigut")
        XCTAssertEqual(login?.blocks, true)
        XCTAssertEqual(json?.blocks, false)
        XCTAssertEqual(big, .response("Resposta HTML massa gran."))
        XCTAssertEqual(down, .response("Resposta del servidor: HTTP 503"))
    }
    func testNoEnviaGaletes() async throws {
        _ = try await fetch("galeta")
        _ = try await fetch("galeta")
        let h = try await hits("galeta")
        XCTAssertEqual(h, ["", ""])
    }
    func testEntradesIncorrectesNoFanCapPeticio() async throws {
        for (u, s) in [("a:b", 417), ("  ", 417), ("demo", 412)] {
            do { _ = try await fetch(u, stop: s); XCTFail() } catch let e as E { XCTAssertTrue(e.blocks) }
        }
    }
    func testNomesAccepteTMB() {
        for (u, ok) in [("https://aplicacions.tmb.cat/x", true), ("https://aplicacions.tmb.cat:443/x", true), ("http://aplicacions.tmb.cat/x", false),
                        ("https://aplicacions.tmb.cat.evil.com/", false), ("https://a@aplicacions.tmb.cat/", false), ("https://aplicacions.tmb.cat:8443/", false)] {
            XCTAssertEqual(CorporateMiralinClient.allowedUrl(URL(string: u)!), ok, u)
        }
    }
}
