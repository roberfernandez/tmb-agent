## 2026-12-29 · Android 0.14.45 (62) y Ull Safari 0.4.1 · candidatas

A09 aplica la antelación configurada al último enlace válido del Ull. La caducidad Android usa el mismo paso. Se mantienen los criterios de selección y rearme. Run 52618274455 compilado, firmado y publicado con certificado habitual. Pruebas aisladas Safari y de enlace y actualización Android superadas. Pendiente validación real de Róber en ambos dispositivos.

## 2026-12-29 · A09 en desarrollo · fix/avis-ultim-enllac-20261229

El primer enlace futuro disparaba y rearmaba avisos sucesivos. Android (aviso y caducidad) y Safari (aviso) usan lastConnection. Se conserva la selección del Ull y el rearme P01. Prueba aislada JS con margen de 5 min, evaluada cada minuto entre 22:18 y 22:54. Salidas 22:23/31/37/45/50 generan solo 22:45 para 408. Sin el último, 22:40 para 406. Sin opciones, silencio. Última salida a 22:52, aviso 22:47. Estado inicial superado por la entrega 0.14.45.

## 2026-12-29 · Norma permanente de paridad Android / iOS

Acuerdo de Róber: cada modificación funcional del motor de El meu servei, incluso pequeña, se aplicará a Android y al piloto Ull Safari para iPhone sin necesidad de una segunda petición. Antes de cerrar cada cambio, revisar ambos motores, trasladar las reglas comunes, ejecutar pruebas de regresión equivalentes y documentar las versiones candidatas y cualquier diferencia inevitable de plataforma. No considerar validada una versión sin confirmación expresa de Róber. Si una limitación de iOS impide reproducir una función, dejarla explícitamente identificada y pendiente; no afirmar paridad sin comprobarla. Mantener el código y los instaladores versionados, sin alterar una versión validada ni exponer datos o credenciales.

Distribución obligatoria: cada nueva versión candidata de Android o Ull Safari para iPhone, una vez superadas sus pruebas y publicada, debe quedar fijada como la última versión descargable/instalable de su plataforma en la miniapp El meu servei. Actualizar conjuntamente metadatos de versión, enlaces y detección de actualización; comprobar que los enlaces apuntan a los artefactos correctos y que el acceso restringido del piloto iOS se mantiene hasta autorización de Róber. Conservar versiones anteriores y distinguir candidata de validada. No cerrar una modificación sin verificar la distribución de ambas plataformas o documentar expresamente un bloqueo.

## 2026-12-29 · Ull Safari 0.4.0 — paridad candidata con Android 0.14.44

Sincronizado el motor de iPhone con las reglas funcionales de Android hasta 0.14.44. Nueva versión candidata 0.4.0 en `public/proves/servei/iphone/el-meu-servei.user.js`, con metadatos de actualización propios. Fuente inmutable fijada en el commit `d28c38cca2f72d3167b0fb17e49f2e817a71dcb4`.

Cambios trasladados:
- A09: incluir el mismo tren como opción de enlace; no exigir cinco minutos cuando se permanece en ese tren.
- A09: exigir al menos cinco minutos para cambiar de tren, con límite inclusivo de cinco minutos y margen positivo.
- Ocultar el texto de margen para el mismo tren; mostrar el margen de cada alternativa cuando cambia el tren, también en el aviso agrupado.
- EST / traslado por vía contraria: si aún no hay opción viva de Miralín, mostrar la hora impresa del traslado, la cuenta atrás y «Hor. HH:mm»; ampliar el detalle con destino y relevo previsto.
- Parada explícita: el botón «Atura el seguiment» desactiva avisos y limpia su historial. La finalización natural del servicio no desactiva por sí sola la preferencia.

Distribución: la miniapp `public/proves/servei/index.html` ofrece Ull 0.4.0; `ull.html` enlaza la fuente exacta fijada; `ull-link.js` comunica `motor=0.4.0`; publicados los endpoints de Userscripts `el-meu-servei.user.js` y `el-meu-servei.meta.js`. Se mantiene el control de acceso privado del instalador. Android permanece en 0.14.44; no se ha cambiado su APK.

