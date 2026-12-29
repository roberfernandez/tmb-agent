## 2026-12-29 · Android 0.14.45 (62) y Ull Safari 0.4.1 · candidatas

A09 aplica la antelación configurada al último enlace válido del Ull. La caducidad Android usa el mismo paso. Se mantienen los criterios de selección y rearme. Run 52618274455 compilado, firmado y publicado con certificado habitual. Pruebas aisladas Safari y de enlace y actualización Android superadas. Pendiente validación real de Róber en ambos dispositivos.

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

# Changelog de El meu servei · motor

## 0.14.35 — integración del reglamento de avisos

Cambios de rama retomados: ventana estricta, filtro durante CON, relevancia por fila, terminales, aliases M/P, actualización y rearme según previsión válida, supresión de aviso secundario en traslado propio, proyección sin límite fijo, registro local y control de permisos. Balance 0.6.0 cambia etiqueta a El meu tren sin cambio de protocolo. CI Android superada, firma original y publicación verificadas (Actions 47606708167, SHA-256 d325729f661f95689d409c52c6f9a75fefdb4ff11704c87dc4fd9386ddf87719). La primera ejecución detectó expectativa antigua de aviso a cuatro minutos y fue corregida para verificar el margen estricto. Pendiente validación real; la identidad de vuelta ante retrasos extremos sigue siendo una estimación (P02).

## 0.14.34 — aviso anticipado de paso

Se elimina el filtro de posición física en estación: la previsión corresponde a la vía consultada, no a la ubicación actual del tren. Se conservan frescura, tren correcto, vuelta objetivo y deduplicación. Regresión nocturna superada. APK firmado y publicado, SHA-256 19f3df9f3205f8102f74329e0fd6c107b7507cddec99657c3e563ffb9551e12d, Actions 47587264376. Pendiente validación real.

## 0.14.33 — traslado vinculado al tren

La selección manual de EST/TRA utiliza el mismo seguimiento del tren asignado que la resolución automática. Se conserva el punto de embarque de origen y se representa el paso proyectado de Miralín en vez de la hora fija cuando el traslado está vinculado al tren. Regresión nocturna y pruebas Android superadas. Firma original, APK SHA-256 53eb0662dd4e1628335db3452439e1b31a716065c1f593e02a84fc29977f8435, Actions 47581682014. Pendiente validación real; Zepp no cambia.

## 0.14.32 — avisos y Nostre tren

En EST se muestra el tren asignado en el centro del Ull. El aviso de embarque sólo se emite cuando la observación corresponde al paso objetivo (proyección de cero vueltas), no a pasos previos. Una sola publicación por pieza, sin repost periódico; caducidad al minuto del paso y migración única de marcas de avisos live antiguos. Hora proyectada coherente con cuenta atrás en EST. Regresión sintética de servicio nocturno. No se cambia protocolo Zepp ni miniapp 0.5.0. Pruebas Android superadas, firma original y publicación verificadas (Actions 47568322069). SHA-256 APK 17acfad297ac81c4299c9e01eeead3719ca77827255818a25fc916ea7ce09f12. Pendiente validación real por Róber.

## Balance 0.5.0 — frontal 9000 con volumen

Diseño aprobado por Róber como propuesta visual: carrocería roja con reflejos, parabrisas integrado, doble grupo óptico, franja metálica y TMB. Tres separadores nativos de 3 px gris #999DA3 (no sujetos a cuantización PNG). Se conserva la lógica, protocolo y actualización de 5 s de 0.4.0; no cambia el motor 0.14.31. Previsualización raster comprobada y regresión Node superada; instalación Zeus real pendiente. Fuente editable `zepp-el-meu-servei/front9000.svg`.

## Balance 0.4.0 — frontal circular 9000

La fotografía de 0.3.0 confirma recepción de los campos ricos, con iconos Unicode no soportados y desfase entre muestras. Diseño candidato: borde rojo, faros, franja clara, número mayor, iconos PNG de refresco y galones (simple/doble), temporización relativa a recepción y consulta cada 5 s sólo mientras está abierta. Motor 0.14.31 sin cambios y protocolo conservado. Prueba Node superada; pendiente compilación Zeus local e instalación real.

## 0.14.31 / Balance 0.3.0 — diseño Ull candidato

El reloj reproduce los campos del TrainEyeView: estación, vía, modo, tren, código de estación, edad, intervalo, galones, cuenta atrás, vueltas proyectadas y franja horaria. En espera de tren asignado muestra «Nostre tren». Consulta BLE cada 10 s; segundos calculados localmente; no servicio de fondo permanente. Protocolo 1 compatible con el reloj 0.2.0. Pruebas Node y Java superadas; firma original y publicación verificadas en Actions 47512411617. SHA-256 APK 16948fca979975165fc691ba0f6086e7f8db9b63a1233793208bf2d5a499e832. ZIP Balance 0.3.0: fb3eef961494b524f403cd9288de92e39c1ef5b88ad768f798eaccd80ab7158f. Pendiente prueba real del diseño; instalar primero APK y luego QR. No cambia la lógica de seguimiento ni la versión validada.

