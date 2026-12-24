# Resultados de iPad y versión 0.3.0

24 de diciembre de 2026. Base: rama `pilot/ull-safari`, commit `969a2a1`, y la [ejecución 51561009478](https://github.com/roberfernandez/tmb-agent/actions/runs/51561009478).

## Conclusión

- **Canvas sin audio pasa a ser la opción por defecto.** Los diez casos se mantuvieron abiertos y Canvas fue más regular que H.264.
- **La versión 0.3.0 convierte el laboratorio en una prueba de jornada**: motor real, consultas HTTP reales cada 10 s, averías, relevos, avisos y final de servicio.
- **El mayor riesgo pendiente ya no es la ventana, sino el bloqueo automático de la pantalla.** El simulador no puede resolverlo. Es la primera prueba de la guía y dura 10 minutos.
- No he podido ejecutar iPad ni iPhone aquí. Las jornadas de 15, 30 y 60 minutos las he hecho en Chromium sobre Linux; las de iPad están preparadas para vuestro GitHub Actions.

## Demostrado, probable y pendiente

| | Qué | Prueba |
|---|---|---|
| Demostrado | Canvas en PiP sigue dibujando y leyendo fuera de Safari en iPadOS 26.5 simulado, unos 45 s por caso | `events.jsonl` y capturas del ZIP |
| Demostrado | El motor completo aguanta 60 min de averías y cambios de servicio | Chromium en Linux, ver más abajo |
| Probable | Se comporta igual en iPad simulado durante una hora | Pendiente de lanzar `motor-60` |
| Probable | Funciona en iPhone mientras la pantalla siga encendida | Misma técnica [observada en un iPhone real](https://totools.app/en/guides/daily-info/floating-clock-browser-differences), en una prueba corta |
| Pendiente | Pantalla, memoria, batería, llamadas, sesión de TMB y horas seguidas | Solo un iPhone real |

## Vuestras preguntas

### Qué dicen los diez resultados

- Hubo una sola apertura por caso, sin cierres ni errores.
- La ventana tardó entre 1,4 y 3,8 s en abrirse tras el toque. El campo `openingMs` del informe anterior no era fiable, porque los eventos podían llegar desordenados. Corregido.
- Canvas fuera de Safari: pausa máxima del temporizador de unos 0,5 s y casi 2 imágenes por segundo, que son las que dibujamos.
- H.264: una parada de 0,3 a 0,5 s en casi cada renovación y una congelación de unos 10 s.
- Las consultas de XCUITest no cerraron la ventana.
- La API estándar, el audio, el canvas fuera del documento y el Shadow DOM no aportaron ninguna ventaja visible.
- Ajustes tardó 6 s o más en llegar al frente. El tiempo real fuera de Safari fue menor que el nominal.

**Límite importante:** esa ejecución no probó el motor completo ni las consultas HTTP reales, y cada caso duró menos de dos minutos.

### ¿Se puede descartar que el fallo inicial fuera de nuestro Canvas?

Se puede descartar una incompatibilidad básica: el mismo Canvas funciona en iPad, y en el iPhone simulado falló también el MP4. La explicación más sólida sigue siendo que el [simulador de iPhone no admite PiP](https://stackoverflow.com/questions/68939003/is-picture-in-picture-possible-on-ios-simulator).

«Definitivamente» no. Un iPhone real puede mostrar fallos de Canvas que el iPad simulado no enseña, por ejemplo por memoria.

### ¿Por qué `document.hidden` sigue en false?

Sí, es por la ventana PiP. WebKit considera visible la página mientras muestra vídeo en PiP: `isActiveViewVisible()` devuelve verdadero en ese caso ([código de WebKit](https://github.com/WebKit/WebKit/blob/WebKit-7624.2.5.18.2/Source/WebKit/UIProcess/ios/PageClientImplIOS.mm)).

Nos conviene, porque evita el freno habitual de las páginas ocultas. También significa que, si PiP se cierra, esa protección desaparece. Las pruebas miden ahora «fuera de Safari» con la pérdida de foco.

### Arquitectura recomendada

Canvas visible en el documento, `captureStream`, API de presentación de WebKit y sin audio. La API estándar queda como reserva automática. H.264 se conserva solo en el laboratorio, por si Canvas fallara en un iPhone real.

### ¿Sin audio de mantenimiento?

Sí. Los casos sin audio fueron estables y así no hay motivo para interrumpir la música. El sonido queda como opción manual, apagada.

Hay una contrapartida: WebKit [permite que la pantalla se apague](https://github.com/WebKit/WebKit/blob/WebKit-7624.2.5.18.2/Source/WebCore/html/HTMLMediaElement.cpp) cuando el vídeo no tiene audio. No sé si iOS mantiene la pantalla encendida por la propia ventana PiP. Si se apaga, el remedio sería Bloqueo automático en «Nunca», no volver al audio.

El aviso sonoro del tren es aparte y puede afectar brevemente a la música. Hay que comprobarlo.

### iPad simulado frente a iPhone real

| Aspecto | Simulador | iPhone real |
|---|---|---|
| Memoria | La del Mac | iOS puede cerrar Safari o recargar la pestaña |
| Pantalla y bloqueo | No se apaga sola | Puede apagarse; bloqueado, Safari se suspende |
| Batería, calor, bajo consumo | No existen | Pueden frenar el motor |
| Llamadas, cámara, otros vídeos | No representativo | Pueden ocupar o cerrar PiP |
| Extensión | Script cargado directamente | Userscripts, con permisos por web |
| Miralín | Servidor local | Sesión y red de TMB |

### ¿Varias horas?

Veo **posible** un turno con la pantalla encendida, y **poco realista** un turno entero sin ninguna interrupción. No doy un porcentaje, porque no hay ni una prueba larga en iPhone.

- A favor: no hay cierre por tiempo conocido en el código revisado, el trabajo es ligero y las consultas mantienen el ritmo.
- En contra: bloqueo de pantalla, memoria y otros vídeos.
- Con el iPhone bloqueado no debe esperarse seguimiento continuo.
- Por eso la 0.3.0 se centra en recuperarse y en no engañar, más que en prometer que nunca se corta.

## Novedades de la 0.3.0

- Modo por defecto sin audio. Recuerda la opción elegida.
- **Si Safari recarga la página, las consultas se reanudan solas.** La ventana necesita un toque, porque iOS lo exige.
- Vigilante de imagen: si el vídeo lleva más de 5 s parado, lo vuelve a poner en marcha y lo anota.
- El registro sobrevive a una recarga y muestra versión y pausas fuera de Safari.
- Las horas se muestran siempre en hora de Madrid, aunque el teléfono tenga otra zona. Lo detectó la prueba larga: horarios y reloj no coincidían.
- Opción para que no se apague la pantalla con Safari delante, apagada de inicio. Con otra aplicación delante probablemente no sirve.

Las reglas de `motor.js`, que replican Android, no cambian.

**Límite que no se puede programar:** si iOS suspende Safari, queda la última imagen y la franja roja no puede dibujarse. La señal es que los segundos desde la última lectura dejan de correr. En un traslado sin tren asignado no hay ningún número en marcha, igual que en Android, y ahí no se podría distinguir. Si queréis, puedo añadir un pequeño punto que parpadee; no lo he hecho porque cambia el diseño.

## Instalación con un botón

1. El compañero instala Userscripts y le da permiso, una vez.
2. Toca «Instal·la el motor» en la página de El meu servei y confirma. Sin descargar ni copiar archivos.
3. La página detecta si el motor está instalado y si hay versión nueva.
4. Cada día: «Activa el motor» en El meu servei y «Activa l'Ull» en Miralín.

Userscripts [muestra la petición de instalación](https://github.com/quoid/userscripts/blob/main/README.md) al abrir una dirección terminada en `.user.js`, pero [no actualiza solo](https://github.com/quoid/userscripts/issues/181). Por eso, cada versión nueva pide tocar el botón y confirmar.

He descartado que el script descargue su código en cada uso. Evitaría ese toque, pero ejecutaría código remoto dentro de la sesión corporativa.

El botón necesita que publiquéis la página con estos archivos; yo no he publicado nada. Está probado en la página, no con Userscripts en un iPhone.

## Pruebas realizadas

### Jornadas a tiempo real

Motor de la 0.3.0, consultas HTTP a un servidor local y ventana flotante real de Chromium, con otra pestaña delante. **No es Safari ni iOS.**

| | 15 min | 30 min | 60 min |
|---|---|---|---|
| Ventana abierta | 16 min 3 s, una apertura | 30 min 5 s, una apertura | 60 min 33 s, una apertura |
| Lecturas correctas | 83 | 147 | 261 |
| Intervalo habitual entre consultas | 10,1 s | 10,1 s | 10,1 s |
| Intervalo máximo, con averías | 22,0 s | 22,1 s | 22,1 s |
| Trenes conducidos | 405 | 405, 408 | 405, 408, 411, 402 |
| Muestras con datos antiguos | 37 | 104 | 176 |
| De ellas, sin franja roja | 0 | 0 | 0 |
| Vídeo parado o recargas | 0 | 0 | 0 |
| Final de servicio | Solo, sin más consultas | Solo, sin más consultas | Solo, sin más consultas |

- Las averías duran 45 s y se repiten cada 4 min: corte de conexión, error 500 y respuesta lenta.
- El intervalo de 22 s es una respuesta lenta: 12 s de espera máxima y 10 s hasta la siguiente consulta.
- Cada minuto comparé dos capturas separadas 3 s. La imagen cambió siempre que había un contador en marcha. En la de 60 min, 8 parejas quietas correspondían a traslado sin tren o a un tren aún sin primera lectura.
- Tras cada traslado, el tren y la estación cambiaron según el horario.

Estas pruebas también corrigieron las propias herramientas. La más importante: el observador dejaba de registrar a los 4 minutos por un límite del navegador. Podría haber estropeado las pruebas largas en iPad.

### Resto

| Prueba | Resultado |
|---|---|
| Tests de El meu servei, con 6 nuevos | 70 correctos |
| Reglas frente al motor Java de Android, en WebKit | Sin diferencias en 2,7 millones de operaciones y 58.941 lecturas |
| Integración con la política de seguridad de TMB | WebKit y Chromium, sin fallos |
| Recarga de la página | Las consultas se reanudan solas; si se detuvo a mano, no |
| Página de instalación | Detecta sin motor, motor antiguo y motor actual |
| Laboratorio en WebKit | Correcto. La caducidad autónoma de H.264 no se consigue |
| Ejecución en macOS, iPad o iPhone | **No realizada** |

## Cómo lanzar las pruebas de iPad

1. Aplicad el parche en `pilot/ull-safari`. Al subirlo se ejecuta la jornada de 15 minutos.
2. En Actions, abrid «Safari iPhone · Ull» y tocad «Run workflow» con los campos vacíos. Lanza el conjunto completo en seis trabajos: 15, 30 y 60 min, cambios de aplicación, Canvas y H.264 largos y los casos anteriores.
3. El resumen dice qué condición falla en cada caso. Las capturas del ojo sobre otras aplicaciones quedan en los archivos de la ejecución.

La parte de macOS solo la he comprobado con herramientas de Apple simuladas, así que la primera ejecución podría necesitar algún ajuste.

## Siguiente paso

1. Lanzar el conjunto de iPad y revisarlo.
2. Si `motor-60` y `motor-canvis` cumplen, publicar la página del piloto e ir al iPhone real.
3. En el iPhone, empezar por los 5 minutos sin tocar la pantalla. Ese dato decide si la solución sirve para un turno.

La 0.3.0 no está validada hasta superar el iPhone real y tener vuestra aprobación expresa.
