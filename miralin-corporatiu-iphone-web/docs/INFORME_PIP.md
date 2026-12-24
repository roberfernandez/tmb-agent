# Por qué se cierra la ventana flotante

24 de diciembre de 2026 · Versión 0.2.0, sin validar en iPhone · Datos inventados

## Conclusión

En vuestras pruebas **la ventana no llegó a abrirse**. Safari la dio por pedida, esperó cinco segundos a que iOS la permitiera y canceló la petición. El simulador de iPhone declara que no admite PiP, así que esas pruebas no dicen si funcionará en un iPhone real.

Hay motivos para pensar que puede funcionar: otro proyecto describe la misma técnica en un iPhone real, con la ventana sobre otra app. No demuestra que aguante un turno.

Corrige una suposición nuestra: `webkitPresentationMode = picture-in-picture` significa «pedida», no «abierta». La confirmación es el evento `enterpictureinpicture`, que **no aparece en ninguno de los cuatro cierres registrados**.

## Demostrado, probable y pendiente

| Afirmación | Estado | Evidencia |
|---|---|---|
| WebKit cancela a los 5 s una apertura que iOS no permite | Demostrado en el código | [`startPictureInPictureTimeInterval = 5.0`](https://github.com/WebKit/WebKit/blob/WebKit-7624.2.5.18.2/Source/WebCore/platform/ios/VideoPresentationInterfaceAVKitLegacy.mm) |
| Safari cambia el modo antes de que exista la ventana | Demostrado en el código | [`HTMLVideoElement.cpp`](https://github.com/WebKit/WebKit/blob/WebKit-7624.2.5.18.2/Source/WebCore/html/HTMLVideoElement.cpp) |
| Vuestros cuatro cierres siguen esa secuencia, sin entrada confirmada | Demostrado en los registros | Ejecuciones de [1c8ce12](https://github.com/roberfernandez/tmb-agent/actions/runs/51517713267), [25df1be](https://github.com/roberfernandez/tmb-agent/actions/runs/51542340977) y [la número 10](https://github.com/roberfernandez/tmb-agent/actions/runs/51546399851), que tiene dos |
| El simulador de iPhone usado declara que no admite PiP | Demostrado en los registros | `pictureInPictureEnabled` siempre falso |
| Los 5 s de los registros son ese temporizador | Muy probable | Coinciden secuencia y duración; falta verlo en el registro del sistema |
| El caso de 61 s es la misma cancelación, iniciada tarde | Probable | Ver «Cinco segundos o un minuto» |
| El canvas funciona en PiP en un iPhone real | Probable | Prueba manual ajena, sin duración larga |
| XCUITest cierra la ventana | Sin demostrar | Sus consultas coinciden, pero también con el temporizador |
| PiP aguanta horas en iPhone con consultas cada 10 s | Pendiente | Solo un iPhone puede decirlo |
| Batería, llamadas, música y bajo consumo | Pendiente | Solo un iPhone puede decirlo |

La etiqueta de WebKit consultada corresponde a la época de iOS 26; no he podido confirmar que sea exactamente la de iOS 26.5. El temporizador es igual en la versión de desarrollo actual.

## Cinco segundos o un minuto

- **Cinco segundos.** Las dos ejecuciones cortas del canvas duraron 5,69 y 5,89 s según el reloj del vídeo: cinco segundos más la preparación. El MP4 de control hizo lo mismo, así que el canvas no es la causa en ese entorno.
- **Un minuto.** Tras el toque, XCUITest esperó unos 55 s a que Safari quedara inactivo. El cierre llegó 5,4 s después de esa espera, el mismo desfase que en los otros tres (5,41–5,48 s). Lo más probable es que Safari empezara tarde la cuenta. El JavaScript siguió funcionando mientras tanto.

**Un caso no encaja.** En [una ejecución anterior](https://github.com/roberfernandez/tmb-agent/actions/runs/51499550777), un MP4 en pausa siguió en modo PiP al menos 13,4 s, hasta el final del registro. La captura no muestra ninguna ventana. Puede ser otro retraso, pero no lo sé.

**Los 90 s en segundo plano no eran PiP.** Las nueve consultas de esa prueba se hicieron con el modo ya en `inline`.

## Causas, por orden de evidencia

1. **Simulador de iPhone sin PiP, más el temporizador de WebKit.** Explica los cuatro cierres.
2. **Error nuestro de interpretación.** Motor y pruebas daban por abierta una ventana solo pedida.
3. **Vídeo no preparado.** En un iPhone real podría provocar la misma cancelación. En vuestros registros el vídeo del motor estaba listo antes del toque.
4. **XCUITest.** Posible, no demostrado. La nueva matriz compara el mismo caso con y sin consultas.
5. **Falta de audio, opacidad, posición o Shadow DOM.** Sin indicios. El MP4, fuera de ese diseño, falló igual. Quedan como casos separados.
6. **Código del motor.** Descartado: solo pide cerrar al detener el seguimiento.
7. **Ahorro de energía.** Sin indicios en el simulador; pendiente en iPhone.

## Vuestras seis preguntas sobre el simulador

1. **¿Es fiable?** El de iPhone, no para PiP. El de iPad sirve para comprobar el camino canvas → PiP. Ninguno valida duración, batería ni suspensión.
2. **¿Puede funcionar en un iPhone aunque falle ahí?** Sí. Es compatible con toda la evidencia, pero no está demostrado con nuestro motor.
3. **¿Hay casos parecidos?** Sí: [desarrolladores](https://stackoverflow.com/questions/68939003/is-picture-in-picture-possible-on-ios-simulator) y [otro proyecto](https://github.com/tophatch/swift-pwa/blob/main/docs/ios-setup.md) indican que falta en el simulador de iPhone. Apple pide consultar [si el dispositivo lo admite](https://developer.apple.com/documentation/avkit/avpictureinpicturecontroller/ispictureinpicturesupported%28%29). No he encontrado una página de Apple que lo diga expresamente del simulador.
4. **¿Qué más puede hacer GitHub Actions?** La matriz de iPad que entrego: diez casos y el motor real, hasta 60 minutos.
5. **¿Cómo distinguir quién cierra?**

| Origen | Señal |
|---|---|
| WebKit cancela el inicio | Modo PiP → `inline` a los ~5 s, sin `enterpictureinpicture` |
| Nuestro JavaScript | El motor anota «causa: motor» |
| Simulador | `pictureInPictureEnabled` falso; el MP4 de control falla igual |
| XCUITest | Falla con consultas y no sin ellas, repetido varias veces |
| iOS o el usuario | Hubo entrada confirmada y cierre posterior; el registro del sistema ayuda a separar ambos |

6. **¿Qué registrar?** Entrada confirmada, API usada, visibilidad, foco, pausas, avance del vídeo, compatibilidad y el registro de WebKit, AVKit y PiP. Ya está incluido.

**Salir de Safari enseguida:** tiene su propio caso (`canvas-surt-ja`). No habría arreglado estos cierres, porque no había ventana que mantener.

## Qué cambia en la versión 0.2.0

- **Compatibilidad real.** Se comprueba en cada toque. Si el dispositivo no admite PiP, lo dice y no pide una ventana ficticia.
- **Apertura.** El vídeo se prepara antes. En el toque se pide primero la ventana y luego la reproducción, sin esperas. Si falla, el siguiente intento usa la otra API.
- **Estados.** Pedida, abierta y cerrada son distintos. Cada cierre anota duración y causa.
- **Sin reaperturas ocultas.** Safari exige un toque; aparece el botón y el seguimiento continúa.
- **Reanudación.** Si iOS pausa el vídeo, el motor intenta reanudarlo como máximo una vez por segundo.
- **Reloj en un Worker.** Reduce el frenado de páginas ocultas. Con la política de seguridad de TMB, en las pruebas quedó bloqueado y se usó el temporizador normal. Falta ver qué ocurre dentro de Userscripts.
- **Menos trabajo.** Dos dibujos por segundo en vez de cuatro o más. No he medido batería.
- **Vídeo visible por completo.** Está detrás del canvas, sin la opacidad del 2 %.
- **Música.** «Només finestra» ya no mantiene audio continuo.
- **Datos antiguos.** El Ull siempre muestra la hora de la lectura. A los 25 s aparece una franja roja «DADES DE LES…».

`motor.js`, donde están las reglas de Android, no cambia. La hora y la franja roja son añadidos visuales de iPhone.

**Límite que sigue ahí:** si iOS congela la página entera, la franja roja tampoco puede dibujarse. Queda visible la hora de la última lectura. Por eso la persona debe mirar esa hora.

## Alternativas estudiadas

| Opción | Valoración |
|---|---|
| Canvas en directo | **Elegida.** La más sencilla y con antecedentes en iPhone |
| H.264 local + ManagedMediaSource | **Prototipo.** Más trabajo, pero abre una vía para que la imagen caduque sola |
| MediaRecorder | Descartada: trozos con retraso y sin control del futuro |
| WebRTC en bucle local | Descartada: codifica y descodifica sin parar y vuelve a ser un MediaStream |
| MP4 fijo | Solo control: no puede mostrar datos nuevos |

**El prototipo de caducidad.** Con cada lectura fabrica los 25 s siguientes y una cola de fotogramas «DADES CADUCADES». La idea es que el vídeo avise aunque el JavaScript se pare.

Con el JavaScript bloqueado 32 s, en Chromium la imagen caducó sola y se recuperó después. En WebKit de escritorio no: solo cambió cuando el JavaScript volvió a funcionar. En una prueba más corta, de 9 s, sí caducó. El resultado depende de cuántos fotogramas haya adelantado el navegador.

Por eso queda en el laboratorio y no en el motor. Falta saber si iOS sigue alimentando el vídeo cuando suspende Safari.

## Qué hacen otros proyectos

- **[ToTools](https://totools.app/en/guides/daily-info/floating-clock-browser-differences):** reloj con canvas en un iPhone con iOS 18.7.10; la ventana siguió sobre otra app y los segundos avanzaban. Vio una pausa de 17,5 s sin explicar. En Mac, un Worker corrigió el frenado. Hemos adoptado esa idea, con el límite que impone TMB.
- **[BariStore](https://github.com/barismd/BariStore/blob/main/docs/pairing.md):** 8 fotogramas por segundo, primero ventana y después reproducción, y reanudación si iOS pausa. Funciona en una vista web de otra app, no en Safari. Hemos adoptado las tres cosas.
- **[t3code](https://github.com/pingdotgg/t3code/pull/17731):** vídeo listo antes del toque y ninguna espera dentro. También adoptado.
- **[LazyHaru](https://lazyharu.com/en/ios-safari-web-pip/):** combina las API estándar y de WebKit.
- **En contra:** un ingeniero de WebKit indicó en 2021 que [MediaStream no se admitía en PiP](https://github.com/w3c/picture-in-picture/issues/206). El código actual ya lo admite.

## Qué se ha probado

| Prueba, siempre en ordenador | Resultado |
|---|---|
| Pruebas `service-*` del repositorio, con 5 nuevas | 64 de 64 |
| Estados de la ventana con un Safari simulado, en WebKit y Chromium | 11 de 11 en cada uno |
| Motor con la política de seguridad de TMB, en WebKit y Chromium | 23 de 23 en cada uno; consultas cada 10,0–10,2 s |
| Ventana real en Chromium con la pestaña oculta, 90 s | 10 lecturas; intervalo máximo 10,2 s |
| Comparación con el motor Java de Android | 0 diferencias en 58.941 lecturas, en WebKit |
| Analizador nuevo sobre vuestros registros | Los cuatro cierres salen como inicio cancelado |
| Nueva matriz con simuladores ficticios | Completa tres casos; comprueba el guion, no iOS |

**No se ha podido ejecutar aquí** nada de macOS: ni el proyecto de Xcode, ni la prueba Swift, ni los simuladores. La primera ejecución en Actions puede necesitar algún ajuste.

## Cuándo dejar el simulador

**Ahora, para la pregunta principal.** Repetir el simulador de iPhone no aportará nada sobre PiP. La matriz de iPad es útil, pero no hace falta esperar a ella.

La primera prueba en iPhone dura unos 20 minutos y no usa Miralín ni contraseñas. Está en la guía. La decisión sería:

| Resultado en iPhone | Siguiente paso |
|---|---|
| Canvas abre y sigue 15 min | Probar el motor y después un turno |
| Canvas falla y H.264 funciona | Pasar el motor a H.264 |
| Fallan los dos y MP4 funciona | El problema es el vídeo generado; revisar el registro |
| Falla también MP4 | Revisar iOS, su ajuste de PiP o Userscripts antes de tocar código |
| Abre, pero las lecturas se paran | PiP no basta; comparar con «Finestra i so silenciós» |

Con el iPhone bloqueado, el código de WebKit no protege el vídeo en PiP. Ahí solo podría ayudar el sonido.
