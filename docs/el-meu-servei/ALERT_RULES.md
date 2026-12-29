# Reglamento único de avisos — borrador 0.1

Fecha: 2026-12-06. Base auditada: motor 0.14.34 (candidato, no validado en servicio).
Estado: revisión oral de los 24 puntos completada el 06-12-2026; decisiones confirmadas recogidas abajo. Las cuestiones técnicas pendientes permanecen abiertas. No modifica la APK.
Este documento organiza 24 reglas de referencia; las propuestas pendientes no son reglas aprobadas.

## Activación y prioridad
- A01. Avisos habilitados expresamente, servicio válido cargado y seguimiento automático activo; no en modo de simple previsualización. Confirmado por Róber (06-12-2026): nunca se puede iniciar una actividad laboral antes de la hora oficial de inicio de jornada, aunque se abra el motor antes. No elegir un paso que implique comenzar a trabajar antes de esa hora. Confirmado por Róber: la activación expresa de avisos indica que desea recibirlos; no imponer un bloqueo adicional por hora de inicio a la emisión de un recordatorio válido. El recordatorio jamás autoriza iniciar trabajo antes del horario. Si los avisos están desactivados no emitir. A01 revisada y confirmada por el usuario.
- A02. Margen configurable, cinco minutos por defecto (código actual: 1–120 minutos). Confirmado por Róber (06-12-2026): respetar la antelación elegida; si un cambio brusco de previsión deja solo un minuto y el margen es cinco, no emitir aviso tardío. Una excepción solo sería admisible si el usuario la configura expresamente; no se solicita implementar esa opción ahora. Confirmado por Róber: tolerancia técnica máxima de 10 segundos por el sondeo; con margen de 5 minutos se admite emitir entre 5:00 y 4:50 restantes, inclusive, nunca más tarde. A02 revisada y confirmada.
- A03. Identificar la actividad real pendiente y su fila. Confirmado por Róber (06-12-2026): ningún aviso del motor durante la conducción real, incluso cuando se supera la hora teórica de finalización. Bloqueo global de avisos de toma, traslados y enlaces hasta finalizar efectivamente la conducción. Al finalizar, evaluar de nuevo A02; no recuperar avisos fuera de margen. Mantener información de seguimiento sin generar avisos. No afecta a sistemas oficiales de seguridad. A03 revisada y confirmada. Aclaración confirmada por Róber (06-12-2026): exactamente tres situaciones de aviso: (1) estando en una estación, tomar el tren que se conducirá desde esa misma estación; (2) desplazarse a otra estación para realizar una pieza EST, sin toma de tren asignado como finalidad; (3) desplazarse a otra estación para tomar el tren asignado allí, tanto si el traslado se realiza en ese mismo tren como si requiere enlace (A08/A09). Ningún aviso durante conducción. Sustituye la interpretación anterior limitada a desplazamientos.
- A04. Confirmado por Róber (06-12-2026): si el tren asignado se retrasa, mantener espera aunque haya pasado la hora teórica de toma; cambiar a conducción al detectar el paso/llegada correspondiente en Miralín en el punto de toma o mediante selección manual de la pieza de conducción. La detección es una inferencia del motor, no confirmación física del trabajador ni autorización operativa. A04 revisada y confirmada.
- A05. Confirmado por Róber (06-12-2026): al seleccionar manualmente la pieza correcta en el visor, respetar esa elección y continuar automáticamente desde ella, sin volver inmediatamente a la actividad indicada por el horario teórico; aplicar las mismas reglas de avisos que en automático. A05 revisada y confirmada.
- A06. Confirmado por Róber (06-12-2026): la jornada es continua al cruzar medianoche cualquier día de la semana, no solo fines de semana; habitualmente trabaja después de las 00:00. 24:35 equivale a 00:35 del día siguiente. Conservar identidad de servicio, fila, seguimiento y estado de avisos, sin reinicios ni cambio de jornada por fecha civil. A06 revisada y confirmada.