## 0.14.30 — candidata Zepp compilada y firmada; pendiente de prueba real

- Puente local de sólo lectura desde el estado ya calculado por el motor.
- Miniapp Balance con consulta al abrir, cada diez segundos mientras está visible y manual, error explícito si no hay datos.
- Sin modificar HA-Companion ni las reglas de avisos existentes.

## Próxima corrección — avisos de toma prematuros

- Los trenes observados antes de su estación real de toma se mantienen para el
  seguimiento interno, pero no generan todavía avisos al usuario ni al reloj.
- Se evita el aviso degenerado «La Pau → La Pau».
- Se añade regresión para el caso de un tren observado en Jaume I antes de la
  toma prevista en La Pau.
- Se elimina el aviso duplicado de «llegada confirmada» durante la transición de
  toma, que podía vibrar en el reloj justo al abandonar el tren.

## 0.14.29 — candidata pendiente de validar por Róber

- Consolidación del código completo sobre GitHub partiendo de la 0.14.28 validada.
- Sistema de continuidad entre Work y conversaciones normales.
- Los avisos de piezas anteriores se eliminan al terminar la pieza, confirmar la
  toma del tren, cambiar de servicio, desactivar los avisos o detener el motor.
- La notificación permanente del seguimiento queda separada de esa limpieza.
- Los avisos que implican un tren se crean y actualizan con la previsión o la
  llegada observada en Miralín corporativo; ya no se generan desde la hora teórica.
- Los traslados sin tren implicado conservan la hora validada del servicio y se
  identifican como «segons servei».
- Los avisos usan etiquetas estables por servicio y pieza; una migración única
  elimina los avisos aleatorios que pudieran quedar de la 0.14.28 o anteriores.
- Pruebas de regresión específicas para fuente real, caducidad, cambio de servicio
  y separación entre aviso permanente y avisos de pieza.
- Piloto iPhone instalable desde Safari, enlazado desde El meu servei y limitado a
  Miralín corporativo. Sustituye las rutas activas del prototipo de `miralin.cat`.
- Los workflows del antiguo Miralin Tren Ull y del prototipo iOS quedan archivados
  y sin publicación automática.
- Compilación, firma y publicación reproducibles mediante GitHub Actions, con la
  clave original protegida por Secrets y validación automática de paquete, versión,
  `versionCode` y certificado antes de ofrecer el APK.
- Manifiesto de solicitud textual para que Work o ChatGPT normal puedan iniciar la
  misma compilación sin depender de archivos locales ni aumentar la versión.
- Prueba real completa de GitHub Actions superada: restauración protegida de la
  firma original, compilación, verificación, artefacto y prerelease directa. La
  descarga se volvió a comprobar fuera del runner y conserva paquete, versión,
  `versionCode` y certificado compatibles con la 0.14.28 instalada.

## 0.14.28 — validada por Róber

- Al iniciar el motor durante un servicio ya empezado, recupera la pieza horaria
  vigente y evita reproducir transiciones anteriores.
- El cambio EST → TRA y TRA → conducción usa la llegada real del tren implicado.
- Seguimiento de retrasos sin abandonar una conducción o una toma pendiente por
  el mero paso de la hora teórica.
- Traslados en el mismo sentido y por vía contraria con alternativas corporativas.
- Seguimiento automático y manual, alias M/P y trenes 401 a 425.
- Intervalo con el tren anterior y uno o dos galones según MDM, también en manual.
- Motor con tres zonas táctiles para Miralín, El meu servei y visor.
- Visor nativo del servicio con selección de fila sin detener el seguimiento.
- Notificación permanente del estado y avisos diferenciados de tren y traslado.
- Credenciales cifradas localmente y consultas directas a Miralín corporativo.

## 0.14.0 y anteriores

El historial técnico completo permanece en Git. Las primeras versiones incorporaron
progresivamente autenticación corporativa, parser de ambas vías, motor flotante,
cuenta atrás de SORTIDA, servicio automático, visor, persistencia y seguimiento de
relevos. Los APK conservados se enumeran en `artifacts/el-meu-servei-motor/APK_INDEX.md`.

## Candidata 0.14.36 · Miralín L4
Selector por estación y consulta independiente por código 413–434. Cabeceras de vía en la lista nativa y pie corporativo. Validar La Pau (un bloque visible) y Selva de Mar (dos), datos del pie y seguimiento en paralelo en Balance.
