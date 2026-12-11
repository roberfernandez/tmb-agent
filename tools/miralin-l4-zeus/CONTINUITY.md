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
