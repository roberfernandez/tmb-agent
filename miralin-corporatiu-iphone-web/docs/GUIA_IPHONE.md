# Guía de prueba en iPhone

Prototipo 0.1.0, no validado. Hace falta un iPhone con iOS 17.4 o posterior, sin ordenador ni pagos.

Los nombres de los menús pueden variar un poco según la versión de iOS.

## Prueba A: demostración, sin Miralín ni contraseñas

Responde a la pregunta importante: ¿sigue el motor con otra app delante?

### Preparación, una sola vez

1. Instala [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887) desde la App Store. Es gratuita.
2. Ábrela una vez. Muestra la carpeta donde guarda los scripts.
3. Guarda `el-meu-servei-prova.user.js` en esa carpeta con la app Archivos. El nombre debe terminar en `.user.js`, no en `.txt`.
4. En Ajustes › Apps › Safari › Extensiones, activa Userscripts.
5. Abre `https://example.com` en Safari. En el menú de la página, entra en Userscripts y permite el acceso **solo a ese sitio**.
6. Recarga la página. Debe aparecer la pantalla «El meu servei».

### Prueba de la ventana

1. Abre «Proves i registre» y deja «Finestra i so silenciós».
2. Toca «Demostració amb dades inventades». Debe abrirse la ventana flotante.
3. Ve a la pantalla de inicio y abre WhatsApp, Mapas u otra app.
4. Durante 15 minutos, mira si cambian la cuenta atrás y los segundos junto a las flechas. Deben volver cerca de 0 cada 10 segundos. Debe sonar un aviso durante los primeros minutos.
5. Vuelve a Safari, abre «Proves i registre» y toca «Copia el registre». Pégalo en una nota.
6. Toca «Atura el seguiment».

La demostración dura algo más de media hora.

### Repite con estos cambios

| Prueba | Manera | Situación | Duración |
|---|---|---|---|
| A1 | Finestra i so silenciós | Otra app delante | 15 min |
| A2 | Només finestra | Otra app delante | 15 min |
| A3 | Finestra i so silenciós | iPhone bloqueado | 15 min |
| A4 | Només so | iPhone bloqueado | 15 min |
| A5 | La mejor de A1 y A2 | Con música sonando | 2 min |
| A6 | La mejor de A1 y A2 | Modo de bajo consumo | 15 min |

### Cómo leer el registro

| Dato | Bien | Mal |
|---|---|---|
| Pausa més llarga | Menos de 3 s | Más de 15 s: iOS ha detenido el motor |
| Entre lectures | Menos de 13 s | Más de 25 s |
| Fallades | 0 en la demostración | Cualquier otra cifra |

Anota también el modelo, la versión de iOS y la batería al empezar y al acabar.

## Prueba B: Miralín real

Solo si A1 o A2 ha salido bien. La hace una persona con acceso autorizado, desde la red que use normalmente.

1. Guarda `el-meu-servei.user.js` en la misma carpeta de Userscripts.
2. Abre `https://aplicacions.tmb.cat/miralin/routes/4/stops/413` en Safari.
3. Identifícate en la ventana de TMB, como siempre. No escribas la contraseña en ningún otro sitio.
4. Permite Userscripts para `aplicacions.tmb.cat` y recarga.
5. Abre «Segueix un tren a mà», elige tren, estación y vía, y toca «Segueix aquest tren».
6. Compara con Miralín durante unos minutos. Después repite A1.

Anota si Safari vuelve a pedir la contraseña, si aparece «La pàgina s'ha recarregat» y si el dato coincide con el oficial.

Si algo falla, copia el registro. No contiene contraseñas, el servicio ni números de tren.

## Prueba C: servicio completo

Requiere que la rama esté publicada en un entorno de pruebas, algo que no he hecho. TMB Agent mostrará el botón «Obre a Safari i activa» con el servicio ya cargado. Hay que probarlo desde el icono de la pantalla de inicio, porque el salto a Safari usa una función de iOS que Apple no documenta.

## Alternativa sin instalar nada: marcador

1. Guarda cualquier página como favorito en Safari.
2. Edita el favorito y sustituye su dirección por todo el contenido de `marcador.txt`.
3. Abre Miralín o `example.com` y toca el favorito.

El texto es muy largo y puede que Safari no lo acepte. No está probado en iPhone.

## Uso diario previsto, si se valida

1. Entrar en TMB Agent › El meu servei y tocar el botón del iPhone.
2. Identificarse en Miralín si lo pide.
3. Tocar «Activa l'Ull» y cambiar de app.

## Desinstalar

Borra el archivo de la carpeta de Userscripts, o elimina la app. No queda nada más instalado.
