# Miralín L4 · Amazfit Balance

Róber confirmó el desplazamiento táctil con 34 filas en la compilación del instalador 446e0bc0118275bd966b0d56197b2f4328b7098c. Conservar SCROLL_LIST, las franjas y la letra ampliada.

El puente /board concatena via1.rows y via2.rows. Se observó el 413 al principio y al final. Hay que conservar las previsiones de cada tabla sin confundir la vía de consulta con la ubicación actual del tren. Contrastar el resultado con Miralín corporativo.

Siguiente cambio pendiente: cabecera Miralín, selector de estación L4 independiente del seguimiento, pie con conexión corporativa, MDM, estado de línea, Trens e Ind. Reg. Leer valores de la consulta de esa estación. Mostrar ausencia de dato si falta. Probar en paralelo con El meu servei. La cifra de filas recibidas no es el contador corporativo de trenes.

Decisión de Róber: el único selector es la estación. Presentar los datos tal como los devuelve Miralín corporativo para esa estación, en su orden y con su agrupación original. La vía se muestra como información. No añadir pestañas ni filtros por vía. Verificar el 413 contra la misma consulta antes de eliminar ninguna fila.

## Candidata 0.14.36 · Miralín L4
Selector por estación y consulta independiente por código 413–434. Cabeceras de vía en la lista nativa y pie corporativo. Validar La Pau (un bloque visible) y Selva de Mar (dos), datos del pie y seguimiento en paralelo en Balance.
