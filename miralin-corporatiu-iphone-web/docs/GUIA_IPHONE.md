# Guía de prueba en un iPhone real

Versión 0.3.0, sin validar. Requiere iOS 17.4 o posterior. Sin ordenador ni pagos.

La instalación con botón funciona cuando la página del piloto con la 0.3.0 esté publicada. Hasta entonces, guarda `el-meu-servei.user.js` en la carpeta de Userscripts con la app Archivos.

## Instalación, una sola vez

1. Instala [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887), gratuita, y ábrela una vez.
2. En Ajustes › Apps › Safari › Extensiones, activa Userscripts y permítela para `roberfernandez.github.io` y `aplicacions.tmb.cat`.
3. En Safari, desde El meu servei, abre la página del motor para iPhone y toca «Instal·la el motor per a iPhone».
4. Confirma la instalación. Si la petición no sale sola, abre Userscripts desde el menú de la página de Safari.
5. Vuelve a la página y toca «Ja l'he instal·lat, comprova-ho». Debe poner «Motor 0.3.0 a punt».

Los nombres de los menús pueden variar según la versión. No hace falta copiar archivos.

## Uso diario

1. En El meu servei, elige tu servicio o un tren y toca «Activa el motor».
2. Se abre Miralín. Identifícate solo en la ventana de TMB, si la pide.
3. Toca «Activa l'Ull» y cambia de aplicación.

Ese último toque es obligatorio: iOS no deja abrir la ventana sin él.

- **Mira la hora de la lectura**, abajo a la izquierda. Si es antigua, no te fíes de los datos.
- Una franja roja indica que la última lectura tiene más de 25 segundos.
- No cierres la pestaña de Miralín.
- Si se cierra la ventana, vuelve a Safari y toca «Torna a mostrar la finestra».
- **Con un tren en seguimiento, los segundos desde la última lectura siempre corren.** Si se quedan quietos, Safari se ha parado: vuelve a Safari. En ese estado la franja roja no puede aparecer.
- En un traslado sin tren asignado no hay ningún número en marcha. Es normal, igual que en Android.

## Prueba 1: la pantalla, 10 minutos

Es la primera porque puede limitar todo lo demás. No usa Miralín.

1. Anota modelo, versión de iOS, batería y el valor de Ajustes › Pantalla y brillo › Bloqueo automático. Desactiva el bajo consumo.
2. Abre `https://example.com` en Safari, permite Userscripts para ese sitio y recarga.
3. En «Proves i registre», toca «Demostració amb dades inventades».
4. Sal a la pantalla de inicio y **no toques el iPhone durante 5 minutos**.
5. Anota si la pantalla se apaga y al cabo de cuánto.

Si se apaga, repite con Bloqueo automático en «Nunca». Gasta más batería y deja el iPhone desbloqueado, así que devuélvelo a su valor al terminar.

## Prueba 2: uso normal, 30 minutos

1. Repite la demostración y usa otras aplicaciones con normalidad. Cambia a menudo.
2. Pon música unos minutos: no debe pararse.
3. Haz una llamada corta y mira si la ventana sigue o vuelve.
4. Bloquea el iPhone 2 minutos y desbloquéalo.
5. Vuelve a Safari, toca «Copia el registre» y guárdalo.

| Dato del registro | Bien | Mal |
|---|---|---|
| Entre lectures | Menos de 13 s | Más de 25 s sin haber bloqueado |
| Finestra flotant | «oberta en … ms» | «cancel·lada … sense arribar a obrir-se» |
| Causa del cierre | motor, al detenerlo tú | usuari o iOS, sin haberla cerrado tú |

Es normal que las consultas paren con el iPhone bloqueado. Lo importante es si se recuperan solas al desbloquear.

## Prueba 3: Miralín real

Solo si la prueba 2 ha ido bien. La hace una persona autorizada, desde su red habitual.

1. Sigue un tren a mano y compáralo con Miralín durante 5 minutos.
2. Haz una hora con otra aplicación delante.
3. Si va bien, prueba un turno completo, siempre con Miralín a mano como comprobación.

Anota si Safari vuelve a pedir la contraseña y la batería gastada.

## Solo si falla

Guarda `laboratori-iphone.user.js` en la carpeta de Userscripts con la app Archivos, abre `https://example.org` y prueba, por este orden, «Fitxer MP4 de control», «Canvas en directe» y «Vídeo H.264», 2 minutos cada uno fuera de Safari. Copia el registro de cada caso. Si también falla el MP4, el problema no está en nuestro dibujo.

## Qué enviarme

Los registros copiados, modelo, versión de iOS, bloqueo automático, batería y, si puedes, una grabación de pantalla. Los registros no contienen contraseñas, el servicio ni números de tren reales.
