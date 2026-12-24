# Guía de prueba en un iPhone real

Versión 0.2.0, sin validar. Requiere iOS 17.4 o posterior. Sin ordenador ni pagos.

## Preparación, una sola vez

1. Instala [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887), gratuita, y ábrela una vez.
2. Con la app Archivos, guarda en su carpeta `laboratori-iphone.user.js` y `el-meu-servei-prova.user.js`. Deben terminar en `.user.js`.
3. En Ajustes › Apps › Safari › Extensiones, activa Userscripts.
4. Desactiva el modo de bajo consumo.
5. Anota modelo, versión de iOS y batería.

Los nombres de los menús pueden variar según la versión.

## Prueba 1: laboratorio, 20 minutos

No consulta Miralín ni pide contraseñas.

1. Abre `https://example.org` en Safari y permite Userscripts solo para ese sitio. Recarga.
2. Debe aparecer «Laboratori de finestra flotant». Si pone que el dispositivo no admite la ventana, copia el registro y para.
3. En «Vídeo», elige el caso de la tabla. Espera a que ponga «Preparat».
4. Toca «Obre la finestra». Debe poner «Finestra OBERTA».
5. Sal a la pantalla de inicio y abre otra app durante el tiempo indicado.
6. Vuelve, toca «Copia el registre» y pégalo en una nota con el nombre del caso.
7. Toca «Tanca la finestra» y cambia de caso.

| Caso | Vídeo | Espera antes de salir | Tiempo fuera |
|---|---|---|---|
| L1 | Fitxer MP4 de control | 10 s | 1 min |
| L2 | Canvas en directe | 10 s | 5 min |
| L3 | Canvas en directe | Ninguna | 1 min |
| L4 | Vídeo H.264 | 10 s | 5 min |

**Mira la ventana:** en L2 y L4, la hora de «lectura» debe cambiar cada 10 segundos. Si se queda quieta, anota la hora real y si aparece «DADES CADUCADES».

Si L2 falla, repítelo con «Manera d'obrir: Estàndard» y después con «Amb pista d'àudio silenciosa».

## Prueba 2: motor con demostración

Solo si L2 ha ido bien.

1. Abre `https://example.com`, permite Userscripts para ese sitio y recarga.
2. En «Proves i registre», elige la manera y toca «Demostració amb dades inventades».
3. Sal de Safari. Al volver, toca «Copia el registre».

| Caso | Manera | Situación | Duración |
|---|---|---|---|
| M1 | Només finestra | Otra app delante | 15 min |
| M2 | Finestra i so silenciós | Otra app delante | 15 min |
| M3 | Només finestra | Música sonando | 5 min |
| M4 | La mejor de M1 y M2 | Llamada recibida | 5 min |
| M5 | La mejor de M1 y M2 | Bajo consumo | 15 min |
| M6 | Finestra i so silenciós | iPhone bloqueado | 10 min |

La demostración dura algo más de media hora.

| Dato del registro | Bien | Mal |
|---|---|---|
| Entre lectures | Menos de 13 s | Más de 25 s |
| Finestra flotant | «oberta en … ms» | «cancel·lada … sense arribar a obrir-se» |
| Causa del cierre | motor, al detenerlo tú | usuari o iOS, sin haberla cerrado tú |

## Prueba 3: Miralín real

Solo si M1 o M2 ha ido bien. La hace una persona autorizada, desde su red habitual.

1. Guarda `el-meu-servei.user.js` en la carpeta de Userscripts.
2. Abre `https://aplicacions.tmb.cat/miralin/routes/4/stops/413` e identifícate en la ventana de TMB. No escribas la contraseña en ningún otro sitio.
3. Permite Userscripts para ese sitio y recarga.
4. Sigue un tren a mano y compáralo con Miralín durante 5 minutos.
5. Repite M1 durante una hora. Si va bien, prueba un turno completo.

Anota si Safari vuelve a pedir la contraseña y la batería gastada.

## Durante el uso

- **Mira la hora de la lectura**, abajo a la izquierda. Si es antigua, no te fíes de los datos.
- Una franja roja indica que la última lectura tiene más de 25 segundos.
- No cierres la pestaña de Miralín.
- Si se cierra la ventana, vuelve a Safari y toca «Torna a mostrar la finestra».

## Qué enviarme

Los registros copiados, modelo, versión de iOS, batería y, si puedes, una grabación de pantalla de L2. Los registros no contienen contraseñas, el servicio ni números de tren reales.