## Tipo de aviso y fuente
- A07. Toma directa: tren asignado, estación de embarque y vía correspondiente. Confirmado por Róber (06-12-2026): la referencia del aviso es la previsión actualizada del paso objetivo de Miralín, tanto si se adelanta como si se retrasa respecto al servicio; respetar A01, A02 y A03. El horario impreso identifica la actividad, no fija la hora de aviso. A07 revisada y confirmada.
- A08. Confirmado por Róber (06-12-2026): si el traslado a otra estación tiene como finalidad exclusiva tomar el tren asignado y se puede viajar en ese mismo tren, avisar del paso objetivo por la estación y vía donde se espera, con previsión corporativa y margen A02, tanto en adelantos como en retrasos. No avisar otra vez al llegar al punto de relevo por el mismo embarque. Aplicable a todos los servicios, estaciones y trenes de este tipo, antes y después de medianoche. A08 revisada y confirmada.
- A09. Mostrar «Marge de X min» solo al cambiar de tren. Para el propio tren de relevo omitir el margen y su separador. No inferir el embarque ni pedir confirmación. Desde 28-12-2026 cuando se cambia de tren se exigen al menos cinco minutos entre los pasos previstos en destino por vía de traslado y de relevo. Margen independiente de A02. Si se permanece a bordo del mismo tren, basta un margen positivo con salida futura en origen, paso en destino y regreso por la vía de relevo en ese orden. Traslado en sentido contrario para enlazar: usar opciones reales de enlace, indicando trenes, horas y márgenes; el Ull muestra la última opción válida conforme a decisiones previas. Confirmado por Róber (06-12-2026): La Pau y Trinitat Nova tienen una única vía operativa a efectos del servicio; nunca clasificar un traslado con destino a estas terminales como enlace por vía contraria por comparar las vías del horario. La casuística de enlace por vía contraria corresponde a estaciones intermedias. Confirmado por Róber: un único aviso agrupando todas las opciones válidas de traslado, no un aviso por tren. Confirmado por Róber: desde 29-12-2026 aplicar A02 al último enlace válido seleccionado por el Ull, sin prioridad por número de tren y agrupar todas las opciones válidas en el único aviso. A09 revisada y confirmada.
- A10. Confirmado por Róber (06-12-2026): cuando el traslado tiene como finalidad realizar una pieza EST en otra estación, sin toma de tren asignado, respetar el horario impreso del servicio independientemente de la circulación (aunque se viaje en metro). Avisar con margen A02 respecto al inicio previsto del traslado; preservar la hora de presencia y duración de la pieza EST. A10 revisada y confirmada.
- A11. Confirmado por Róber (06-12-2026): todas las predicciones y avisos dependientes de tren usan exclusivamente Miralín corporativo real. Su disponibilidad es condición fundamental de funcionamiento; nunca sustituirla por horarios teóricos ni otras fuentes. Sin datos válidos no inventar previsión ni emitir aviso de tren basado en horario; conservar A10 para traslados independientes. A11 revisada y confirmada.
- A12. Confirmado por Róber (06-12-2026): consultar Miralín cada 10 segundos y no emitir avisos de tren con datos de más de 60 segundos de antigüedad. A12 revisada y confirmada.
- A13. Confirmado por Róber (06-12-2026): consultar la tabla de Miralín de la estación y vía de embarque real; la columna Hora indica el paso previsto por esa estación/vía, mientras Estació/Via de la fila indica la posición actual del tren. En traslado en el propio tren, usar la estación de origen del traslado y su sentido, no la estación de comienzo de conducción. Aplicar margen A02 al paso objetivo. A13 revisada y confirmada.
- A14. Confirmado por Róber junto con A13: no exigir presencia física del tren en el andén para emitir el aviso anticipado; basta previsión corporativa válida del paso objetivo, respetando A01–A03. A14 revisada y confirmada.
- A15. Confirmado por Róber (06-12-2026): identificar el número asignado también con prefijos M/P (405, M405 y P405), respetar vía objetivo en estaciones intermedias y no distinguir vía 1/2 en La Pau y Trinitat Nova, terminales de vía operativa única. A15 revisada y confirmada. Aclaración definitiva de Róber (06-12-2026): las renumeraciones quedan fuera del alcance de nuestra aplicación. Se asume concordancia de números entre servicio y Miralín corporativo; si se renumeran, el seguimiento deja de ser fiable y el usuario apaga manualmente la aplicación. No implementar detección, adaptación, equivalencias, edición específica ni apagado automático por renumeración. No confundir con prefijos M/P de A15. Róber aclara que puede seguir usando el modo manual existente «Segueix un tren» para consultar individualmente cualquier número, sin previsión automática del servicio ni modificación de sus asignaciones. Conservar esa funcionalidad independiente.
- A16. No avisar de vueltas anteriores; solo del paso que corresponde a la actividad pendiente. Confirmado por Róber: 77 minutos por vuelta como referencia estimada, no como hora real. No se aprueba un límite de dos vueltas.
- A17. Recalcular la previsión ante retrasos y adelantos; cuenta atrás, hora inferior y aviso deben referirse al mismo paso.

