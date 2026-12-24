# Motor de «El meu servei» en Safari para iPhone

Prototipo 0.2.0, sin validar en iPhone. Diagnóstico de PiP en `docs/INFORME_PIP.md`; informe inicial en `docs/INFORME.md`; pruebas en `docs/GUIA_IPHONE.md`.

- `src/motor.js`: reglas del motor. `src/ull.js`: lectura, Ull, ventana, sonido y registro.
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
P=../miralin-corporatiu-ios/paritat-java/out
python3 proves/paritat.py $P $P/motor webkit
```

La última necesita las salidas de Java, que se generan con el banco `../miralin-corporatiu-ios/paritat-java` y no se incluyen por tamaño.
