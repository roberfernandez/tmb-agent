# Motor de «El meu servei» para iPhone: informe técnico

23 de diciembre de 2026 · Propuesta para revisión · Motor Android de referencia: 0.14.37

## 1. Conclusión

**Arquitectura elegida: app nativa en Swift que consulta Miralín desde el propio iPhone, sin servidor ni cuota.** Se instala con un Apple ID gratuito y mantiene el seguimiento con una sesión de localización visible. La pantalla de bloqueo usa una Live Activity y los avisos son locales.

| Pregunta | Respuesta | Grado de certeza |
|---|---|---|
| ¿Se pueden reproducir las reglas de Android? | Sí. El port da los mismos resultados que el código Java original | **Demostrado** con datos sintéticos |
| ¿Puede una app nativa leer Miralín sin CORS? | Sí: CORS solo afecta a páginas web | **Demostrado** contra un simulador; falta la cuenta real |
| ¿Compila la app para iPhone? | Falta ejecutarla en Xcode | **Pendiente**: aquí no hay macOS |
| ¿Seguirá consultando cada 10 s con el iPhone bloqueado? | Es posible, pero iOS no lo garantiza | **Hipótesis**: decide la prueba en iPhone |
| ¿Puede funcionar solo como PWA? | No con el iPhone bloqueado | **Imposible** con las restricciones dadas |

