# Safari en los simuladores

Desde la raíz: `python3 scripts/ios-pilot/run.py --smoke` prueba las rutas locales en cualquier sistema. Sin `--smoke` hace falta macOS con Xcode. Solo usa datos inventados y un servidor en 127.0.0.1.

- iPhone simulado: comprueba consultas cada 10 s y el aviso de que PiP no está disponible. No puede validar PiP.
- iPad simulado: compara diez casos del laboratorio, cambiando una variable cada vez, y después el motor real.
- XCUITest solo toca el botón. Salir de Safari, volver y hacer capturas se hace con `simctl`. El caso `canvas-consultes` añade consultas a propósito para medir si influyen.
- `--only canvas,buffer` limita los casos; `ipad` e `iphone` eligen el motor real. `--minutes 30` alarga la prueba del motor en iPad.

Cada carpeta de `ios-results` contiene `events.jsonl`, `system.log` (WebKit, AVKit y PiP), `xcuitest.log`, capturas y `result.json`. `analitza.py` explica los resultados posibles. El campo `system` muestra qué registró Apple alrededor del cierre.

El script se carga como JavaScript normal, no con Userscripts. Bloqueo de pantalla, llamadas, batería y PiP en iPhone requieren un iPhone real.

En cada push del piloto se ejecutan los diez casos de iPad (--only labs). Los casos de motor completo se reservan para la ejecución manual.
