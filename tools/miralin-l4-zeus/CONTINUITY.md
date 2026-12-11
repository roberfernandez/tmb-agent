# Miralín L4 · Amazfit Balance

Róber confirmó el desplazamiento táctil con 34 filas en la compilación del instalador 446e0bc0118275bd966b0d56197b2f4328b7098c. Conservar SCROLL_LIST, las franjas y la letra ampliada.

El puente /board concatena via1.rows y via2.rows. Se observó el 413 al principio y al final. Hay que conservar las previsiones de cada tabla sin confundir la vía de consulta con la ubicación actual del tren. Contrastar el resultado con Miralín corporativo.

Siguiente cambio pendiente: cabecera Miralín, selector de estación L4 independiente del seguimiento, pie con conexión corporativa, MDM, estado de línea, Trens e Ind. Reg. Leer valores de la consulta de esa estación. Mostrar ausencia de dato si falta. Probar en paralelo con El meu servei. La cifra de filas recibidas no es el contador corporativo de trenes.

Decisión de Róber: el único selector es la estación. Presentar los datos tal como los devuelve Miralín corporativo para esa estación, en su orden y con su agrupación original. La vía se muestra como información. No añadir pestañas ni filtros por vía. Verificar el 413 contra la misma consulta antes de eliminar ninguna fila.

## Candidata 0.14.36 · Miralín L4
Selector por estación y consulta independiente por código 413–434. Cabeceras de vía en la lista nativa y pie corporativo. Validar La Pau (un bloque visible) y Selva de Mar (dos), datos del pie y seguimiento en paralelo en Balance.

## 11-12-2026 — reanudación desde ChatGPT normal

Róber informó de que la miniapp Miralín L4 1.0.6 instalada no permite seleccionar estación ni carga los trenes. Candidata no validada. Código de referencia: `2f96ce93014fd2295d5643a1ab970fb5dba3b29d` (`install-miralin-l4.ps1`), que establece `picking=true` en `build()`, renderiza «MIRALÍN 1.0.6» y «Tria una estació» antes de iniciar cualquier consulta, y solo llama a `load()` tras elegir una estación. Si el reloj muestra «Consultant Miralín» inmediatamente al abrir, no coincide con esa ruta inicial: comprobar primero pantalla real, artefacto instalado y ejecución del instalador; no atribuirlo todavía a BLE ni al motor. Si aparece el selector, comprobar toque en una fila y después consulta al puente. Mantener versión funcional de scroll `446e0bc0118275bd966b0d56197b2f4328b7098c` como referencia. No eliminar filas por número de tren sin contrastar la consulta corporativa. No se modificó código ni se compiló ninguna candidata en esta reanudación; siguiente prueba: abrir miniapp y observar pantalla inicial antes de tocar nada.

Prueba visual 11-12: fotografía del Balance al abrir únicamente Miralín L4, sin abrir El meu servei. Encabezado «MIRALÍN 1.0.6» confirma la identificación visible del candidato; aparecen «La Pau», columnas y «Consultant Miralín…», no el selector inicial. La causa aún no está demostrada. Próximo control: reinicio completo del reloj para descartar reanudación de página antigua; si persiste, revisar persistencia del estado del selector y ciclo de vida de BasePage antes de tocar el puente. Documentación oficial: https://docs.zepp.com/docs/reference/device-app-api/newAPI/global/Page/.

## 11-12-2026 — candidata 1.0.7 (solo reloj)

Róber confirma que el botón «La Pau» cambia ligeramente de color al pulsarlo, pero no abre el selector. Causa raíz no verificada en hardware; hipótesis: estado mutable y métodos de redibujado dependientes del receptor de BasePage. Se ha separado el estado de interfaz, widgets, temporizadores y generación de consulta en el ámbito del módulo; las funciones de UI ya no dependen de `this`. `build()` inicializa y muestra las 22 estaciones antes de cualquier petición. El selector cancela la consulta anterior al reabrirse. Se mantiene la tabla, el pie, las secciones de vía y el servicio Zepp sin modificaciones; tampoco cambia el motor 0.14.36. Manifest versionCode 8 / 1.0.7. Commit `211029eaf548473fedb92f820b1729dda70fa46c`.

Prueba simulada JS del código completo extraído del instalador, con widgets y temporizadores simulados: lista inicial de 22 estaciones sin peticiones, selección Selva de Mar y petición código 417, reapertura del selector y limpieza al destruir página: todas correctas. No es una prueba física ni una compilación Zeus. Pendiente instalar por QR y confirmar selector sin abrir El meu servei; después comprobar recepción de datos, pie, orden corporativo y duplicados. No promover a validada hasta confirmación expresa de Róber.

Prueba física 11-12-2026: Róber confirma que en 1.0.7 puede desplazarse por el selector y seleccionar una estación. Selector confirmado; candidata completa aún no validada. Siguiente prueba: seleccionar La Pau sin abrir El meu servei y comprobar recepción del tablero corporativo.

Prueba física siguiente: tras seleccionar La Pau en 1.0.7 sin abrir El meu servei, aparece «Consulta fallida · toca l’estació». Selector confirmado; consulta autónoma no validada. Próximo control: abrir El meu servei sin iniciar servicio y repetir idéntica consulta para distinguir disponibilidad del motor de fallo de comunicación o respuesta. No modificar código hasta obtener ese resultado.

Prueba física: Róber confirma que, al abrir El meu servei e iniciar un seguimiento, Miralín L4 1.0.7 recibe datos correctamente. Comunicación extremo a extremo confirmada en ese estado. No se ha aislado todavía si es imprescindible el seguimiento activo o solo abrir/inicializar el motor. Próxima prueba: detener seguimiento dejando El meu servei abierto y seleccionar otra estación en Balance, para evitar confundir datos en caché con una nueva consulta. Objetivo pendiente: consulta autónoma sin seguimiento ni apertura manual. No cambiar código hasta aislar la condición.

Prueba física: Róber confirma que, al detener el seguimiento de El meu servei dejando la aplicación abierta, Miralín L4 deja de funcionar. Selector 1.0.7 y consulta con seguimiento activo confirmados; autonomía pendiente. Investigar ciclo de vida del servidor local, servicio Android y requisitos de autenticación sin alterar seguimiento ni notificaciones. No considerar candidata validada en conjunto.
