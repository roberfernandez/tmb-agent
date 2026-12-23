import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

/// Només llegeix l'HTML publicat per TMB, per HTTPS. Port de
/// `CorporateMiralinClient.java`: mai no envia la credencial a un altre origen.
public final class CorporateMiralinClient: Sendable {
    public enum ClientError: Error, Equatable, Sendable, CustomStringConvertible {
        case invalidInput(String), accessDenied(Int), authenticationRedirect(String), response(String)
        public var description: String {
            switch self {
            case .invalidInput(let m), .authenticationRedirect(let m), .response(let m): m
            case .accessDenied(let s): "Accés rebutjat (HTTP \(s)). Revisa les credencials o els permisos."
            }
        }
        /// Els errors d'accés aturen el sondeig; la resta es reintenten.
        public var blocks: Bool {
            switch self { case .accessDenied, .authenticationRedirect, .invalidInput: true; case .response: false }
        }
    }

    public static let host = "aplicacions.tmb.cat"
    static let maxBytes = 1024 * 1024, maxRedirects = 5
    private let base: URL
    private let allowed: @Sendable (URL) -> Bool

    public init() {
        base = URL(string: "https://" + Self.host)!
        allowed = Self.allowedUrl
    }

    /// Només per a proves contra un simulador local.
    init(testBase: URL) {
        base = testBase
        allowed = { $0.scheme == testBase.scheme && $0.host == testBase.host && $0.port == testBase.port && $0.user == nil }
    }

    static func allowedUrl(_ u: URL) -> Bool {
        u.scheme?.lowercased() == "https" && u.host?.lowercased() == host && (u.port == nil || u.port == 443)
            && u.user == nil && u.password == nil
    }

    public func fetch(username: String, password: String, stop: Int) async throws -> CorporateBoardParser.Board {
        guard !JavaCompat.trim(username).isEmpty, !username.contains(":"), !password.isEmpty else {
            throw ClientError.invalidInput("Introdueix un usuari i una contrasenya corporatius vàlids.")
        }
        guard (CorporateServicePlan.firstStop...CorporateServicePlan.lastStop).contains(stop) else {
            throw ClientError.invalidInput("Estació de la L4 incorrecta.")
        }
        var url = base.appendingPathComponent("miralin/routes/4/stops/\(stop)")
        let basic = "Basic " + Data((username + ":" + password).utf8).base64EncodedString()
        for hop in 0...Self.maxRedirects {
            var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 12)
            request.setValue("text/html", forHTTPHeaderField: "Accept")
            request.setValue(basic, forHTTPHeaderField: "Authorization")
            let (data, response) = try await Transfer.run(request, limit: Self.maxBytes)
            let status = response.statusCode
            if status == 401 || status == 403 { throw ClientError.accessDenied(status) }
            if (300..<400).contains(status) {
                guard let location = response.value(forHTTPHeaderField: "Location"), !JavaCompat.trim(location).isEmpty,
                      let next = URL(string: location, relativeTo: url)?.absoluteURL else {
                    throw ClientError.authenticationRedirect("HTTP \(status): el servidor redirigeix sense indicar la destinació.")
                }
                guard allowed(next) else {
                    // Només el domini: Location pot contenir tiquets d'accés.
                    throw ClientError.authenticationRedirect("HTTP \(status): TMB redirigeix cap a \(next.host ?? "?"). "
                        + "No s'hi envien les credencials. Pot requerir un altre sistema d'accés.")
                }
                if hop == Self.maxRedirects { break }
                url = next
                continue
            }
            guard status == 200 else { throw ClientError.response("Resposta del servidor: HTTP \(status)") }
            let type = response.value(forHTTPHeaderField: "Content-Type")
            if let type, !type.lowercased().contains("html") {
                throw ClientError.response("La resposta no és HTML del Miralín corporatiu.")
            }
            do { return try CorporateBoardParser.parse(Self.decode(data, type)) }
            catch is CorporateBoardParser.ParseError {
                throw ClientError.authenticationRedirect("TMB ha retornat una pàgina HTML sense les taules del Miralín. "
                    + "Podria ser una pantalla d'identificació o un canvi del format.")
            }
        }
        throw ClientError.authenticationRedirect("Massa redireccions dins de TMB.")
    }

    static func decode(_ data: Data, _ type: String?) -> String {
        let name = JavaCompat.groups("(?i)charset\\s*=\\s*['\"]?([a-z0-9_-]+)", type ?? "")?[1].lowercased()
        let encoding: String.Encoding = switch name {
        case "iso-8859-1", "latin1": .isoLatin1
        case "windows-1252", "cp1252": .windowsCP1252
        default: .utf8
        }
        return String(data: data, encoding: encoding) ?? String(decoding: data, as: UTF8.self)
    }
}

/// Una petició sense galetes, memòria cau ni redireccions automàtiques.
private final class Transfer: NSObject, URLSessionDataDelegate, @unchecked Sendable {
    private let limit: Int
    private var data = Data(), tooBig = false
    private var rejectedStatus: Int?
    private var continuation: CheckedContinuation<(Data, HTTPURLResponse), Error>?

    private init(limit: Int) { self.limit = limit }

    static func run(_ request: URLRequest, limit: Int) async throws -> (Data, HTTPURLResponse) {
        let config = URLSessionConfiguration.ephemeral
        config.httpCookieStorage = nil
        config.urlCache = nil
        config.urlCredentialStorage = nil
        config.timeoutIntervalForRequest = 12
        config.timeoutIntervalForResource = 25
        let delegate = Transfer(limit: limit)
        // Cua en sèrie: l'estat del delegat no es toca mai des de dos fils.
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = 1
        let session = URLSession(configuration: config, delegate: delegate, delegateQueue: queue)
        defer { session.finishTasksAndInvalidate() }
        let task = session.dataTask(with: request)
        return try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation {
                delegate.continuation = $0
                task.resume()
            }
        } onCancel: { task.cancel() }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping @Sendable (URLRequest?) -> Void) { completionHandler(nil) }

    func urlSession(_ session: URLSession, task: URLSessionTask, didReceive challenge: URLAuthenticationChallenge,
                    completionHandler: @escaping @Sendable (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        // El certificat el valida el sistema. Una credencial rebutjada no es repeteix.
        #if canImport(FoundationNetworking)
        completionHandler(.performDefaultHandling, nil)   // a Linux, rebutjar cancel·la la petició
        #else
        // Ja hem enviat Authorization. No permetem que URLSession ho torni a provar.
        if challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodHTTPBasic {
            rejectedStatus = (challenge.failureResponse as? HTTPURLResponse)?.statusCode ?? 401
            completionHandler(.cancelAuthenticationChallenge, nil)
            return
        }
        completionHandler(challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust
            ? .performDefaultHandling : .rejectProtectionSpace, nil)
        #endif
    }

    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive chunk: Data) {
        if data.count + chunk.count > limit {
            tooBig = true
            dataTask.cancel()
        } else { data.append(chunk) }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        let c = continuation
        continuation = nil
        if let status = rejectedStatus {
            c?.resume(throwing: CorporateMiralinClient.ClientError.accessDenied(status))
        }
        else if tooBig { c?.resume(throwing: CorporateMiralinClient.ClientError.response("Resposta HTML massa gran.")) }
        else if let error { c?.resume(throwing: error) }
        else if let r = task.response as? HTTPURLResponse { c?.resume(returning: (data, r)) }
        else { c?.resume(throwing: CorporateMiralinClient.ClientError.response("Resposta desconeguda.")) }
    }
}
