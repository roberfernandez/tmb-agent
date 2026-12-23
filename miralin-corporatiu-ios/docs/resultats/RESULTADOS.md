# Resultados reales · 23 de diciembre de 2026

Entorno: Linux x86_64, Swift 6.4.4, JDK 21, Node 20 y 22. Sin macOS, Xcode ni iPhone. Todos los datos son sintéticos.

| Comprobación | Orden | Resultado |
|---|---|---|
| Pruebas Swift | `./prova.sh` | 94 ejecutadas, 0 fallos |
| Reglas, Java contra Swift | `./paritat-java/compara.sh` | 2.695.098 operaciones idénticas |
| Motor, servicio Android contra Swift | `N=8 SEEDS="1 2 3 7 11 12 13 14 15 16" ./paritat-java/compara-motor.sh` | 684.560 segundos idénticos |
| Pruebas web existentes | `node --test tests/*.test.js` con Node 22 | 141 superadas, 0 fallos |
| Tipos y concurrencia de `Motor`, `Avisos`, `MantenidorActiu` y `Shared` | Swift 6 con módulos de Apple simulados a mano | Sin errores. No equivale a compilar con Xcode |
| Pantallas, llavero y widget | Solo análisis sintáctico | Sin errores |
| Compilación con Xcode | Flujo `motor-ios.yml` | **No ejecutada** |
| iPhone real | Guía de instalación | **No ejecutada** |

Con Node 20, `administration` y `bustia-admin` fallan porque falta `stripTypeScriptTypes`; no guarda relación con este cambio.

En la comparación del motor se excluye un solo campo: el código de estación en la vista de enlace, que Android deja con el valor del dibujo anterior.

## Motor

```
llavor 1:
  actualitzat live: 17
  atura: 8
  avis live: 21
  avis transfer: 3
  consulta: 5997
  descartat: 2
  enllaç: 1227
  fallada: 131
  fila: 27
  final: 5
  opcions: 12
  puja (corporate): 7
  puja (manual-row): 1
  puja (preview): 2
  puja (schedule-resume): 4
  reinici: 28
  segons: 69068
  segons conduint: 13731
  69068 segons idèntics
llavor 2:
  actualitzat live: 2
  atura: 7
  avis live: 5
  consulta: 7493
  descartat: 3
  enllaç: 1197
  fallada: 76
  fila: 23
  final: 5
  manual: 3
  opcions: 12
  puja (corporate): 11
  puja (manual-row): 2
  puja (preview): 2
  puja (schedule-resume): 2
  reinici: 32
  segons: 73088
  segons conduint: 18450
  73088 segons idèntics
llavor 3:
  actualitzat live: 2
  atura: 5
  avis live: 7
  avis transfer: 1
  consulta: 4458
  enllaç: 463
  fallada: 52
  fila: 28
  final: 4
  manual: 4
  opcions: 9
  puja (corporate): 6
  puja (manual-row): 3
  puja (preview): 1
  puja (schedule-resume): 1
  reinici: 20
  segons: 60428
  segons conduint: 9912
  60428 segons idèntics
llavor 7:
  actualitzat live: 3
  atura: 10
  avis live: 9
  avis transfer: 2
  consulta: 6033
  descartat: 6
  enllaç: 477
  fallada: 104
  fila: 33
  final: 4
  manual: 5
  opcions: 13
  puja (corporate): 10
  puja (manual-row): 3
  puja (schedule-resume): 6
  reinici: 33
  segons: 75188
  segons conduint: 22997
  75188 segons idèntics
llavor 11:
  actualitzat live: 9
  atura: 4
  avis live: 4
  avis transfer: 3
  consulta: 6599
  descartat: 3
  enllaç: 750
  fallada: 169
  fila: 32
  final: 4
  manual: 8
  opcions: 19
  puja (corporate): 8
  puja (manual-row): 1
  puja (preview): 2
  puja (schedule-resume): 3
  reinici: 20
  segons: 78668
  segons conduint: 14663
  78668 segons idèntics
llavor 12:
  actualitzat live: 7
  atura: 8
  avis live: 3
  avis transfer: 2
  consulta: 2885
  descartat: 2
  enllaç: 83
  fallada: 162
  fila: 19
  final: 6
  manual: 3
  opcions: 12
  puja (corporate): 6
  puja (manual-row): 3
  puja (schedule-resume): 1
  reinici: 22
  segons: 49508
  segons conduint: 7858
  49508 segons idèntics
llavor 13:
  actualitzat live: 1
  atura: 6
  avis live: 9
  consulta: 6127
  descartat: 3
  enllaç: 670
  fallada: 218
  fila: 23
  final: 5
  manual: 7
  opcions: 12
  puja (corporate): 11
  puja (manual-row): 3
  puja (preview): 2
  puja (schedule-resume): 3
  reinici: 24
  segons: 67208
  segons conduint: 18568
  67208 segons idèntics
llavor 14:
  actualitzat live: 6
  atura: 6
  avis live: 11
  avis transfer: 1
  consulta: 7026
  descartat: 4
  enllaç: 976
  fallada: 126
  fila: 19
  final: 6
  manual: 3
  opcions: 12
  puja (corporate): 13
  puja (manual-row): 2
  puja (preview): 1
  puja (schedule-resume): 3
  reinici: 24
  segons: 71828
  segons conduint: 18196
  71828 segons idèntics
llavor 15:
  actualitzat live: 13
  atura: 8
  avis live: 13
  avis transfer: 1
  consulta: 5408
  descartat: 1
  enllaç: 803
  fallada: 141
  fila: 32
  final: 5
  manual: 1
  opcions: 18
  puja (corporate): 4
  puja (manual-row): 6
  puja (preview): 4
  puja (schedule-resume): 1
  reinici: 33
  segons: 71048
  segons conduint: 16543
  71048 segons idèntics
llavor 16:
  actualitzat live: 11
  atura: 9
  avis live: 18
  avis transfer: 3
  consulta: 5687
  descartat: 8
  enllaç: 374
  fallada: 49
  fila: 29
  final: 6
  manual: 5
  opcions: 10
  puja (corporate): 8
  puja (preview): 1
  puja (schedule-resume): 6
  reinici: 26
  segons: 68528
  segons conduint: 14217
  68528 segons idèntics
PARITAT DEL MOTOR CORRECTA: 684560 segons simulats
exit 0
```

