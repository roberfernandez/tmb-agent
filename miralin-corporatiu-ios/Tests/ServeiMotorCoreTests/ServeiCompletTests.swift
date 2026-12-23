import Foundation
import XCTest
@testable import ServeiMotorCore

/// Un «iPhone» simulat: motor complet, L4 sintètica i rellotge virtual.
final class Simulacio: NoticeSink {
    struct Post { let at: Int; let notice: ActiveNotice; let silent: Bool }
    var active: [ActiveNotice] = []
    var posts: [Post] = [], polls: [Int] = [], stops: [Int] = [], drivingSounds = 0
    var world = SyntheticMiralin()
    var now: Int
    /// Segons que triga la resposta.
    var latency = 0
    private var pending: (ServeiEngine.Request, ServeiEngine.Reply, Int)?
    private(set) var engine: ServeiEngine!

    init(_ now: Int, margin: Int = 5, settings: AlertSettings? = nil) {
        self.now = now
        var s = settings ?? AlertSettings()
        s.enabled = true
        s.margin = margin
        engine = ServeiEngine(alerts: ServiceAlerts(settings: s, sink: self))
    }
    func post(_ n: ActiveNotice, silent: Bool) -> Bool {
        active.removeAll { $0.tag == n.tag }
        active.append(n)
        posts.append(.init(at: now, notice: n, silent: silent))
        if !silent, engine.snapshot(now)?.driving == true { drivingSounds += 1 }
        return true
    }
    func cancel(tag: String) { active.removeAll { $0.tag == tag } }
    var sounds: [Post] { posts.filter { !$0.silent } }

    private func reply(_ r: ServeiEngine.Request) -> ServeiEngine.Reply {
        do {
            let board = try world.board(stop: r.stop, now: now)
            let other = r.kind == .connection ? try world.board(stop: r.destination, now: now) : nil
            return .success(ServeiEngine.interpret(r, board: board, other: other, now: now))
        } catch { return .failure(error as? ServeiEngine.Failure ?? .offline) }
    }
    private func pump() {
        guard pending == nil, let r = engine.dequeuePoll(now) else { return }
        polls.append(now)
        stops.append(r.stop)
        pending = (r, reply(r), now + latency * 1000)
        deliver()
    }
    private func deliver() {
        guard let (r, answer, due) = pending, now >= due else { return }
        pending = nil
        engine.complete(r, answer, now)
    }
    func run(until end: Int, _ each: (Simulacio) -> Void = { _ in }) {
        while now < end {
            deliver()
            pump()
            engine.tick(now)
            pump()
            each(self)
            now += 1000
        }
    }
    /// iOS suspèn l'app: el rellotge avança i no s'executa res.
    func suspend(_ seconds: Int) { now += seconds * 1000 }
}

final class ServeiCompletTests: XCTestCase {
    private let schedule = "1126,1146,EST,417,417,,,;1146,1200,CON,417,413,413,2,RET;1200,1230,EST,413,413,,,"
    private func shift(_ start: Int, delay: Int = 0, margin: Int = 5) throws -> Simulacio {
        let s = Simulacio(start, margin: margin)
        s.world.place("413", stop: 417, via: 2, at: at(25, 19, 6) + delay * 60_000)
        s.world.place("412", stop: 417, via: 2, at: at(25, 18, 59))
        s.engine.startService(try makePlan("2026-11-25", schedule), preview: false, now: start)
        return s
    }

