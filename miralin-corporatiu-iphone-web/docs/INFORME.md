# «El meu servei» en iPhone sin app propia: informe técnico

23 de diciembre de 2026 · Motor de referencia: Android 0.14.37 · Prototipo 0.1.0, no validado

## 1. Conclusión

**Hay una vía que encaja con todas vuestras condiciones sobre el papel: ejecutar el motor dentro de Safari, en la propia página del Miralín corporativo, y mostrar el Ull en una ventana flotante de vídeo (PiP).** Está programada. Falta comprobar en un iPhone si iOS la mantiene activa.

Funciona porque cambia el lugar donde corre el motor. La web de TMB Agent no puede leer Miralín, porque Safari bloquea la lectura entre dominios (CORS). Un script que corre en la página de TMB ya está en ese dominio, así que puede leerla con la sesión que el usuario ha abierto él mismo. No hay servidor intermedio y el código no ve la contraseña.

| Pregunta | Respuesta | Certeza |
|---|---|---|
| ¿Sirven las reglas ya hechas? | Sí. Portadas a JavaScript, con el mismo resultado que las salidas grabadas del código Java | **Demostrado** con datos sintéticos |
| ¿Se puede leer Miralín sin servidor ni CORS? | Sí, desde su propia página | **Demostrado** en un simulador; falta la página real con sesión |
| ¿Se consulta cada 10 s? | Sí, con Safari delante: entre 10,0 y 10,6 s en las pruebas | **Demostrado** en ordenador |
| ¿Sigue con otra app delante, con la ventana flotante? | El código de WebKit lo permite y hay casos publicados | **Experimental**: decide el iPhone |
| ¿Sigue con la pantalla bloqueada? | Solo mediante audio; la ventana no basta | **Experimental**, con más riesgo |
| ¿Notificaciones de iOS? | No por esta vía. Aviso sonoro y visual en la ventana | **Límite real** |

No recomiendo distribuirlo hasta superar las pruebas de `GUIA_IPHONE.md`.

## 2. Qué se aprovecha del trabajo anterior

| Pieza | Uso ahora |
|---|---|
| Reglas del motor en Swift | Portadas a `src/motor.js`: lectura de tablas, plan, relevos, enlaces, avisos y proyecciones |
| Banco de comparación con Java | Reutilizado tal cual para comprobar el JavaScript |
| Miralín sintético | Reutilizado en la demostración y en el simulador |
| Registro de pausas | Portado: mide si iOS ha detenido el motor |
| Diseño del Ull de Android | Redibujado con las mismas medidas, colores y fondo |
| App nativa Swift | Se conserva como plan alternativo (apartado 7) |
| PWA piloto | Se conserva. Gana un botón que abre Miralín en Safari con el servicio cargado |

## 3. Arquitectura recomendada

```
TMB Agent (icono)                       Safari, página de Miralín de TMB
El meu servei ── abre con el servicio ─▶ script «El meu servei»
                 después de «#»            ├─ lee la misma página cada 10 s
                                           ├─ aplica las reglas del motor
                                           ├─ dibuja el Ull ▶ vídeo ▶ ventana flotante
                                           └─ sonido casi inaudible y avisos sonoros
```

1. **Entrada.** TMB Agent abre `aplicacions.tmb.cat/miralin/...#tmbagent?...` con los mismos parámetros que usa Android. Lo que va detrás de `#` no se envía al servidor.
2. **Identificación.** La hace el usuario en la página de TMB. El script no lee, pide ni guarda credenciales.
3. **Motor.** Solo hace peticiones GET a la página de la estación que toca. Si TMB rechaza el acceso o redirige a otro sistema, para y no insiste, como en Android.
4. **Ventana.** Un lienzo se convierte en vídeo y pasa a PiP. El usuario la mueve, la agranda y la esconde como cualquier vídeo.
5. **Avisos.** Suenan y ocupan la ventana durante 20 segundos, alternando con el Ull.

### Cómo se carga el script