## Ciclo de vida
- A18. Emitir respetando A02; la 0.14.34 admite avisos dentro de toda la ventana e incluso hasta un minuto después del paso o inicio (toma directa y traslado independiente), lo que contradice la decisión confirmada A02 y queda pendiente de corrección. No considerar esa ventana una regla aprobada.
- A19. Evitar republicaciones periódicas y vibraciones duplicadas; identidad estable por servicio, tipo y fila.
- A20. No generar aviso secundario de llegada confirmada al tomar el tren.
- A21. Retirar aviso de tren al minuto del paso registrado al publicarlo, o al dejar de ser relevante; traslado independiente al finalizar su pieza o dejar de ser relevante.
- A22. Limpiar avisos al cambiar servicio, confirmar transición, desactivar avisos o detener seguimiento; mantener separada la notificación permanente.
- A23. Mantener iconos diferenciados de tren y traslado; aviso y notificación permanente son distintos y no deben producir vibraciones repetidas por actualizaciones normales.
- A24. Toda corrección debe conservar reglas anteriores, vincularse a sus identificadores, añadir pruebas de regresión y documentar las excepciones; no modificar APK ni declarar validación sin confirmación expresa del usuario.

## Confirmaciones finales de la revisión oral (06-12-2026)
Se conserva la numeración técnica A01–A24 para no romper referencias; la numeración oral posterior a A16 difirió.
- Punto oral 17 (A21): retirar aviso de tren como máximo un minuto después del paso previsto registrado al emitir. Confirmado.
- Punto oral 18 (A05/A22): selección manual de otra actividad elimina inmediatamente el aviso de la actividad anterior. Confirmado.
- La propuesta oral de prioridad por cercanía entre traslado independiente y tren fue descartada por redundante. Si se puede viajar en el mismo tren asignado, solo se avisa de este; viajar voluntariamente en otro anterior no requiere detección ni cambia el aviso. Se conserva A09 para enlaces necesarios.
- Punto oral 19 (A22): desactivar avisos elimina notificaciones de tren y traslado pendientes; motor, visor y reloj continúan actualizándose. Confirmado.
- Punto oral 20 (A01/A02/A05): reactivar avisos recalcula desde la pieza actual y los últimos datos válidos de Miralín, sin arrastrar avisos anteriores ni emitir fuera del margen. Confirmado.
- Punto oral 21 (A12): datos de más de 60 segundos bloquean nuevos avisos de tren; mantener última información visible sin presentarla como actualizada hasta recuperar datos recientes. Confirmado.
- Punto oral 22 (A02): mismo margen configurable para todos los avisos y tolerancia máxima de 10 segundos para cualquier margen. Confirmado.
- Punto oral 23 (P06): registrar internamente candidatos elegidos y rechazados y el motivo de cada decisión, sin credenciales ni datos personales. Confirmado.
- Punto oral 24 (A24): cualquier contradicción de las reglas confirmadas se considera incidencia pendiente hasta corregirse. Confirmado.

## Lagunas por decidir y verificar (no aprobadas)
- P01: Confirmado por Róber (06-12-2026): si tras emitir el aviso el tiempo restante estimado permanece en el margen (p. ej. STOP con 5 minutos constantes), no repetirlo aunque cambie la hora prevista. Si el tiempo restante realmente aumenta por encima del margen y luego vuelve a entrar en la ventana A02 para el mismo paso pendiente, permitir un nuevo aviso. Pendiente concretar filtro de oscilaciones y verificar implementación; no inferir aumento únicamente por desplazamiento de la hora prevista.
- P02: proyección actual limitada a 0–2 vueltas de 77 minutos y elección de la más cercana a la toma teórica. Puede equivocarse con retrasos grandes, esperas largas y parciales. Renumeraciones excluidas expresamente del alcance (A15). Definir identificación del paso objetivo sin depender únicamente de proximidad horaria.
- P03: clasificación actual de traslado vinculado exige continuidad exacta de horas y estación y compara sentido. Revisar casos con actividad intermedia, tiempo de estancia o terminal; no inferir automáticamente si hay obligación independiente.
- P04: el aviso de enlace tiene generación separada; verificar que respeta bloqueo durante conducción y relevancia de fila, y qué hacer si una opción desaparece.
- P05: Confirmado por Róber (06-12-2026): actualizar siempre la notificación existente según la última previsión válida de Miralín corporativo para el mismo paso, silenciosamente y sin repetir vibración por el mero cambio de hora. Ejemplo: aviso a 01:03 para 01:08; a 01:05 previsión 01:10, quedan igualmente 5 min; actualizar a 01:10 sin nuevo aviso. Mantener P01 para rearme real, A02 para recuperación de conexión y A21 para caducidad. Pendiente comprobar implementación y ajustar caducidad a la previsión actualizada.
- P06: implementar y verificar diagnóstico ya aprobado de motivos de emisión y supresión sin datos personales/credenciales; comprobar permisos y recepción real en móvil/reloj. Una publicación Android no garantiza recepción en el reloj.
- P07: la regla de traslado independiente examina filas por horario; probar que no emite para piezas pasadas o saltadas manualmente.
- P08: Confirmado por Róber (06-12-2026): si el tren asignado desaparece de las previsiones corporativas (p. ej. servicio parcial), conservar la actividad pendiente y su identidad, sin inventar hora ni emitir avisos de ese tren, hasta que reaparezca con previsión válida o se seleccione manualmente otra actividad. Al recuperar datos aplicar A02 y P01; no inferir embarque ni cambiar de tren automáticamente. Pendiente implementar/verificar y concretar presentación de incertidumbre.