    func testAvisaUnaVegadaAlMargeTriatIConfirmaElRelleu() throws {
        for (delay, margin) in [(0, 5), (4, 5), (4, 3), (8, 10)] {
            let s = try shift(at(25, 18, 50), delay: delay, margin: margin)
            let passage = at(25, 19, 6) + delay * 60_000
            s.run(until: passage + 3 * 60_000)
            XCTAssertEqual(s.sounds.count, 1)
            let early = passage - (s.sounds.first?.at ?? 0) - margin * 60_000
            XCTAssertTrue((-60_000...60_000).contains(early), "marge \(margin): desviació \(early) ms")
            XCTAssertEqual(s.engine.snapshot(s.now)?.driving, true)
            XCTAssertTrue(s.active.isEmpty, "en conducció no ha de quedar cap avís")
            XCTAssertEqual(s.drivingSounds, 0)
        }
    }
    func testConsultaCadaDeuSegons() throws {
        let s = try shift(at(25, 18, 50))
        s.run(until: at(25, 18, 55))
        XCTAssertEqual(Set(zip(s.polls, s.polls.dropFirst()).map { $1 - $0 }), [10_000])
    }
    func testConduintNoSonaIEnArribarAcabaElTram() throws {
        let s = Simulacio(at(25, 18, 50))
        s.world.place("413", stop: 417, via: 2, at: at(25, 19, 6))
        s.engine.startService(try makePlan("2026-11-25", "1126,1146,EST,417,417,,,;1146,1154,CON,417,413,413,2,RET;1154,1230,EST,413,413,,,"),
                              preview: false, now: s.now)
        s.run(until: at(25, 19, 20))
        XCTAssertEqual(s.engine.snapshot(s.now)?.driving, false)
        XCTAssertEqual(s.engine.snapshot(s.now)?.photoRow, 2)
        XCTAssertEqual(s.drivingSounds, 0)
    }
    func testAcabatElServeiEsAtura() throws {
        let s = try shift(at(25, 18, 50))
        s.run(until: at(25, 20, 32))
        XCTAssertTrue(s.engine.isStopped)
        XCTAssertTrue(s.active.isEmpty)
        XCTAssertNil(s.engine.dequeuePoll(s.now + 60_000))
        XCTAssertNil(s.engine.watchdogAt(s.now))
    }
    func testMitjanitAmbEndarreriment() throws {
        // 23:50-00:20 a Selva de Mar; relleu previst a les 00:20, tren cinc minuts tard.
        let s = Simulacio(at(25, 23, 52))
        let passage = at(26, 0, 25)
        s.world.place("407", stop: 417, via: 2, at: passage)
        s.engine.startService(try makePlan("2026-11-25", "1430,1460,EST,417,417,,,;1460,1475,CON,417,413,407,2,RET"),
                              preview: false, now: s.now)
        s.run(until: passage + 120_000)
        XCTAssertEqual(s.sounds.count, 1)
        XCTAssertTrue(s.sounds[0].notice.title.contains("00:2"), s.sounds[0].notice.title)
        XCTAssertEqual(s.engine.snapshot(s.now)?.driving, true)
    }
    func testPerduaDeConnexioIRecuperacio() throws {
        let s = try shift(at(25, 18, 50))
        s.world.outages = [.init(from: at(25, 18, 52), to: at(25, 18, 56), fault: .offline)]
        s.run(until: at(25, 18, 55))
        XCTAssertTrue(s.engine.connection.contains("Sense connexió"))
        XCTAssertFalse(s.engine.isBlocked)
        XCTAssertEqual(s.engine.eye(s.now).countdown, "--", "una dada de fa més de 60 s no es presenta com a actual")
        s.run(until: at(25, 18, 57))
        XCTAssertEqual(s.engine.connection, "Lectura oficial rebuda")
        s.run(until: at(25, 19, 8))
        XCTAssertEqual(s.sounds.count, 1)
    }
    func testAccesRebutjatNoEsRepeteixFinsQueLusuariTorna() throws {
        let s = try shift(at(25, 18, 50))
        s.world.outages = [.init(from: at(25, 18, 51), to: at(25, 18, 54), fault: .denied)]
        s.run(until: at(25, 18, 56))
        XCTAssertTrue(s.engine.isBlocked)
        XCTAssertEqual(s.polls.filter { $0 >= at(25, 18, 51) }.count, 1)
        s.engine.retryAccess(s.now)
        s.run(until: s.now + 5_000)
        XCTAssertEqual(s.engine.connection, "Lectura oficial rebuda")
    }
    func testRespostaLentaDuneSeleccioAnteriorEsDescarta() throws {
        let s = try shift(at(25, 18, 50))
        s.run(until: at(25, 18, 51))
        s.latency = 6
        s.run(until: s.now + 12_000)
        s.engine.startManual(train: "412", stop: 420, via: 2, now: s.now)
        s.run(until: s.now + 5_000)
        XCTAssertEqual(s.engine.receivedAt, 0, "la resposta del tren 413 no pot aparèixer com a 412")
        s.run(until: s.now + 15_000)
        XCTAssertGreaterThan(s.engine.receivedAt, 0)
        XCTAssertEqual(s.stops.last, 420)
        XCTAssertEqual(s.engine.eye(s.now).train, "412")
    }
    func testSuspensioDiOSNoGeneraAvisosAntics() throws {
        let s = try shift(at(25, 18, 50))
        s.run(until: at(25, 18, 58))
        s.suspend(5 * 60)                         // el marge (19:01) passa amb l'app aturada
        s.run(until: at(25, 19, 9))
        XCTAssertEqual(s.sounds.count, 0, "Android tampoc no avisa fora de la finestra de 10 s")
        XCTAssertEqual(s.engine.snapshot(s.now)?.driving, true)
    }
    func testVigilantDeSeguimentAturat() throws {
        let s = try shift(at(25, 18, 50))
        s.run(until: at(25, 18, 52))
        XCTAssertEqual(s.engine.watchdogAt(s.now), s.now + 180_000)
        s.run(until: at(25, 19, 8))
        XCTAssertEqual(s.engine.watchdogAt(s.now), at(25, 20, 0) + 60_000, "conduint no ha de sonar abans del final previst")
    }
    func testReobrirNoRepeteixLavis() throws {
        let s = try shift(at(25, 18, 50))
        s.run(until: at(25, 19, 1) + 20_000)
        XCTAssertEqual(s.sounds.count, 1)
        let again = Simulacio(s.now, settings: s.engine.alerts.settings)
        again.world = s.world
        again.active = s.active
        again.engine.startService(try makePlan("2026-11-25", schedule), preview: false, now: s.now)
        again.run(until: at(25, 19, 5))
        XCTAssertEqual(again.sounds.count, 0)
    }
    func testCanviDeNumeracioMP() throws {
        let s = try shift(at(25, 18, 50))
        let i = s.world.trains.firstIndex { $0.id == "413" }!
        s.world.trains[i].renames = [(from: at(25, 18, 55), id: "M13")]
        s.run(until: at(25, 19, 9))
        XCTAssertEqual(s.sounds.count, 1)
        XCTAssertEqual(s.engine.snapshot(s.now)?.driving, true)
    }
    func testDemostracioCompletaACadaHoraDelDia() throws {
        for hour in 0..<24 {
            let start = at(25, hour, 37)
            let s = Simulacio(start)
            let demo = SyntheticMiralin.demo(now: start)
            s.world = demo.world
            s.engine.startService(try makePlan(demo.date, demo.schedule), preview: false, now: start)
            var drove = false
            s.run(until: start + 18 * 60_000) { drove = drove || $0.engine.snapshot($0.now)?.driving == true }
            // El tren s'endarrereix un minut just després de l'avís: com a Android, es rearma i torna a sonar.
            XCTAssertEqual(s.sounds.count, 2, "hora \(hour)")
            XCTAssertTrue(drove, "hora \(hour)")
            XCTAssertEqual(s.drivingSounds, 0)
        }
    }
}