| Opción | A favor | En contra |
|---|---|---|
| **Userscripts** (recomendada) | Gratis y de código abierto; [disponible en la App Store y compatible desde iOS 15.1](https://github.com/quoid/userscripts). Después de instalarla, todo es automático | Es una app de terceros y hay que darle permiso en Safari |
| Marcador de Safari | No instala nada | Hay que tocarlo cada vez, ocupa unos 93 KB y puede fallar por tamaño o por la política de TMB. Sin probar |

Instalar una app gratuita ajena no equivale a publicar la vuestra. Aun así, es una dependencia: si desaparece, habría que usar otra equivalente. Conviene permitirle solo `aplicacions.tmb.cat`, no todos los sitios.

## 4. La pregunta clave: ¿10 segundos con otra app delante?

**No lo he demostrado en un iPhone y no lo doy por hecho.** Las pruebas a favor son:

- **Código de WebKit.** En [la versión pública consultada](https://github.com/WebKit/WebKit), la página se considera visible mientras su vídeo está en PiP, y el proceso conserva prioridad de primer plano. Una segunda protección se activa cuando suena audio. La versión instalada en un iPhone puede diferir.
- **Caso real con PiP de un lienzo.** BariStore lo documenta en un iPhone 14 con iOS 27.2.1: [sin sonido, el vídeo se pausó al salir de la app](https://github.com/barismd/BariStore/blob/main/docs/pairing.md). Usa una vista web dentro de otra app, no Safari.
- **Caso real con audio.** Otro proyecto midió [JavaScript cada segundo, con una pausa máxima de 1.001 ms durante 33 s](https://raw.githubusercontent.com/tophatch/swift-pwa/main/docs/proposals/audio-plugin.md).

En contra hay informes de [fallos de PiP con vídeo generado](https://bugs.webkit.org/show_bug.cgi?id=230922) y de [captura detenida en segundo plano](https://bugs.webkit.org/show_bug.cgi?id=181663).

Por eso el prototipo ofrece tres maneras de funcionar: ventana y sonido, solo ventana y solo sonido. La prueba dirá cuál aguanta. El registro anota la pausa más larga y el tiempo máximo entre lecturas.

**Coste probable:** el sonido casi inaudible puede cortar la música o la radio del usuario. Si «solo ventana» funciona, desaparece ese problema.

## 5. Pantalla bloqueada, por separado

- La ventana flotante no se ve con el iPhone bloqueado. En el código de WebKit, la excepción que protege el vídeo en PiP **no se aplica al bloquear**.
- Queda el audio. LockTest documenta que [un audio en bucle mantuvo JavaScript activo con el iPhone bloqueado en iOS 27.0.1](https://github.com/rubengmez/locktest).
- La política actual de TMB no autoriza audio desde archivo. El prototipo lo detecta y pasa a audio generado (WebAudio), que **funcionó en las pruebas de ordenador**. No es el mismo método que el de LockTest y puede comportarse peor al bloquear.
- Si aguanta, la pantalla de bloqueo mostraría tren y cuenta atrás en el control de reproducción, y los avisos sonarían.

Hay que tratarlo como un extra. El objetivo principal, la ventana con el teléfono en uso, no depende de ello.

## 6. Alternativas comparadas

| Vía | Lee Miralín | Cada 10 s con otras apps | Bloqueado | Cumple las condiciones | Veredicto |
|---|---|---|---|---|---|
| **Script en Miralín + PiP** | Sí | Posible | Posible con audio | Sí, con app auxiliar gratuita | **Recomendada** |
| Marcador en Miralín + PiP | Sí | Igual | Igual | Sí, sin instalar nada | Segunda opción |
| PWA de TMB Agent sola | No, por CORS | — | — | Sí | No sirve sin un cambio de TMB |
| PWA + WebAssembly o WebRTC | No: CORS se aplica igual | — | — | Sí | Descartada |
| Atajos | Sí, a petición | No | No fiable | Sí | Consulta puntual |
| Scriptable | Sí | No es continuo | Avisos programados | Sí | Complemento interesante |
| Web Push | — | — | Sí | No: necesita un servidor que envíe | Descartada |
| App nativa con firma gratuita | Sí | Probable | Hipótesis | **No**: caduca a los 7 días | Plan alternativo |
| App firmada por TMB | Sí | Probable | Más opciones | Exige implicar a TMB | Mejor solución a largo plazo |

- **Atajos.** Apple permite [ejecutar JavaScript en una página, pero desde el menú Compartir y con límite de tiempo](https://support.apple.com/en-gb/guide/shortcuts/apd218e2187d/ios). Las esperas largas [se cortan al bloquear o a los pocos minutos](https://www.howtogeek.com/fix-the-wait-limit-in-iphone-shortcuts-with-this-simple-trick/).
- **Scriptable.** Puede leer sin CORS y programar notificaciones que [llegan aunque no se esté ejecutando](https://scriptable.app/docs/reference/notification/). No sigue retrasos por sí sola entre dos aperturas. Además habría que guardar la contraseña en ella, algo que la vía recomendada evita.
- **Extensión propia de Safari.** Se distribuye dentro de una app, así que hereda el problema de la firma o de la App Store.
- **Firma gratuita automatizada.** Hay herramientas recientes que [instalan sin ordenador en iOS 27](https://starrank.dev/en/repo/FrizzleM/SideInstaller), pero la firma sigue durando siete días, se renueva con un Atajo y una VPN local, y pide el Apple ID. No es sencillo para compañeros.

## 7. Si no se puede cumplir todo: qué flexibilizar

De menor a mayor concesión, según el resultado en el iPhone:

| Si falla... | Requisito mínimo a flexibilizar | Qué se consigue |
|---|---|---|
| Solo con la pantalla bloqueada | Dejar el iPhone desbloqueado mientras se necesite el Ull | Ventana flotante y avisos con el teléfono en uso |
| «Solo ventana», pero va con sonido | Aceptar que pueda cortar la música | Seguimiento con otras apps |
| El uso de una app auxiliar | Que TMB sirva el script en su dominio | Entrar en Miralín y tocar un botón, sin instalar nada |
| Safari, en cualquier modo | «Sin firma de siete días» o «sin publicar» | App nativa ya escrita, con notificaciones reales |

**Una autorización CORS de TMB para la web de TMB Agent** es un cambio pequeño en su servidor: permitir ese origen y las credenciales. Convertiría la PWA en suficiente, sin Userscripts. Aun así, hay que probar que Safari envía la identificación desde otro dominio.

**La app firmada por TMB** no costaría nada a los usuarios. Apple contempla [exención de cuota para ciertas entidades públicas y educativas](https://developer.apple.com/support/fee-waiver/); TMB tendría que confirmar si cumple los requisitos.

## 8. Límites reales y dificultades resolubles

**Límites de iOS o de la web:**

- Una PWA no puede saltarse CORS. Tampoco con WebAssembly.
- Desde Safari no se pueden enviar notificaciones locales: hace falta una web instalada en la pantalla de inicio.
- La ventana flotante es un vídeo. No admite los tres toques del Ull de Android.
- Cerrar Safari detiene el motor. Si iOS lo cierra por falta de memoria, no hay forma de reactivarlo solo.
- Abrir la ventana exige un toque del usuario en cada activación.

**Dificultades resueltas en el prototipo:**

- La política de seguridad de TMB no impide consultar, dibujar ni emitir el vídeo.
- La identificación caducada se distingue de la falta de cobertura.
- Si la página se recarga, el usuario recibe un aviso al volver a ella.

**Aún por resolver:** si la página real de Miralín se recarga sola, la ventana se cerrará. Solo se sabrá al probarla.

## 9. Qué se ha comprobado

| Prueba | Resultado |
|---|---|
| Reglas JavaScript frente a Java, en WebKit y Chromium | 2.695.098 operaciones de reglas, 684.560 segundos de motor, 58.941 lecturas y 116 avisos: 0 diferencias en ambos |
| Script en página con la política y la identificación de TMB | Todo superado en WebKit y Chromium contra un simulador: solo GET, sin otros dominios, parada ante 401, 403, redirección o página de acceso, reintento ante errores de red, y demostración de 2 minutos con su aviso. En WebKit para Linux la ventana flotante no existe, así que ahí no se ha probado |
| Ventana flotante real en Chromium de escritorio, con la pestaña del motor oculta 60 s | Superado en las tres maneras de funcionar: 7 lecturas, 10,3 s como máximo entre lecturas y pausa máxima de 1,1 s. En ordenador también aguanta «solo sonido», así que no indica cuál hará falta en iPhone |
| Pruebas de la web del repositorio (Node 24) | 143 superadas, 0 fallos |

**Qué no demuestran:** el WebKit de Linux no es Safari de iPhone. No prueban PiP, segundo plano, bloqueo, consumo ni lectura con una cuenta real. La respuesta de Miralín sin identificación se comprobó el 23 de diciembre; no conozco las cabeceras de la página con sesión.

### GitHub Actions de la app nativa

Consultado hoy a las 23:00 aproximadamente:

- [Primera ejecución](https://github.com/roberfernandez/tmb-agent/actions/runs/51436315762): el trabajo del iPhone falló en las pruebas del núcleo en macOS. La compilación para iPhone no llegó a empezar.
- [Segunda ejecución](https://github.com/roberfernandez/tmb-agent/actions/runs/51441902631), con vuestra corrección: GitHub no llegó a asignar un Mac al trabajo del iPhone, por falta de capacidad. No es un fallo del código: basta con volver a lanzarlo.
- En ambas, las pruebas de Linux seguían en marcha en la última consulta, más de una hora después en la primera. Aquí, con el mismo código, terminan sin fallos en menos de dos minutos, con Swift 6.4 en lugar del 6.2 que usa GitHub. No conozco la causa. Conviene cancelarlas y añadir un tiempo máximo al flujo.

La app nativa sigue sin haberse compilado para iPhone.

## 10. Privacidad y normas de TMB

- El servicio y las lecturas se quedan en el iPhone. El servicio se guarda en la dirección abierta en Safari, así que puede quedar en su historial.
- **Punto que ya existe hoy:** `openIPhonePilot` pasa el servicio a la página del piloto detrás de `?`. Esos datos llegan al servidor que aloja la web al abrirla. Conviene cambiarlo a `#` antes de distribuir nada; no lo he tocado.
- El script lee una página para la que el usuario ya tiene acceso, al mismo ritmo que Android. **Conviene pedir a TMB que autorice este uso** en su página corporativa.
- El archivo de prueba y el definitivo contienen el código completo y no descargan nada más.

## 11. Siguiente paso

1. Hacer la prueba A de `GUIA_IPHONE.md`: no usa Miralín ni ninguna cuenta.
2. Si el motor aguanta 15 minutos con otra app delante, hacer la prueba B con Miralín.
3. Solo entonces alojar el script en TMB Agent para instalarlo desde un enlace.

Si falla la prueba A en las tres maneras de funcionar, esta vía queda descartada y se aplica el apartado 7.