Validación técnica: sintaxis del userscript comprobada y 10/10 escenarios ejecutados directamente sobre el motor JavaScript (A09 4/5 minutos, mismo tren, igualdad salida/paso, fallback EST, cuenta atrás y cierre explícito). Añadidos `tests/ios-motor-parity.test.cjs` y `.github/workflows/iphone-motor-regression.yml`; GitHub Actions `52488905079` completado correctamente: sintaxis y distribución verificadas, 6/6 pruebas de regresión superadas.

Integración en `main` completada mediante [PR #41](https://github.com/roberfernandez/tmb-agent/pull/41), merge commit `2bd2f10eebe748d79149e78edb2e3def2bca6aa3`. El código fuente, el instalador y la miniapp ya están en la rama principal. La URL pública de GitHub Pages no ha podido verificarse desde esta sesión; la fuente del repositorio y sus destinos sí están comprobados.

Estado: CANDIDATA, no validada por Róber. Pendiente instalarla y probarla en un iPhone real, incluida la lectura autenticada de Miralín, 15 minutos con otra app delante, PiP, pantalla bloqueada, sonido, reconexión y batería. Safari no garantiza sondeos en segundo plano ni ofrece una notificación persistente equivalente a Android; el piloto utiliza Userscripts + PiP y avisos locales.

## 2026-12-28 · 0.14.44 (61) · A09

Omitir margen en el mismo tren de relevo tanto en seguimiento compacto como en opciones desplegadas y aviso agrupado. Conservar mínimo de cinco minutos entre trenes distintos. Prueba de idéntico intervalo de cinco minutos con y sin cambio de tren. Pendiente validar en móvil.

## 2026-12-28 · 0.14.43 (60) · A09

«Marge de X min» indica una previsión por opción. Sin confirmación ni inferencia de embarque. Mínimo de cinco minutos al cambiar de tren, margen positivo para el mismo tren con pasos publicados en orden. Pendiente validar en servicio.

## 2026-12-28 · 0.14.42 (59) · Margen visible A09

Incluye filtro de 0.14.41. Notificación compacta con tren, hora y «Arribes amb X min de marge». Cada opción desplegada incluye salida, paso y margen. El mismo tren usa texto numérico idéntico. Pendiente comprobar legibilidad y datos reales.

## 2026-12-28 · 0.14.41 (58) · Margen A09

Cambiar de tren requiere cinco minutos o más entre los pasos previstos en destino. Si se sigue a bordo del mismo tren basta margen positivo. Exigir salida futura y ambos pasos en orden. Antelación de aviso independiente. Pruebas sintéticas 408 y 409, ambas direcciones y terminales. Pendiente validación real.

## 2026-12-28 · 0.14.40 (57) · Cuenta atrás EST

Incluye el texto de 0.14.39 (Actions 52376035076). Mientras se espera en EST sin enlace A09 vigente, mostrar el tiempo restante hasta el inicio futuro del traslado y Hor. HH:mm. Con enlace, usar la salida real. El horario solo sirve para la pantalla. Probar transición en móvil. 

## 2026-12-28 · 0.14.39 (56) · Información de enlace

La notificación permanente A09 utiliza la hora impresa y el destino del traslado con «segons servei» y añade el relevo al desplegar. Las opciones vigentes de Miralín mantienen prioridad. Sin cambios en los avisos. Regresión ConnectionOptionsTest para EST antes del traslado. Pendiente validar en móvil.

## 2026-12-27 · Motor 0.14.38 (55) · Cierre con X

La X flotante detiene el seguimiento manual o automático, desactiva avisos y limpia su historial de emisión. Conserva margen y servicio. Android bloquea la reactivación por parámetros antiguos de watch hasta activar avisos expresamente. La web sincroniza alertsClosed por /status y por retorno con nonce. Un fallo de conexión o una parada ordinaria no equivalen a pulsar X. Pruebas en tests/service-native-status.test.js. Pendiente comprobar en móvil ambos modos, reapertura y reactivación.

## 2026-12-27 · Descarga condicional Android

La web oculta la descarga al reconocer el motor y compara versiones numéricas al abrir y volver del segundo plano. Guarda la última versión confirmada. Hasta 0.14.37 /status omite la versión, por lo que la web toma 0.14.37 como referencia provisional para instalaciones reconocidas sin versión. Un navegador nuevo requiere abrir el motor para reconocerlo. El fallback installNative limpia la versión. La próxima compilación Android incluirá BuildConfig.VERSION_NAME en /status incluso sin seguimiento mientras el proceso esté disponible. La APK distribuida sigue siendo 0.14.37. Prueba pendiente en dispositivo con actualización real.

## 2026-12-26 · Amazfit Balance y descarga Android

Róber confirmó el funcionamiento de El meu servei 0.6.3 y Miralín L4 1.0.11 con el motor 0.14.37 (54). El toque pasa display.stationCode a Miralín. La apertura manual y los datos caducados mantienen el selector. La web ofrece el APK firmado de la release 0.14.37 también con instalación previa. Se conserva la clave histórica de instalación para mantener el seguimiento. Esta prueba del reloj no valida todas las reglas de servicio de Android.

Fuentes en zepp-miralin-l4 y zepp-el-meu-servei. Ejecutar Instalar-en-Balance.cmd en ese orden desde Windows con Zeus en Documents/zeus-local. Probar con node --test tests/zepp*.cjs desde la raíz.

## Ull Safari 0.3.0 · piloto individual · 2026-12-24

Instalador en `proves/servei/iphone/ull.html` desde Safari con sesión del titular. Visibilidad limitada por capacidades y cuenta verificada. Los scripts de f5ae851f ya son públicos en GitHub. Este filtro controla la interfaz, no protege el código fuente ni revoca instalaciones. Demo separada en example.com, sin ZIP. No se ha habilitado a compañeros.
Actions 51591451132: motor-30 correcto en iPad simulado, cinco trabajos cancelados sin causa confirmada. Pendiente comprobar instalación, bloqueo y recuperación en iPhone real. No validado. Android intacto.

## 0.14.37 (54) · A09 · 2026-12-14

Desde 0.14.36. Usar la salida visible única de La Pau o Trinitat Nova aunque cambie la cabecera. Descartar horas ambiguas. Mantener el sentido en estaciones intermedias y el relevo por vía opuesta. Selección manual TRA conserva enlaces. Todas las opciones futuras con margen positivo en aviso agrupado y seguimiento desplegado, con salida, paso y margen. El motor conserva la última opción. El margen de aviso es independiente del tiempo de transbordo.
Pruebas ConnectionOptionsTest con datos sintéticos, ambas terminales, más de tres alternativas, selección manual y exclusión de coincidencias sin margen. Pendiente comprobar CI y validar en servicio. Si faltan previsiones, contrastar las dos tablas simultáneas y su visibilidad.

# Trabajo en curso

## 0.14.35 — integración del reglamento de avisos

Cambios de rama retomados: ventana estricta, filtro durante CON, relevancia por fila, terminales, aliases M/P, actualización y rearme según previsión válida, supresión de aviso secundario en traslado propio, proyección sin límite fijo, registro local y control de permisos. Balance 0.6.0 cambia etiqueta a El meu tren sin cambio de protocolo. CI Android superada, firma original y publicación verificadas (Actions 47606708167, SHA-256 d325729f661f95689d409c52c6f9a75fefdb4ff11704c87dc4fd9386ddf87719). La primera ejecución detectó expectativa antigua de aviso a cuatro minutos y fue corregida para verificar el margen estricto. Pendiente validación real; la identidad de vuelta ante retrasos extremos sigue siendo una estimación (P02).

## 0.14.35 — implementación integral de ALERT_RULES.md

Petición adicional confirmada: sustituir «Nostre tren» por «El meu tren» en Ull Android y miniapp Balance. Cambios de texto y expectativa de prueba guardados en rama motor-rules-01435 (a6b8322d059cea913cfcfd60f37334d176eab94b, 9447ffdab721254cb192129b9b4c5e2872d37fb4, 43ac918426fb2cbca9c55cf4b7fa4d081f4696d5). El reloj requiere actualizar su miniapp para cambiar la etiqueta local; no cambia protocolo. Pendiente prueba y empaquetado.

Autorizada por Róber el 06-12-2026 como una única actualización sobre 0.14.34. Rama `motor-rules-01435`, iniciada desde main. Primer avance de código: ventana estricta de 10 s para avisos de tren, traslado y enlace; bloqueo global durante conducción; clasificación de terminales de vía única; filtro de relevancia y primer registro de emisión. Commits 6605688ce56bcb7fdbc0ee41eff637cd13ace4f7, 61f50a3e6ea0f96c0f1c9ac159fb75b9733bb645 y 7952097621d15681a93ec52dcc8d299a89f5a36f. Avance adicional en rama: separación entre previsión válida y ventana de emisión (a84735991c3cdc4cb421ff2ddb277d79712cb08b); actualización de aviso de tren activo si varía hora y rearme cuando supera margen + 10 s (801d2d488919f40b73de7382a0affa9346f26600). Este primer rearme cancela el aviso; queda pendiente adecuarlo a la actualización continua acordada, revisar orden de limpieza y actualización, y extenderlo a enlaces. Pendiente completar auditoría de todas las reglas, identidad del paso, trazabilidad de rechazos y pruebas de regresión; no se ha compilado ni publicado. Mantener firma original y protocolo Zepp, no modificar la versión validada ni el enlace de descarga existente. No publicar hasta superar pruebas. La rama contiene cambios parciales, no una candidata instalable.

## 0.14.34 — aviso de paso previsto

La columna Estació indica posición actual, no la estación consultada de la previsión. Se elimina ese filtro erróneo en avisos; se conserva la hora obtenida de la tabla de la vía objetivo, tren correcto, frescura, margen y vuelta objetivo. Regresión nocturna y de aproximación. CI, firma original y publicación verificadas. Pendiente validación real. SHA-256 19f3df9f3205f8102f74329e0fd6c107b7507cddec99657c3e563ffb9551e12d.

## 0.14.33 — traslado vinculado al tren

Candidato en desarrollo: ruta de selección manual EST/TRA reutiliza el seguimiento del tren vinculado en vez del reloj del traslado, con regresión nocturna. Conserva los traslados independientes, la selección de fila y el protocolo Zepp. CI y firma original verificadas, publicación completada. Pendiente validación real. APK SHA-256 53eb0662dd4e1628335db3452439e1b31a716065c1f593e02a84fc29977f8435.

## 0.14.32 — avisos y Nostre tren

En EST se muestra el tren asignado en el centro del Ull. El aviso de embarque sólo se emite cuando la observación corresponde al paso objetivo (proyección de cero vueltas), no a pasos previos. Una sola publicación por pieza, sin repost periódico; caducidad al minuto del paso y migración única de marcas de avisos live antiguos. Hora proyectada coherente con cuenta atrás en EST. Regresión sintética de servicio nocturno. No se cambia protocolo Zepp ni miniapp 0.5.0. Pruebas Android superadas, firma original y publicación verificadas (Actions 47568322069). SHA-256 APK 17acfad297ac81c4299c9e01eeead3719ca77827255818a25fc916ea7ce09f12. Pendiente validación real por Róber.

## Balance 0.5.0 — frontal 9000 con volumen

Diseño aprobado por Róber como propuesta visual: carrocería roja con reflejos, parabrisas integrado, doble grupo óptico, franja metálica y TMB. Tres separadores nativos de 3 px gris #999DA3 (no sujetos a cuantización PNG). Se conserva la lógica, protocolo y actualización de 5 s de 0.4.0; no cambia el motor 0.14.31. Previsualización raster comprobada y regresión Node superada; instalación Zeus real pendiente. Fuente editable `zepp-el-meu-servei/front9000.svg`.

## Balance 0.4.0 — frontal circular 9000

La fotografía de 0.3.0 confirma recepción de los campos ricos, con iconos Unicode no soportados y desfase entre muestras. Diseño candidato: borde rojo, faros, franja clara, número mayor, iconos PNG de refresco y galones (simple/doble), temporización relativa a recepción y consulta cada 5 s sólo mientras está abierta. Motor 0.14.31 sin cambios y protocolo conservado. Prueba Node superada; pendiente compilación Zeus local e instalación real.

## 0.14.31 / Balance 0.3.0 — diseño Ull candidato

El reloj reproduce los campos del TrainEyeView: estación, vía, modo, tren, código de estación, edad, intervalo, galones, cuenta atrás, vueltas proyectadas y franja horaria. En espera de tren asignado muestra «Nostre tren». Consulta BLE cada 10 s; segundos calculados localmente; no servicio de fondo permanente. Protocolo 1 compatible con el reloj 0.2.0. Pruebas Node y Java superadas; firma original y publicación verificadas en Actions 47512411617. SHA-256 APK 16948fca979975165fc691ba0f6086e7f8db9b63a1233793208bf2d5a499e832. ZIP Balance 0.3.0: fb3eef961494b524f403cd9288de92e39c1ef5b88ad768f798eaccd80ab7158f. Pendiente prueba real del diseño; instalar primero APK y luego QR. No cambia la lógica de seguimiento ni la versión validada.

## Zepp Balance — integración en desarrollo (05-12-2026)

Prototipo de comunicación confirmado por Róber, también con móvil bloqueado y sin Wi-Fi. Rama `zepp-bridge-integration`: código inicial del puente de sólo lectura 127.0.0.1:18766, snapshot de la notificación del motor y miniapp `zepp-el-meu-servei/`. La 0.14.30 (versionCode 47) está compilada, firmada con el certificado original y publicada como candidata. La prueba Node del refresco cada diez segundos, datos caducados y limpieza de temporizador pasó. La miniapp consulta al abrir, cada diez segundos mientras está visible y con botón Actualitza. Pruebas Java superadas en Actions; primera ejecución falló por expectativa antigua de estación numérica 417, ajustada a Selva de Mar sin modificar la política. Ver `ZEPP_BRIDGE.md`. Integración desde main sin cambios concurrentes según comparación GitHub. La ejecución 47509883555 completó firma y publicación; el artefacto descargado coincide con el SHA-256 registrado. No se considera validada ni cambia el enlace web de la candidata anterior. Siguiente paso: instalar 0.14.30 sobre el motor existente y miniapp Zepp 0.2.0. No desinstalar motor ni HA-Companion.

## Corrección general en desarrollo — aviso del tren en la estación de embarque

Se corrigió `ServiceAlertPolicy` para que los avisos de una toma precedida por un traslado en el mismo tren se calculen en la estación real donde el trabajador debe embarcar, obtenida de la selección del traslado, y no en la estación donde comienza la conducción. Así, el caso Ciutadella → La Pau avisa cuando el tren pasa por Ciutadella y no vuelve a avisar al llegar a La Pau.

La regla mantiene el comportamiento de las tomas directas y de los enlaces en sentido contrario. Se añadió una regresión que verifica que el aviso se emite en La Pau como estación de embarque del traslado y que una observación anterior no genera aviso prematuro.

Commits:
- Lógica: `cd77526f8ac82ddab744f6fb125369fd87ad2a56`
- Regresión: `48cbb98bfd24f1035f7aad0ae15bfe30570febc0`

Pendiente: ejecutar la compilación y los tests Android en GitHub Actions y, si todo queda verde, generar una nueva APK candidata. La 0.14.29 sigue siendo la última versión validada/candidata publicada hasta completar esta verificación.

## Corrección pendiente de publicación — aviso prematuro de tren

Se ha identificado y corregido en `ServiceAlertPolicy` un caso en el que un tren
del servicio se veía en una estación anterior a la de toma y, aun así, generaba
un aviso inmediato en la persiana/reloj. El motor seguirá usando esa lectura para
el seguimiento interno, pero el aviso dinámico solo se emitirá cuando Miralín
muestre el tren en la estación real de embarque. Esto evita casos como un aviso
del 417 en Jaume I cuando debe tomarse en La Pau y el texto erróneo «La Pau → La
Pau».

Se añadió una prueba de regresión para tren visto en Jaume I antes de llegar a La
Pau. La compilación local no ha podido ejecutarse en este entorno porque falta
el plugin Android Gradle 8.7.3 en la caché disponible; debe validarse en GitHub
Actions antes de entregar una APK.

La selección manual se ha reforzado para que también prevalezca sobre una
reanudación automática basada únicamente en el reloj. Esa reanudación no se
considera prueba de que el tren haya sido tomado; solo una observación corporativa
válida o una confirmación manual puede liberar la pieza anterior.

Se ha eliminado además el aviso secundario de «llegada confirmada» durante la
transición de toma. Esa transición puede ejecutarse justo al dejar el tren y
provocar vibraciones repetidas en el reloj. El aviso dinámico previo se mantiene;
al confirmar la toma se limpia y no se genera otro.

Actualizado el 27 de noviembre de 2026.

## Android 0.14.29

Estado actual. APK candidata compilada y verificada; pendiente de prueba real por
Róber. La 0.14.28 continúa siendo la última versión validada.

Base comprobada.

- Fuente exacta de 0.14.28 recuperada del commit local histórico `83a45fd`.
- APK y compilación local idénticos con SHA-256 `f1dbaaec…fbcd`.
- Paquete `cat.tmbagent.elmeuservei.motor`.
- Certificado compatible con SHA-256 `8892fa0f…7f56`.
- La corrección de reanudar un servicio ya iniciado está incluida y tiene prueba.

Implementado en 0.14.29.

- Limpieza de avisos al terminar pieza, cambiar de servicio, confirmar una toma,
  desactivar avisos o detener seguimiento.
- La notificación permanente ID 9404 no entra en esa limpieza.
- Avisos de tren desde `departureAt`, `lastTrain` y observaciones corporativas
  frescas; se actualizan si TMB modifica el paso previsto.
- Traslados sin tren desde el horario del servicio; traslados con tren excluidos
  de la programación teórica.
- Etiqueta estable por identidad de servicio y fila para impedir fugas entre días.
- Migración única de los antiguos IDs aleatorios 9600–9999.

APK candidata publicada:
`https://github.com/roberfernandez/tmb-agent/releases/download/el-meu-servei-motor-v0.14.29/El-meu-servei-motor-0.14.29.apk`.
SHA-256 `969735724a76b692e0c9b8f672a6bfab24d7776033b04729155bf087fc0d7c8b`.
Paquete `cat.tmbagent.elmeuservei.motor`, `versionCode 46`, certificado
`8892fa0f…7f56`. Actualiza la 0.14.28 sin desinstalar. La compilación local de
control se conserva con SHA-256 `c8f296fd…49fc`; ambas contienen el mismo DEX,
recursos y manifiesto.
Commit de implementación GitHub: `5e4a6f96497d53003637d2eb6b5f8b7167040989`.

Pruebas ejecutadas: compilación limpia, tests Java del motor, verificación de
paquete/firma y 143 pruebas Node de TMBAgent.

## Compilación firmada independiente de Work

Preparado un workflow exclusivo que compila la fuente canónica, usa la firma
original desde GitHub Actions Secrets y publica tanto un artefacto descargable como
una prerelease con APK directo. La solicitud está separada en
`.github/el-meu-servei-build.json`, por lo que una conversación normal puede iniciar
otra compilación cambiando sólo `requestId` mediante el conector de GitHub.

Sistema operativo y probado de extremo a extremo sin cambiar código funcional ni
incrementar la versión. Los cuatro secretos cifrados están configurados; sus
valores no aparecen en Git, documentación, artefactos ni registros. La ejecución
GitHub Actions
[`45934184355`](https://github.com/roberfernandez/tmb-agent/actions/runs/45934184355)
fue iniciada por el commit textual
`147110f7f7d3cc05930775f83b6a88def9a2730b`, demostrando la vía disponible para
ChatGPT normal.

Resultados comprobados: `build-signed-apk` y `publish-release` en verde; artefacto
`El-meu-servei-motor-0.14.29-signed` (ID `15169553387`); prerelease directa
publicada; 38 tareas Gradle y tests Java correctos; paquete
`cat.tmbagent.elmeuservei.motor`; `versionName 0.14.29`; `versionCode 46`;
certificado `8892fa0f…7f56`; SHA-256 del APK de GitHub
`969735724a76b692e0c9b8f672a6bfab24d7776033b04729155bf087fc0d7c8b`.
La descarga se verificó fuera del runner y coincide con el SHA registrado por la
propia ejecución.

## iPhone sin cuota de Apple

Acuerdos vigentes.

- Instalación desde Safari como PWA.
- Miralín corporativo como única fuente permitida.
- Seguimiento automático y manual como objetivo funcional.
- Sin mini PC, servidor personal ni Apple Developer Program de pago.
- Integración desde la miniapp sin perjudicar Android.

Investigación ya realizada.

- El prototipo Swift antiguo usa `tmb-servei-proves.onrender.com` y la fuente
  antigua `miralin.cat`. Queda archivado y no puede reutilizarse como motor actual.
- La petición previa desde GitHub Pages a la URL corporativa devuelve autenticación
  Basic y no devuelve `Access-Control-Allow-Origin` ni autorización de credenciales.
- Con esa respuesta, Safari no permite a una PWA leer la tabla corporativa desde
  otro dominio, aunque el trabajador haya abierto antes Miralín en una pestaña.
- Las notificaciones Web Push instaladas en iOS 16.4 o posterior necesitan un
  servidor de envío. El navegador no garantiza sondeos periódicos con la pantalla
  bloqueada.

Trabajo realizado.

- PWA aislada en `public/proves/servei/iphone/`, instalable desde Safari.
- Comprueba dispositivo, instalación, permiso y notificación local.
- Abre y consulta exclusivamente la URL de Miralín corporativo.
- Si el acceso directo funciona, habilita seguimiento manual en primer plano con
  refresco de la tabla corporativa; acepta tren, estación y vía enviados por la
  miniapp.
- Si CORS lo bloquea, lo muestra sin sustituirlo por datos teóricos o `miralin.cat`.
- La miniapp dirige iPhone a este piloto y ya no abre `tmbservei-ios://` ni llama
  al antiguo servidor Render para iniciar o detener seguimientos.
- Las pruebas antiguas `connexio-directa` y `diagnostic-eta` redirigen al piloto.
- El proyecto Swift y su workflow quedan archivados, no eliminados.

Punto de reanudación exacto. Probar
`https://roberfernandez.github.io/tmb-agent/proves/servei/iphone/` en el iPhone
real de un compañero: añadir a inicio, abrir Miralín corporativo, conceder avisos
y pulsar «Comprova la connexió». Si Safari informa de bloqueo entre dominios, el
siguiente desarrollo necesita una vía corporativa con CORS autorizado o una app
nativa firmada; una PWA sin servidor no puede eludir esa política.

## Pendiente de validación humana

- La 0.14.29 deberá probarse sobre una 0.14.28 instalada, sin desinstalar.
- La PWA iPhone deberá probarse en Safari real de un compañero.

## Candidata 0.14.36 · Miralín L4
Selector por estación y consulta independiente por código 413–434. Cabeceras de vía en la lista nativa y pie corporativo. Validar La Pau (un bloque visible) y Selva de Mar (dos), datos del pie y seguimiento en paralelo en Balance.
