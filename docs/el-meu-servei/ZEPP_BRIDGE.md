# El meu servei — Zepp Bridge

2026-12-05 — Róber confirmó instalación en Amazfit Balance, PING `Zepp BLE: OK`, PROBE `Tren 417 / 10 min / Consulta #1`, segunda consulta con móvil bloqueado y funcionamiento sin Wi-Fi. Prueba de convivencia prolongada con HA-Companion y recuperación no realizada; Róber pidió pasar directamente a la integración. Miniapp sin servicio permanente del reloj. Android experimental independiente `cat.tmbagent.zeppbridge.test`; HTTP loopback 127.0.0.1:18765, no servidor externo. No modifica el motor ni HA-Companion.

## Compilación reproducida en Taronja
- Zeus local: `C:\Users\Roberto\Documents\zeus-local\node_modules\.bin\zeus.cmd` (Zeus 1.9.2, Node 20.12.2, npm 10.5.0, zpm 3.4.2).
- Desde raíz del proyecto, renombrar `assets/common.r` a `assets/balance.r`, ejecutar `npm ci`, luego `& "C:\Users\Roberto\Documents\zeus-local\node_modules\.bin\zeus.cmd" preview -t "Amazfit Balance"`. La dependencia zml 0.0.9 es imprescindible; sin ella la app muestra pantalla negra.
- Fuente original experimental: `Zepp-Bridge-Test-0.1.0.zip` guardado el 04-12-2026; APK de prueba independiente. No confundir con la candidata Android de producción.

## Integración en desarrollo
Rama `zepp-bridge-integration` desde main c21315343cad09331def1e8719495bc7451c4501. Conservar correcciones de avisos en curso y última versión validada 0.14.28. Reutilizar snapshot de estado ya calculado por `CorporateEyeService` sin duplicar lógica. Exponer sólo datos necesarios, loopback y sin credenciales. El reloj consulta al abrir y mientras está visible; sin servicio permanente. La integración real todavía no está compilada ni validada. Mantener la APK experimental separada para no colisionar; usar puerto distinto. No activar publicación de APK antes de integrar y pasar regresiones.