## Reglas

```
llavor 1: 538446 operacions idèntiques
llavor 2: 545222 operacions idèntiques
llavor 3: 531879 operacions idèntiques
llavor 4: 534725 operacions idèntiques
llavor 5: 544826 operacions idèntiques
PARITAT CORRECTA: 2695098 operacions
1202366 A
   8615 B
  24620 C
  18000 F
   6010 H
   6000 HO
   8567 K
 172044 L
     90 M
 172044 N
1030322 O
  20000 P
   2400 R
   2020 S
   4000 T
  18000 X
exit 0
```

## Pruebas Swift

```
Test Suite 'AmfitrioTests' passed at 2026-12-23 16:40:21.246
Executed 4 tests, with 0 failures (0 unexpected) in 0.009 (0.009) seconds
Test Suite 'ClientTests' passed at 2026-12-23 16:40:21.404
Executed 8 tests, with 0 failures (0 unexpected) in 0.158 (0.158) seconds
Test Suite 'ConnectionOptionsTest' passed at 2026-12-23 16:40:21.411
Executed 4 tests, with 0 failures (0 unexpected) in 0.007 (0.007) seconds
Test Suite 'CorporateBoardParserTest' passed at 2026-12-23 16:40:21.428
Executed 7 tests, with 0 failures (0 unexpected) in 0.017 (0.017) seconds
Test Suite 'CorporateDutyTrackerTest' passed at 2026-12-23 16:40:21.439
Executed 31 tests, with 0 failures (0 unexpected) in 0.01 (0.01) seconds
Test Suite 'CorporateProjectionTest' passed at 2026-12-23 16:40:21.440
Executed 6 tests, with 0 failures (0 unexpected) in 0.0 (0.0) seconds
Test Suite 'CorporateServicePlanTest' passed at 2026-12-23 16:40:21.440
Executed 4 tests, with 0 failures (0 unexpected) in 0.001 (0.001) seconds
Test Suite 'CorporateTrainSelectionTest' passed at 2026-12-23 16:40:21.442
Executed 3 tests, with 0 failures (0 unexpected) in 0.001 (0.001) seconds
Test Suite 'OfficialDepartureCountdownTest' passed at 2026-12-23 16:40:21.442
Executed 6 tests, with 0 failures (0 unexpected) in 0.001 (0.001) seconds
Test Suite 'ServeiCompletTests' passed at 2026-12-23 16:41:45.580
Executed 13 tests, with 0 failures (0 unexpected) in 84.137 (84.137) seconds
Test Suite 'ServiceAlertPolicyTest' passed at 2026-12-23 16:41:45.582
Executed 8 tests, with 0 failures (0 unexpected) in 0.002 (0.002) seconds
Executed 94 tests, with 0 failures (0 unexpected) in 84.342 (84.342) seconds
Executed 94 tests, with 0 failures (0 unexpected) in 84.342 (84.342) seconds
```
