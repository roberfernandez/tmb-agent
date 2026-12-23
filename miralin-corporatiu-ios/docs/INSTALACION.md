# Compilación e instalación

Estado: el proyecto **todavía no se ha compilado con Xcode**. Hasta que el paso 1 termine en verde, no hay IPA que instalar.

## 1. Compilar

**Sin Mac (GitHub Actions).** Sube la rama `proposta/motor-ios`. El flujo «Motor iOS (proposta, no validat)» ejecuta las pruebas y deja el artefacto `ElMeuServei-sense-signar`. No publica nada, no firma nada y no usa secretos. En repositorios públicos los ejecutores macOS estándar [no tienen coste](https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job).

**Con Mac.** Xcode 16 o posterior:

```sh
brew install xcodegen
cd miralin-corporatiu-ios && ./prova.sh && xcodegen generate && open ElMeuServei.xcodeproj
```

Selecciona tu «Personal Team» en los dos objetivos, conecta el iPhone y pulsa Ejecutar. Si el identificador está ocupado, cambia `cat.tmbagent.elmeuservei` en `project.yml` (también en el widget).

## 2. Instalar con un Apple ID gratuito

El perfil [caduca a los 7 días, con un máximo de 3 apps y 10 App ID](https://developer.apple.com/support/compare-memberships/). Esta app gasta 2 App ID. No necesita Push, App Groups ni permisos especiales.

| Vía | Ordenador | Renovación | Observaciones |
|---|---|---|---|
| Xcode | Mac | Reinstalar cada 7 días | La más directa y la única de Apple |
| [Sideloadly](https://sideloadly.org/help/app-limits/) | Windows o Mac | Cada 7 días, con el ordenador | Buena para la primera prueba desde Windows |
| [AltLoad](https://github.com/mirazbakis/AltLoad) | Ninguno en iOS 27; una vez en 17.4–26 | En el propio iPhone | De terceros. Pide Modo Desarrollador, WireGuard, un perfil DNS y la contraseña del Apple ID |
| [SideStore](https://github.com/orgs/SideStore/discussions/1482) | Una vez | En el propio iPhone | De terceros. Comprueba antes su estado con tu versión de iOS |

Para la primera prueba recomiendo Sideloadly o Xcode. Con herramientas de terceros usa un Apple ID secundario, no el personal. No las uses en un iPhone gestionado por TMB sin autorización.

Tras instalar: Ajustes › General › VPN y gestión de dispositivos › confiar en el perfil. Ajustes › Privacidad y seguridad › Modo Desarrollador.

## 3. Prueba 1: demostración, sin credenciales (15 min)

1. Abre la app, activa «Avisa'm» y acepta las notificaciones. Deja el margen en 5 minutos.
2. Pulsa «Demostració amb dades sintètiques» y acepta la ubicación «Mientras se usa la app».
3. Bloquea el iPhone inmediatamente y no lo toques.
4. Debe ocurrir, aproximadamente: aviso hacia los 2 minutos; segundo aviso cuando el tren se retrasa un minuto; relevo hacia los 8; ningún sonido mientras conduce; final hacia los 14 o 15.
5. Desbloquea y abre «Registre de la prova» y comparte el resultado.

El porcentaje bloqueado exige que el iPhone tenga código de acceso.

**Lectura del registro.** «actiu», en la línea «Pantalla bloquejada», cercano al 100 % y pausa máxima inferior a 20 s: el segundo plano funciona en ese iPhone durante 15 minutos; falta la prueba de duración. Pausas de minutos o aviso «Seguiment aturat»: iOS ha suspendido la app.

## 4. Prueba 2: duración

Necesita credenciales: hazla después del primer punto de la prueba 3, porque la demostración solo dura unos 15 minutos. Usa un servicio real pegado en «Servei», al menos 2 horas con el iPhone bloqueado: quieto en una mesa, en el bolsillo andando y en marcha, incluido el túnel. Anota batería al inicio y al final, modelo y versión de iOS. Desactiva el modo de bajo consumo en la primera pasada y repite con él activado.

## 5. Prueba 3: Miralín corporativo

Solo el propietario, con sus credenciales y si las normas de TMB permiten el acceso desde esta app. Se introducen en el iPhone y se guardan en su llavero. No las pongas en un enlace, captura, incidencia ni registro.

1. Una sola consulta en seguimiento manual y comparar con la web corporativa.
2. Comparar en paralelo con el motor Android durante un servicio completo.
3. Cambiar la contraseña por una errónea **una sola vez**: debe mostrar «Desconn.» y no reintentar.

## Desinstalar

Borra las credenciales en la app antes de eliminarla: iOS puede conservar el llavero tras desinstalar.