El punto débil es uno: el segundo plano. Apple dice expresamente que usar la localización para mantener una conexión activa [«no es un caso de uso válido»](https://developer.apple.com/forums/thread/763696). Por tanto sirve para un prototipo de uso propio, pero no debe presentarse a la App Store en esta forma. Si TMB lo adopta, la vía correcta es otra (apartado 10, fase 5).

## 2. Qué hace el motor Android y qué se ha portado

El motor es `CorporateEyeService.java`, un servicio en primer plano que consulta cada 10 s, y ocho clases de reglas. La app iOS conserva la misma división.

| Función | Estado en iOS |
|---|---|
| Lectura de las dos tablas de Miralín, MDM y tablas ocultas | Portada, comparada con Java |
| EST, TRA, conducción y confirmación del relevo con dos lecturas | Portada, comparada |
| Seguimiento automático, manual y cambio de fila | Portado, comparado |
| Previsiones, vueltas de 77 min, retrasos e intervalo superior a MDM | Portado, comparado |
| Numeración M/P (M16, P16 y 416) | Portada, comparada |
| Enlaces y traslados, última opción y vía opuesta | Portado, comparado |
| Avisos: margen, ventana de 10 s, rearme, actualización silenciosa, silencio al conducir y caducidad | Portado, comparado |
| Servicios que cruzan medianoche | Portado, comparado y probado de extremo a extremo |
| Pérdida de red y acceso rechazado sin reintentos | Portado, comparado y probado |
| Enlaces `miralincorp://` que ya genera la web | Portados y probados |
| Burbuja flotante sobre otras apps | Imposible en iOS. La sustituyen la pantalla de bloqueo y la Dynamic Island |
| Puente con el reloj Zepp | No portado. Se ofrece la vista para Apple Watch |

Cambios de numeración: si TMB asigna un número totalmente distinto, el motor Android tampoco lo resuelve solo (regla A15 de `ALERT_RULES.md`). No he inventado una regla.

### Intentos anteriores

- **`ios/` (archivado).** No se reutiliza. Es un prototipo de Live Activity sin el motor de reglas y `STATE.json` prohíbe usarlo como base (`oldPrototypeAllowed: false`).
- **PWA piloto (`public/proves/servei/iphone/`).** Choca con CORS: una petición propia sin credenciales al servidor corporativo devolvió `401 Basic` sin `Access-Control-Allow-Origin`. El navegador no puede leer esa respuesta y eludirlo exigiría un intermediario que vería las credenciales.

## 3. Arquitectura

```
Web TMBAgent ── miralincorp:// ──▶ App iOS ── HTTPS + Basic ──▶ aplicacions.tmb.cat
                                     │
       Llavero ◀── credenciales ─────┤
                                     ├── ServeiMotorCore (reglas; sin iOS)
                                     ├── Avisos locales
                                     ├── Live Activity: bloqueo, Dynamic Island, Watch
                                     └── Vigilante «Seguiment aturat»
```

Decisiones:

1. **Núcleo separado de iOS.** Recibe la hora y las lecturas desde fuera. Por eso se prueba en Linux y se compara segundo a segundo con Java.
2. **Swift en lugar de reutilizar Java.** Kotlin Multiplatform exigiría reescribir igualmente Java en Kotlin. La comparación automática evita que las dos versiones se separen.
3. **Cuenta atrás dibujada por iOS.** Avanza aunque la app no se ejecute. Si la lectura supera 60 s se muestra «--», como en Android.
4. **Seguridad.** Credenciales solo en el llavero de ese iPhone, sin iCloud. Solo HTTPS al servidor de TMB, sin seguir redirecciones externas, sin cookies ni caché. Un 401 detiene las consultas para no bloquear la cuenta.
5. **Vigilante.** Mientras vive, la app aplaza un aviso local. Si iOS la detiene, el aviso acaba sonando. El trabajador sabe así que ha dejado de estar cubierto. Conduciendo se retrasa hasta después del final previsto.
6. **Registro medible.** La app anota pausas y lecturas con el iPhone bloqueado, sin credenciales ni servicio. La hipótesis se decide con datos.

### Segundo plano

Configuración: precisión de 100 m, sin filtro de distancia, indicador visible, sin pausas automáticas y `CLBackgroundActivitySession`, iniciada con la app abierta. Se basa en los [criterios publicados desde iOS 16.4](https://developer.apple.com/forums/thread/726945) y la [documentación de Apple](https://developer.apple.com/documentation/corelocation/handling-location-updates-in-the-background).

Hay evidencia en ambos sentidos:

- **A favor.** Un desarrollador midió que las tareas ajenas a la localización siguieron al 99,5 % durante 137 s con una sesión activa, y al 0,16 % sin ella ([foro de Apple](https://developer.apple.com/forums/tags/core-location?page=2)). La duración es corta.
- **En contra.** Otro sufrió suspensiones de 5 a 8 minutos conduciendo en iOS 26 y 27. Las atribuyó a no crear `CLBackgroundActivitySession` y a redibujar la interfaz en segundo plano, y dice que al corregirlo cesaron ([hilo 844579](https://developer.apple.com/forums/thread/844579)). Este prototipo aplica ambas correcciones.
- **En contra.** Hay informes de que las entregas cesan a los 10 minutos [con el teléfono quieto](https://developer.apple.com/forums/thread/763696), aunque con una precisión de 3 km.

La posición no se guarda ni se envía. Es opcional: sin ella la app funciona abierta y con la pantalla encendida.

## 4. Matriz comparativa

Los datos de batería son cualitativos: **no se ha medido ningún consumo**.

### Coste, instalación y seguridad

| Alternativa | Viabilidad | Coste inicial / anual | Instalación y renovación | Mac | iOS | Seguridad y dependencias |
|---|---|---|---|---|---|---|
| **A. Swift nativo, firma gratuita (elegida)** | Alta para uso propio; segundo plano por probar | 0 / 0 | Xcode o Sideloadly; [7 días](https://developer.apple.com/support/compare-memberships/) | Solo para compilar; vale GitHub Actions | 18+ | Credenciales en el iPhone. Ninguna dependencia al funcionar |
| B. A + renovación en el iPhone (AltLoad, SideStore) | Media: herramientas no oficiales | 0 / 0 | Una vez; renovación en el iPhone | No | [17.4+](https://github.com/mirazbakis/AltLoad) | Un tercero maneja el Apple ID. Puede romperse con cada iOS |
| C. Swift + Developer Program (Ad Hoc, TestFlight) | Alta técnicamente | [99 USD](https://developer.apple.com/support/fee-waiver/) al año | Enlace o TestFlight; anual | No | 18+ | Incumple «sin cuota», salvo exención |
| D. App propia de TMB con [exención de cuota](https://developer.apple.com/support/fee-waiver/) | Por consultar | 0 / 0 si Apple la concede | Distribución privada | No | 18+ | La más limpia institucionalmente |
| E. Enterprise Program | Solo TMB | [299 USD al año, 100 empleados o más](https://developer.apple.com/programs/enterprise/) | MDM | No | 18+ | Excede el presupuesto |
| F. Distribución alternativa UE | Baja ahora | Exige Developer Program | Web o tienda, con [notarización](https://developer.apple.com/support/apps-in-the-eu/) | No | 17.4+ | La revisión puede rechazar el uso de localización |
| G. PWA + Service Worker | No válida bloqueada | 0 / 0 | Añadir a inicio | No | 16.4+ | CORS impide leer Miralín |
| H. PWA + Web Push | Requiere servidor | Servidor / variable | Añadir a inicio | No | [16.4+](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) | Credenciales fuera del iPhone: descartada |
| I. Extensión de Safari | Baja | 0 / 0 | Necesita app contenedora; 7 días | Para compilar | 15+ | Podría leer con permiso del usuario, solo con Safari activo |
| J. WKWebView / Capacitor | Igual que A o peor | 0 / 0 | Como A | Para compilar | 15+ | Más capas y las mismas restricciones |
| K. Flutter | Igual que A o peor | 0 / 0 | Como A | Para compilar | 13+ | Requiere widget Swift igualmente |
| L. Live Activity por APNs | Alta en fiabilidad | Cuota + servidor | Como C | No | 17.2+ | Servidor con credenciales: descartada |
| M. Atajos | Solo complemento | 0 / 0 | Manual | No | 17+ | Guardaría la contraseña en un atajo |

### Comportamiento

| Alternativa | Bloqueado | Frecuencia real | Fiabilidad de avisos | Batería | Frente a Android |
|---|---|---|---|---|---|
| **A, B, C, D, E** | Sí, si iOS no suspende la app | 10 s objetivo; por medir | Alta mientras vive; vigilante si se detiene | Media-alta | Sin burbuja; cerrar la app detiene todo |
| F | Igual que A si se aprueba | Igual | Igual | Igual | Igual |
| G | No: [el JavaScript se congela](https://bugs.webkit.org/show_bug.cgi?id=211018) | 0 bloqueado | Ninguna | Baja | Solo pantalla encendida |
| H | Avisos sí | La del servidor | Alta, no exacta al segundo | Baja | Sin Live Activity |
| I | No: el proceso [se descarga](https://developer.apple.com/documentation/safariservices/optimizing-your-web-extension-for-safari) | Con Safari abierto | Muy baja | Baja | Muy limitada |
| J | Como A con código nativo; solo, [unos 30 s](https://capacitorjs.com/docs/apis/background-runner) | Según plugin | Según plugin | Como A | Como A |
| K | Como A con código nativo; solo, [cada 15 min o más](https://pub.dev/packages/flutter_background_service) | Según plugin | Según plugin | Como A | Como A |
| L | Sí | Limitada por Apple | La mejor | Baja | Muy próxima |
| M | Parcial | [Diaria, semanal o mensual](https://support.apple.com/en-mide/guide/shortcuts/apd932ff833f/7.0/ios/17.0) | Baja | Baja | No es seguimiento |

### Demostrado, hipótesis e imposible

| Grado | Funcionalidades |
|---|---|
| **Demostrado con datos sintéticos** (Linux) | Reglas, tablas, avisos, relevos, medianoche, enlaces, reconexión, 401 sin reintentos, enlaces `miralincorp://` |
| **Programado, sin probar en iPhone** | Pantallas, llavero, avisos locales, Live Activity, Dynamic Island, Apple Watch, vigilante |
| **Hipótesis** | Consulta cada 10 s durante horas con el iPhone bloqueado; consumo aceptable; renovación estable sin ordenador |
| **Imposible con estas restricciones** | Garantía de ejecución continua; funcionar tras cerrar la app desde el selector; burbuja sobre otras apps; PWA bloqueada leyendo Miralín; firma gratuita de más de 7 días |

Las filas B a M de la matriz se apoyan en documentación y experiencias publicadas. No se han probado aquí.

## 5. Mecanismos de iOS investigados

| Mecanismo | Resultado |
|---|---|
| Ejecución general continua | [No existe](https://developer.apple.com/forums/thread/685525). Si el usuario cierra la app desde el selector, no se relanza |
| `BGAppRefresh` / `BGProcessing` | iOS elige el momento. No sirve para una ventana de 10 s |
| [`BGContinuedProcessingTask`](https://developer.apple.com/documentation/backgroundtasks/bgcontinuedprocessingtask) (iOS 26) | Pensado para una tarea con progreso y final. Un turno no lo es; [puede terminarse](https://developer.apple.com/forums/thread/805554) |
| Live Activity | [8 h activa, 4 KB y sin acceso a red](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities). Muestra, no consulta. La app ofrece un botón para renovarla |
| Frecuencia de Live Activity | iOS 18 la [redujo a unos 5–15 s](https://9to5mac.com/2024/08/31/live-activities-ios-18/). La app envía como máximo una cada 10 s |
| [AlarmKit](https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit) (iOS 26) | Suena aunque la app no viva, pero a hora fija y [rompe el modo silencio](https://developer.apple.com/forums/thread/864090). Riesgo de sonar conduciendo: no incluido |
| Bluetooth, audio o VoIP | Descartados: Bluetooth [no permite ejecutarse siempre](https://developer.apple.com/library/ios/documentation/NetworkingInternetWeb/Conceptual/CoreBluetooth_concepts/CoreBluetoothBackgroundProcessingForIOSApps/PerformingTasksWhileYourAppIsInTheBackground.html); los otros simularían una función inexistente |
| Cookies y sesiones | No intervienen: el acceso observado es Basic. Si TMB cambia a inicio de sesión web, la app se detiene y lo indica |
| Web Push declarativo | [Sin envíos silenciosos](https://webkit.org/blog/16535/meet-declarative-web-push/); sigue necesitando un emisor |
| PWA hablando con la app por `127.0.0.1` | [Bloqueado por WebKit](https://www2.webkit.org/show_bug.cgi?id=171934) desde HTTPS. Se usa el enlace `miralincorp://` |
| Apple Watch | La Live Activity aparece en el reloj sin app propia. Programado, no probado |

## 6. Qué restricciones impiden qué

| Funcionalidad | Restricción que la impide | Alternativa |
|---|---|---|
| Garantía absoluta con el iPhone bloqueado | Sin servidor ni cuota no hay APNs, y iOS no garantiza la ejecución local | Localización, vigilante y registro |
| Instalar una vez para siempre | Sin cuota, la firma dura 7 días | Renovar en el iPhone, o cuenta de TMB con exención |
| Reparto sencillo a muchos trabajadores | Cada uno necesitaría su Apple ID y renovar | Solo la vía TMB es razonable |
| Publicar en la App Store | [Norma 2.5.4](https://developer.apple.com/app-store/review/guidelines/) sobre segundo plano | Finalidad de localización real o APNs |

## 7. Resultados

Los datos completos están en [RESULTADOS.md](resultats/RESULTADOS.md). Resumen:

- **Reglas:** 2.695.098 operaciones aleatorias idénticas entre las clases Java originales y Swift.
- **Motor completo:** 684.560 segundos simulados idénticos entre el servicio Android original y Swift.
- **Control:** introduje dos fallos a la vez (2 s menos en la ventana de aviso y una línea del motor eliminada) y la comparación falló, como debía. No se comprobó cada fallo por separado.
- **Exclusión única:** en la vista de enlace no se compara el código de estación (observación 2 de Android). No interviene en ninguna regla.
- **Fuera de la comparación:** latencia de red, dibujo de la interfaz y HTML real de Miralín.
- **Pruebas:** 94 de 94 superadas, incluidas las 8 clases Java portadas.
- **Web actual:** 141 de 141 pruebas JavaScript superadas con Node 22; no se ha tocado.
- **App iOS:** las partes de seguimiento, avisos y segundo plano pasan la comprobación de tipos de Swift 6 con módulos de Apple simulados. Las pantallas, el llavero y el widget solo tienen comprobada la sintaxis. **No hay compilación con Xcode ni ejecución en iPhone.**

La comparación encontró un error real del port, ya corregido: Java acepta «24:00» como 00:00.

### Observaciones sobre Android (no modificado)

1. Cuando el tren está en el andén y su fila salta a la vuelta siguiente, el aviso visible puede cambiar a +77 min unos 10 s, hasta confirmarse el relevo.
2. Al pasar a un enlace, la burbuja conserva el código de estación del dibujo anterior, porque `render()` termina antes de actualizarlo.
3. Los días de cambio de hora, los minutos del servicio se cuentan desde medianoche y se desplazan una hora.

4. Si el tren se retrasa un minuto justo después del aviso, este se rearma y vuelve a sonar. La demostración lo muestra con dos sonidos.

La 1, la 2 y la 4 se han visto con datos sintéticos; la 3 se deduce del código. Se conservan la 1, la 3 y la 4 para no crear reglas distintas. En la 2, iOS deja el código vacío.

## 8. Limitaciones pendientes

- Compilar con Xcode y corregir lo que aparezca.
- Medir segundo plano, batería y frecuencia real en un iPhone.
- Probar el HTML y el acceso reales de Miralín. Los datos sintéticos siguen el formato que espera Android, no una captura real.
- Si iOS suspende la app justo durante la ventana de aviso, ese aviso se pierde. No suena tarde, igual que Android.
- iOS no retira avisos por tiempo: los elimina la app mientras vive.
- Tras cerrar o reiniciar el iPhone hay que abrir la app; reanuda el servicio guardado, pero no recuerda un relevo confirmado.
- La latencia de red real no entra en la comparación con Java; sí en una prueba propia de respuesta tardía.

## 9. Integración con TMBAgent

`main` no se ha modificado. Cuando la prueba en iPhone sea satisfactoria:

1. En `public/proves/servei/index.html`, `openIPhonePilot(params)` ya recibe los mismos parámetros que Android. Bastaría ofrecer «Obre a l'app» cuando el usuario indique que la tiene instalada:

   ```js
   function openIPhonePilot(params = new URLSearchParams()) {
     if (localStorage.getItem('iphoneMotorInstalled') === 'true' && params.get('mode'))
       location.href = 'miralincorp://watch?' + params;
     else location.href = './iphone/' + (params.toString() ? '?' + params : '');
   }
   ```

2. Mantener la PWA como alternativa para quien no instale la app.
3. No enviar estado de vuelta a la web: Safari no puede leerlo de la app.
4. Añadir las dos comparaciones con Java a la integración continua: un cambio de reglas en Android avisará si iOS queda atrás.

## 10. Evolución

| Fase | Contenido | Condición para avanzar |
|---|---|---|
| 1. Compilación | GitHub Actions en verde | IPA generada |
| 2. Demostración bloqueada | 15 min con datos sintéticos | Actividad ≥ 95 % y ninguna pausa > 60 s |
| 3. Miralín real | Propietario: 2 h con el iPhone bloqueado y en paralelo con Android | Misma actividad que en la fase 2 y mismos avisos en 5 servicios |
| 4. Piloto | 2 o 3 iPhone con iOS distintos | Aprobación expresa del propietario |
| 5. Distribución | Consultar a TMB: autorización, exención de cuota y app privada | Decisión de TMB |

Los umbrales son una propuesta. **Si la fase 2 o las 2 h de la fase 3 fallan**, el motor sigue siendo útil con la app abierta, y la solución fiable pasa a ser APNs: requiere cuenta de desarrollador y un servidor. Para no guardar contraseñas en él, TMB tendría que ofrecer una fuente de datos autorizada.

## 11. Decisiones para el propietario

1. ¿Autoriza TMB que una app no corporativa consulte Miralín con la cuenta del trabajador?
2. ¿Es aceptable la localización como mecanismo de prototipo?
3. ¿Se quiere AlarmKit como respaldo, sabiendo que puede sonar en silencio o conduciendo?
