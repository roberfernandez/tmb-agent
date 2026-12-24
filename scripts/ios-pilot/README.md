# Safari en el simulador iOS

Desde la raíz, ejecuta `python3 scripts/ios-pilot/run.py --smoke` para probar las rutas locales. En macOS con Xcode y un simulador iPhone disponible, omite `--smoke` para ejecutar la prueba completa. GitHub Actions la inicia al subir estos cambios a pilot/ull-safari. No necesita firma ni cuenta TMB.

El servidor escucha solo en 127.0.0.1. Safari abre el piloto con un tren inventado. Se comprueba el destino del enlace sin visitarlo. La página local carga el script como JavaScript normal y pulsa el botón por código. No se instala Userscripts ni se comprueba la autenticación real. Se exigen tres lecturas correctas y al menos dos intervalos de 8 a 15 segundos en primer plano.

El artefacto ull-safari-diagnostics incluye los registros y las capturas disponibles. En result.json revisa los intervalos, las peticiones mientras se muestran Ajustes y las posteriores al regreso. Si hiddenObserved es falso, confirma el cambio de aplicación en las capturas. Un valor falso de pipObserved no descarta PiP con un toque real. La pantalla bloqueada, el audio, las extensiones y el consumo de batería requieren un dispositivo físico.
