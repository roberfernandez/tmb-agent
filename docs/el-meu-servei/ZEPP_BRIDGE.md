# El meu servei — Zepp Bridge

## Balance 0.6.0 — etiqueta

ZIP preparado a partir de 0.5.0 y fuentes GitHub: El meu tren, app versionCode 6. Regresión Node superada; pendiente Zeus en Taronja. SHA-256 a85a771169057d2f32956c7b5f22f0e2bffa9a3ff063df50e482e4a2e19c2e90. Protocolo 1 sin cambios.

## Balance 0.5.0 — frontal 9000 con volumen

Diseño aprobado por Róber como propuesta visual: carrocería roja con reflejos, parabrisas integrado, doble grupo óptico, franja metálica y TMB. Tres separadores nativos de 3 px gris #999DA3 (no sujetos a cuantización PNG). Se conserva la lógica, protocolo y actualización de 5 s de 0.4.0; no cambia el motor 0.14.31. Previsualización raster comprobada y regresión Node superada; instalación Zeus real pendiente. Fuente editable `zepp-el-meu-servei/front9000.svg`.

## Balance 0.4.0 — frontal circular 9000

La fotografía de 0.3.0 confirma recepción de los campos ricos, con iconos Unicode no soportados y desfase entre muestras. Diseño candidato: borde rojo, faros, franja clara, número mayor, iconos PNG de refresco y galones (simple/doble), temporización relativa a recepción y consulta cada 5 s sólo mientras está abierta. Motor 0.14.31 sin cambios y protocolo conservado. Prueba Node superada; pendiente compilación Zeus local e instalación real.

## 0.14.31 / Balance 0.3.0 — diseño Ull candidato

El reloj reproduce los campos del TrainEyeView: estación, vía, modo, tren, código de estación, edad, intervalo, galones, cuenta atrás, vueltas proyectadas y franja horaria. En espera de tren asignado muestra «Nostre tren». Consulta BLE cada 10 s; segundos calculados localmente; no servicio de fondo permanente. Protocolo 1 compatible con el reloj 0.2.0. Pruebas Node y Java superadas; firma original y publicación verificadas en Actions 47512411617. SHA-256 APK 16948fca979975165fc691ba0f6086e7f8db9b63a1233793208bf2d5a499e832. ZIP Balance 0.3.0: fb3eef961494b524f403cd9288de92e39c1ef5b88ad768f798eaccd80ab7158f. Pendiente prueba real del diseño; instalar primero APK y luego QR. No cambia la lógica de seguimiento ni la versión validada.

2026-12-05 — Róber confirmó instalación en Amazfit Balance, PING `Zepp BLE: OK`, PROBE `Tren 417 / 10 min / Consulta #1`, segunda consulta con móvil bloqueado y funcionamiento sin Wi-Fi. Prueba de convivencia prolongada con HA-Companion y recuperación no realizada; Róber pidió pasar directamente a la integración. Miniapp sin servicio permanente del reloj. Android experimental independiente `cat.tmbagent.zeppbridge.test`; HTTP loopback 127.0.0.1:18765, no servidor externo. No modifica el motor ni HA-Companion.

## Compilación reproducida en Taronja
- Zeus local: `C:\Users\Roberto\Documents\zeus-local\node_modules\.bin\zeus.cmd` (Zeus 1.9.2, Node 20.12.2, npm 10.5.0, zpm 3.4.2).
- Desde raíz del proyecto, renombrar `assets/common.r` a `assets/balance.r`, ejecutar `npm ci`, luego `& "C:\Users\Roberto\Documents\zeus-local\node_modules\.bin\zeus.cmd" preview -t "Amazfit Balance"`. La dependencia zml 0.0.9 es imprescindible; sin ella la app muestra pantalla negra.
- Fuente original experimental: `Zepp-Bridge-Test-0.1.0.zip` guardado el 04-12-2026; APK de prueba independiente. No confundir con la candidata Android de producción.

## Integración en desarrollo
Rama `zepp-bridge-integration` desde main c21315343cad09331def1e8719495bc7451c4501. Conservar correcciones de avisos en curso y última versión validada 0.14.28. Reutilizar snapshot de estado ya calculado por `CorporateEyeService` sin duplicar lógica. Exponer sólo datos necesarios, loopback y sin credenciales. El reloj consulta al abrir y mientras está visible; sin servicio permanente. La integración real todavía no está compilada ni validada. Mantener la APK experimental separada para no colisionar; usar puerto distinto. No activar publicación de APK antes de integrar y pasar regresiones.

## Entrega candidata
Motor 0.14.30, versionCode 47, firma original verificada en Actions 47509883555. APK SHA-256 `8433cdd66a445b1605994bbbde00799e58e47981fc981f0f9eb07b4ae0fa8477`. Descarga: https://github.com/roberfernandez/tmb-agent/releases/download/el-meu-servei-motor-v0.14.30/El-meu-servei-motor-0.14.30.apk . Miniapp 0.2.0 empaquetada desde commit dde2d7972e94f30c143d28895a5a25d8368e0072; ZIP SHA-256 `684e1542fdf6f99cc0c65cc4c494f7e655a77961a75370b72a16557287eb5527`. Se entrega para QR en Taronja; no compilada aún en reloj. La APK y reloj todavía no están probados juntos con datos reales. La 0.14.28 permanece como validada. No cambiar flujo web ni HA-Companion.

## Confirmación real — 05-12-2026
Róber instaló motor 0.14.30 y miniapp 0.2.0 por QR. Confirmó «Funciona!!» con fotografía que muestra tren 403, Llacuna, vía 2, La Pau ≈12:02 y 9 min, coherente con los 8'43" del motor flotante. Se valida la comunicación real, no la regresión completa del motor en servicio. No se publica la fotografía ni datos personales.
