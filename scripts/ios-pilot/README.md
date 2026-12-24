# Safari en los simuladores

Desde la raíz: `python3 scripts/ios-pilot/run.py --smoke` prueba las rutas locales en cualquier sistema. Sin `--smoke` hace falta macOS con Xcode. Solo usa datos inventados y un servidor en 127.0.0.1.

- iPhone simulado: comprueba consultas cada 10 s y el aviso de que PiP no está disponible. No puede validar PiP.
- iPad simulado: compara diez casos del laboratorio, cambiando una variable cada vez, y después el motor real.
- XCUITest solo toca el botón. Salir de Safari, volver y hacer capturas se hace con `simctl`. El caso `canvas-consultes` añade consultas a propósito para medir si influyen.
- `--only canvas,buffer` limita los casos; `ipad` e `iphone` eligen el motor real. `--minutes 30` alarga la prueba del motor en iPad.

Cada carpeta de `ios-results` contiene `events.jsonl`, `system.log` (WebKit, AVKit y PiP), `xcuitest.log`, capturas y `result.json`. `analitza.py` explica los resultados posibles. El campo `system` muestra qué registró Apple alrededor del cierre.

El script se carga como JavaScript normal, no con Userscripts. Bloqueo de pantalla, llamadas, batería y PiP en iPhone requieren un iPhone real.

## Pruebas largas con el motor real

`jornada.mjs` inventa un servicio comprimido con trenes, relevos, avisos y final, y el servidor local provoca averías de 45 s cada 4 min: corte, HTTP 500 y respuesta lenta. El motor lee por HTTP real cada 10 s.

| Caso | Qué hace |
|---|---|
| `motor-canvis` | 12 min cambiando de aplicación cada 12 s |
| `motor-15`, `motor-30`, `motor-60` | jornada completa fuera de Safari |
| `canvas-llarg`, `buffer-llarg` | laboratorio, 15 min cada uno |
| `llargs` | todas las anteriores |

Cada minuto se hacen dos capturas separadas 3 s para comprobar que la imagen se mueve. El campo `problems` de `result.json` dice qué condición no se cumple; vacío es correcto. «Fuera de Safari» se mide con la pérdida de foco, porque `document.hidden` sigue en false con PiP activo.

En cada push del piloto se ejecuta `motor-15`. Desde Actions › Run workflow, con los campos vacíos, se ejecuta el conjunto completo en seis trabajos paralelos.
