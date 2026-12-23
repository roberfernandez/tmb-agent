# El meu servei · motor para iPhone (propuesta, no validada)

Port nativo a Swift del motor de `miralin-corporatiu-android/`. No sustituye al motor Android ni al piloto PWA y no usa nada de `ios/`.

| Carpeta | Contenido |
|---|---|
| `Sources/ServeiMotorCore` | Reglas, motor, cliente HTTPS y L4 sintética. Compila en Linux, macOS e iOS |
| `App`, `Shared`, `Widget` | App SwiftUI, pantalla de bloqueo, Dynamic Island y Apple Watch |
| `Tests` | 8 clases Java portadas, servicios completos con reloj virtual y pruebas HTTP |
| `paritat-java` | Compara el código Java original con el port |
| `simulador` | Miralín HTTP simulado |
| `docs` | [Informe](docs/INFORME.md) · [Instalación](docs/INSTALACION.md) · [Resultados](docs/resultats/RESULTADOS.md) |

```sh
./prova.sh                        # pruebas del núcleo (Swift 6 y Node)
./paritat-java/compara.sh         # reglas: Java original contra Swift (JDK 21)
./paritat-java/compara-motor.sh   # servicio Android completo contra Swift
xcodegen generate                 # proyecto de Xcode (solo macOS)
```

Si cambia una regla en Android, se porta aquí y se repiten las dos comparaciones: cualquier diferencia las hace fallar.
