import Foundation
import Security

/// Credencials corporatives: només al clauer d'aquest iPhone, sense iCloud ni
/// còpies. Llegible amb la pantalla bloquejada després del primer desbloqueig.
enum Clauer {
    struct Credencial: Equatable, Sendable { var user, password: String }
    private static let base: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "cat.tmbagent.elmeuservei.miralin"
    ]

    static func load() -> Credencial? {
        var q = base
        q[kSecReturnAttributes as String] = true
        q[kSecReturnData as String] = true
        var out: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let d = out as? [String: Any],
              let user = d[kSecAttrAccount as String] as? String, let data = d[kSecValueData as String] as? Data,
              let password = String(data: data, encoding: .utf8) else { return nil }
        return .init(user: user, password: password)
    }
    @discardableResult
    static func save(_ c: Credencial) -> Bool {
        delete()
        var q = base
        q[kSecAttrAccount as String] = c.user
        q[kSecValueData as String] = Data(c.password.utf8)
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }
    static func delete() { SecItemDelete(base as CFDictionary) }
}
