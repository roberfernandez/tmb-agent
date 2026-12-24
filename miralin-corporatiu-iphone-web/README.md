# Motor de «El meu servei» en Safari para iPhone

Prototipo 0.3.0, sin validar en iPhone. Resultados de iPad y versión 0.3.0 en `docs/INFORME_030.md`; diagnóstico de PiP en `docs/INFORME_PIP.md`; informe inicial en `docs/INFORME.md`; pruebas en `docs/GUIA_IPHONE.md`.

- `src/motor.js`: reglas del motor. `src/ull.js`: lectura, Ull, ventana, sonido y registro.
- `VERSIO`: única cifra que hay que cambiar en el código; `construeix.mjs` la pone en el script y en los datos de actualización. La página `public/proves/servei/iphone/index.html` lleva la suya y un test comprueba que coincidan.
- `sortida/`: archivos listos para usar, generados con `node construeix.mjs`.

## Repetir las pruebas

Requieren Python con `playwright` (WebKit y Chromium) y `websockets`.

```
node construeix.mjs
python3 proves/estats.py webkit
python3 proves/laboratori.py webkit
python3 proves/integracio.py webkit
python3 proves/integracio.py chromium
xvfb-run -a python3 proves/finestra.py 60
xvfb-run -a -s "-screen 0 1280x900x24" python3 proves/jornada.py 15   # a tiempo real; también 30 y 60
P=../miralin-corporatiu-ios/paritat-java/out
python3 proves/paritat.py $P $P/motor webkit
```

La última necesita las salidas de Java, que se generan con el banco `../miralin-corporatiu-ios/paritat-java` y no se incluyen por tamaño.