## Matriz mínima de regresión
| Caso | Resultado esperado |
|---|---|
| Paso anterior al inicio oficial de jornada | No seleccionar como actividad laboral |
| Avisos activados expresamente antes del inicio | Permitir recordatorio válido de actividad posterior o a la hora de inicio; nunca anticipar trabajo |
| Avisos desactivados | No emitir |
| Hora teórica de toma superada, tren todavía no llega | Mantener espera hasta evidencia de llegada correcta o selección manual (A04) |
| Toma directa, tren aún lejos | Aviso a 5 min del paso objetivo |
| Toma teórica 23:30, previsión 23:42 | Aviso 23:37 con margen 5 min |
| Toma teórica 23:30, previsión 23:20 | Aviso 23:15 si cumple A01/A02/A03 y es el paso objetivo |
| Traslado en el tren asignado | Aviso en origen; no repetir en relevo |
| Traslado de enlace por vía contraria en estación intermedia | Un único aviso con todas las opciones válidas y márgenes |
| Traslado con destino La Pau o Trinitat Nova | No clasificar como enlace por vía contraria por la numeración de vía |
| Traslado con obligación horaria independiente | Aviso por horario del inicio del traslado, no por previsiones de trenes |
| Enlace: opciones 23:10, 23:14, 23:18 | Un aviso a 23:05 con las tres opciones si el margen es 5 min |
| Tren pasa una o dos vueltas antes | Ningún aviso |
| Paso objetivo a 01:08, margen 5 min | Aviso a 01:03 si previsión se mantiene y datos válidos |
| Salto de previsión de más de 5 min a solo 1 min | No emitir aviso tardío con margen 5 min |
| Margen 5 min, quedan 4:50 por sondeo | Emitir si cumple las demás reglas |
| Margen 5 min, quedan 4:49 | No emitir aviso tardío |
| Jornada empieza antes de medianoche (cualquier día de la semana) | Mantener identidad, filas y orden tras 00:00 |
| Conducción aún activa, incluso tras fin teórico | Ningún aviso del motor de ningún tipo |
| Fin real de conducción con siguiente aviso fuera de margen | No recuperar aviso tardío (A02) |
| Selección manual | No anunciar pieza posterior prematuramente |
| Tren asignado desaparece por parcial | Mantener espera, sin avisos ni ETA inventada; recuperar seguimiento válido o cambio manual |
| Miralín no disponible | No sustituir previsiones por horario impreso; mantener A10 para traslados independientes |
| Datos >60 s o tren incorrecto | No emitir aviso de toma |
| Aviso 01:08; nueva previsión 01:10 con tiempo restante constante | Actualizar aviso existente sin vibración |
| STOP: tiempo restante constante en 5 min pese al avance de la hora prevista | No repetir aviso |
| Tiempo restante aumenta realmente y vuelve al margen A02 | Permitir nuevo aviso del mismo paso pendiente; evitar oscilaciones |
| Actualizaciones repetidas / confirmación de toma | Un aviso, sin vibración secundaria |
| Cambio de servicio, fin, desactivación | Limpiar avisos sin borrar notificación permanente indebidamente |
| Retraso tras primer aviso, gran retraso, pérdida de red | Casos pendientes P01/P02/P05/P08; no declarar resueltos |

## Fuentes internas
DECISIONS.md, CURRENT_WORK.md, CHANGELOG.md, STATE.json; código canónico ServiceAlertPolicy.java, CorporateEyeService.java, CorporateServicePlan.java, CorporateProjection.java bajo miralin-corporatiu-android. Esta revisión es documental; no se han ejecutado nuevas pruebas ni compilaciones.
