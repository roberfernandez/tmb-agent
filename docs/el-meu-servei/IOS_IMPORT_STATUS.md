# Importación de la propuesta iOS — 2026-12-23

Estado: **pendiente de incorporar el código; no validado ni compilado con Xcode**.

- Rama aislada: `proposta/motor-ios`, creada desde `36e197f6740bdecdf14601b360d7944423603a80` de main.
- Fuente: paquete original `motor-ios-el-meu-servei.zip` entregado por Perplexity (58 archivos, 38 Swift).
- SHA-256 del ZIP: `2e006d427877bb3fbe229b52957340d5f611103e20b5c969a93ae55652f52dba`.
- SHA-256 del parche: `65c8e1d01e36e44f289ac88acc44cdbef23136f5f4a2363b3c98b0b88c87f9af`.
- Commit original indicado por el parche: `f2d6b1ee5177cf49ffd94da56982a3730005f4d8`, no disponible como objeto remoto.
- Referencia funcional Android: 0.14.37.
- Los tres blobs de documentación de origen coinciden con los de la rama remota. El parche se ha revertido y reaplicado en un entorno aislado: los 57 archivos resultantes coinciden byte a byte con el ZIP.
- Revisión preliminar del paquete: no se detectaron patrones comunes de claves privadas, tokens GitHub/JWT o contraseñas literales; esto no equivale a auditoría de seguridad completa. El repositorio es público.
- El workflow propuesto se ejecuta en la rama iOS y prepara una IPA sin firmar, con permisos de lectura. Los workflows de producción y firma Android se activan en main, no en esta rama.
- Se intentó ejecutar `./prova.sh` con Swift 6.2.1 en Linux; la resolución de SwiftSoup no pudo completarse. No se han reproducido las pruebas todavía.
- Bloqueo: la sesión permite escribir texto en GitHub, pero no transferir directamente el ZIP/parche desde el entorno de archivos ni ejecutar un push Git autenticado. No se ha importado parcialmente el árbol ni habilitado CI.

## Siguiente paso
Desde un entorno con Git autenticado y el ZIP original, verificar su SHA-256, obtener la rama remota en un clon limpio, comprobar y aplicar `motor-ios.patch` con `git apply --check` y `git am`, verificar el diff, revisar los datos del paquete por tratarse de un repositorio público y hacer push exclusivamente a `proposta/motor-ios`. Comprobar el workflow iOS y la IPA sin firmar, y realizar las pruebas en iPhone real. No fusionar a main ni publicar una release ni modificar Android. Los cuatro hallazgos menores de Android se posponen por decisión del usuario.

## Comprobación adicional de la dependencia

- La consulta Git remota desde el entorno Linux falla con `Could not resolve host: github.com`, antes de compilar.
- La API de GitHub confirma que SwiftSoup 2.15.1 apunta exactamente al commit `55eb40465437a832f1d1c8b633fae1ee4adac5f4` fijado en `Package.resolved`. No se ha cambiado la versión ni se han simulado resultados de pruebas.
- El flujo de importación debe completarse en un entorno con acceso al ZIP y Git autenticado. No ejecutar el workflow de Android, ni publicar en main.
