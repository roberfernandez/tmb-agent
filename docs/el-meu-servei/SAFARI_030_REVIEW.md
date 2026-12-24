# Safari Ull 0.3.0: revisión de la entrega

Fecha: 24-12-2026. Estado: candidata revisada localmente, sin integrar ni publicar. Pendiente de pruebas Apple y confirmación expresa de Róber.

## Referencias permanentes

- Repositorio: roberfernandez/tmb-agent.
- Rama fuente comprobada: pilot/ull-safari, 969a2a1ace86f3f418d479e03f6e3f700f1c0a38.
- Esta rama de revisión añade únicamente este documento; no instala ni modifica el motor del piloto.
- Entrega recibida: Código del motor en Safari y parche (1).zip; guía e informe PDF adjuntos conservados entre los archivos del propietario.
- ZIP SHA-256: 7aeb3c1940b6e0fa29983a424c2cb2899c0b343a50876c661ff90199f46232aa.
- Parche SHA-256: ac3a6a25f3109369d8b42b74b714d3a5ccfaeba8aaaa8397c44ac6a085884335.
- src/motor.js SHA-256: 2e88ec2aa3777f17f7637d7ad26e6fae329d22f32910d1201b1371830202a48d.

## Comprobaciones reproducidas

1. El ZIP contiene los JavaScript instalables, fuentes y pruebas; no hacen falta los tres scripts adjuntos por separado. Se inventariaron 73 entradas, 4.503.583 bytes sin comprimir. Se comprobó que la extracción no saliera del directorio de revisión.
2. Clonada desde GitHub la rama fuente indicada y comprobada su coincidencia exacta con la base del parche.
3. git apply --check correcto. Aplicación local en copia aislada correcta; no aplicada a ninguna rama remota del producto.
4. Comparados los 44 archivos entregados fuera de evidencias/parche con el árbol resultante: cero diferentes y cero ausentes.
5. node --test tests/service-*.test.js: 70 pruebas, 70 correctas, cero fallos u omisiones.
6. python3 scripts/ios-pilot/run.py --smoke: Local fixtures OK. Comprueba rutas HTTP locales y políticas de los recursos de prueba; no inicia un simulador Apple.
7. El parche no modifica miralin-corporatiu-iphone-web/src/motor.js ni miralin-corporatiu-android/. Modifica principalmente presentación, recuperación, instalación y herramientas de ensayo.

## Evidencias recibidas, no repetidas aquí

Los JSON de Chromium indican respectivamente 83, 147 y 261 lecturas válidas para 15, 30 y 60 minutos, una sola apertura de ventana y problems/errors vacíos. Los intervalos medianos son 10,1 s; los máximos con fallos simulados, 22,0/22,1/22,1 s. No hay muestras antiguas sin franja roja según sus resúmenes.

Se revisaron los resúmenes y su correspondencia con el informe. No se repitieron estas tres ejecuciones largas ni se obtuvo una prueba independiente de que los registros originales se generaran con estos bytes concretos: los archivos del parche sí coinciden con los del ZIP, lo cual es una comprobación distinta.

## Límites pendientes

- Estas pruebas locales no validan PiP, bloqueo, batería, llamadas, recarga por memoria, Userscripts ni sesión corporativa en un iPhone real.
- No se ejecutó el nuevo workflow macOS; la propia entrega advierte que su primera ejecución puede necesitar ajustes.
- El indicador rojo necesita JavaScript activo. Una suspensión completa puede dejar congelada la última imagen, y un traslado sin tren no siempre tiene un contador visible. El punto de actividad propuesto está pendiente y no se ha añadido.
- La guía presenta el bloqueo de pantalla y la recuperación como primera prueba real. La consulta continua con el teléfono bloqueado no está acreditada.
- El código revisado usa solicitudes a la misma web TMB con la sesión existente; las pruebas de servicio incluyen la transferencia del horario en el fragmento URL. No se ha realizado una auditoría exhaustiva de seguridad ni una sesión real de TMB.

## Próximo paso exacto

Integrar la candidata únicamente en pilot/ull-safari, con la documentación de continuidad correspondiente, y ejecutar Safari iPhone · Ull. La subida inicia motor-15; el lanzamiento manual con campos vacíos programa las seis ramas de ensayo. Revisar especialmente motor-60 y motor-canvis antes de publicar el piloto para un iPhone real. Mantener Android y main fuera de este cambio y registrar por separado resultados técnicos y validación del usuario.
