---
tags: [plan]
plan: HD-0b
fecha: 2026-12-07
estado: borrador
---
# Plan HD-0b — La herrería nueva: implementación

> **Para quien lo ejecute:** sub-skill obligatoria superpowers:executing-plans (ejecución nativa, norma 5). Pasos con casillas `- [ ]`.

**Objetivo:** la herrería de la aldea 3D pasa a ser un edificio propio (dos cuerpos con pizarra azul, entramado, chimenea grande con la fragua encendida hacia la calle, tarima con toldo) con Brann trabajando fuera y el cuarto del protagonista tras un tabique con puerta.

**Arquitectura:** la herrería lleva claves nuevas en sus datos (`partitions`, `porch`, `chimney`, `exterior`) que leen igual las colisiones (`Village3D.colliders`), el validador (`tools/check_zone3d.mjs`) y un constructor propio, `ForgeBuilder`, al que `BuildingBuilder.build` cede el edificio si su tipo trae `"builder": "forge"`. Las demás casas no cambian.

**Tecnología:** Godot 4.7.2 (GDScript), GUT, Node para `check_zone3d.mjs` y el generador de texturas del prototipo.

**Spec:** [[Plan HD-0b — La herrería nueva (spec)]]

## Restricciones globales
- Presupuesto 0 €: nada de assets de pago; texturas generadas por código.
- Contenido como datos: posiciones y medidas en `data/zones/aldea.json` y `data/zones/pieces_3d.json`; el código no fija coordenadas de la aldea.
- Todo edificio tiene interior transitable; al entrar se ocultan el muro sur y los tejados.
- Código y commits en inglés; documentación en español; JSON pasado por `node tools/json_format.mjs`.
- Tests: mientras se trabaja, solo los scripts tocados; suite rápida (`./run_tests.sh`) antes de cada commit.
- `Village3D` y `check_zone3d.mjs` deben dar los mismos obstáculos (constantes y reglas en paralelo).

## Datos nuevos (la herrería)
Coordenadas **locales a la esquina del edificio** (como `interior`), en metros:
- `"partitions": [{"x": 6.6, "door_z": 5.6}]`: tabique norte-sur de grosor `WALL` en x local 6.6, de pared norte a pared sur, con un hueco de `DOOR` centrado en z local 5.6.
- `"porch": {"depth": 2.2, "awning": [0.6, 5.0]}`: tarima pisable a lo largo de toda la fachada sur (z local de `size.y` a `size.y + depth`), con toldo entre esas x locales.
- `"chimney": {"at": [-1.0, 6.6], "size": [2.0, 2.2], "h": 7.5}`: centro y planta de la chimenea (fuera de la planta, esquina suroeste); boca encendida en su cara sur.
- `"exterior": [{"item": …, "at": […], "rot": …}]`: muebles de la tarima (yunque, cubo, piedra de afilar, barriles), mismas reglas que `interior` pero fuera de los muros.
- El tipo `forge` de `pieces_3d.json` pasa a `{"builder": "forge", "wall": "wall_stone", "upper": "wall_plaster", "roof": "roof_slate", "floor": "cobble", "wall_h": 3.4, "roof_h": 4.2, "low": {"w": 3.6, "wall_h": 2.6, "roof_h": 1.6}}`: `low` es el cuerpo bajo al oeste (ancho local 0 a 3.6).

## Foco de la revisión
1. **Paso de la puerta del tabique:** con un cuerpo de radio `player_radius`, se puede ir de la entrada (31, 27.5) al centro del cuarto, y la puerta del tabique se abre al acercarse. Test en la tarea 4.
2. **La tarima no tapa la puerta de la casa:** `test_every_door_is_passable` (entra desde 1,5 m al sur de la puerta) sigue pasando con los muebles de fuera. Lo cubre la tarea 4.
3. **Muros cortados al entrar en el cuarto:** dentro del cuarto (no solo en la parte de Brann) se ocultan el muro sur y los tejados. Test en la tarea 3.
4. **Plantas sobre la tarima o la chimenea:** tras recongelar, ninguna planta cae dentro del rectángulo de la tarima ni de la chimenea. Test en la tarea 4.
5. **Brann en la tarima:** queda libre de obstáculos y alcanzable (`check_zone3d`), y sigue trabajando y girándose (su animación no depende del sitio). Lo cubre la tarea 4.

---

### Task 1 —: colisiones de tabiques, chimenea y muebles exteriores

**Archivos:**
- Modificar: `sim/village_3d.gd` (`colliders`, nuevas funciones)
- Modificar: `tools/check_zone3d.mjs` (obstáculos y comprobaciones)
- Test: `tests/unit/sim/test_village_3d.gd`

**Interfaces:**
- Produce: `Village3D.partition_rects(b: Dictionary) -> Array[Rect2]` (los dos tramos del tabique, en coordenadas del mundo), `Village3D.partition_doors(b: Dictionary) -> Array[Vector3]` (centro de cada hueco, y = 0), `Village3D.chimney_rect(b: Dictionary) -> Rect2` (vacío si no hay), `Village3D.porch_rect(b: Dictionary) -> Rect2` (vacío si no hay). `colliders` añade los tabiques, la chimenea y los muebles de `exterior` (con `furniture_rect`, salvo `walk`).

- [ ] **Paso 1: tests que fallan** en `test_village_3d.gd`, con un edificio de prueba `{"at": [10, 10], "size": [10, 8], "door": "south", "partitions": [{"x": 6.6, "door_z": 5.6}], "chimney": {"at": [-1.0, 6.6], "size": [2.0, 2.2], "h": 7.5}, "porch": {"depth": 2.2, "awning": [0.6, 5.0]}, "exterior": [{"item": "anvil", "at": [2.0, 9.0]}]}`:
  - `test_partition_has_a_door_gap`: `partition_rects` da 2 rectángulos de ancho `WALL` en x 16.6 − WALL/2; el hueco entre ambos mide `DOOR` y está centrado en z 15.6; `partition_doors` da `[Vector3(16.6, 0, 15.6)]`.
  - `test_chimney_and_exterior_collide`: `colliders` contiene `Rect2(8.0, 15.5, 2.0, 2.2)` y el rectángulo del yunque centrado en (12, 19); el centro del hueco del tabique no está en ningún obstáculo.
  - `test_porch_rect`: `porch_rect` es `Rect2(10, 18, 10, 2.2)`.
- [ ] **Paso 2:** `./run_tests.sh res://tests/unit/sim/test_village_3d.gd`. Esperado: fallan por funciones inexistentes.
- [ ] **Paso 3:** implementar las cuatro funciones y añadirlas en `colliders`.
- [ ] **Paso 4:** mismo comando. Esperado: pasan.
- [ ] **Paso 5:** el mismo cálculo en `check_zone3d.mjs`: tabiques y chimenea como obstáculos; los muebles de `exterior` como obstáculos, y error `"<id>: <item> inside the walls"` si alguno cae dentro de la planta; error `"<id>: partition door blocked"` si el centro de un hueco está bloqueado. `node tools/check_zone3d.mjs` con la aldea actual (sin claves nuevas). Esperado: `check_zone3d: OK`.
- [ ] **Paso 6:** commit `feat: partitions, chimney and porch furniture collide (HD-0b)`.

### Task 2 —: textura de pizarra

**Archivos:**
- Modificar: `prototypes/hd2d/tools/make_hd.mjs` (material `roof_slate`)
- Crear: `assets/3d/textures/roof_slate.png`, `assets/3d/textures/roof_slate_n.png`

**Interfaces:**
- Produce: `art.mat("roof_slate")` funciona como los demás tejados.

- [ ] **Paso 1:** añadir `material('roof_slate', …)` como `roof_tiles`, pero con tejas planas rectangulares (12 filas, 7 columnas, sin el redondeo de la teja), tonos `#34485f` a `#6f8cae`, junta oscura `#1c2633` y ruido suave; fuerza de normal 3.
- [ ] **Paso 2:** ejecutar `node prototypes/hd2d/tools/make_hd.mjs` y copiar `roof_slate.png` y `roof_slate_n.png` de `prototypes/hd2d/art/hd/` a `assets/3d/textures/`. Después, `Godot_v4.7.2-stable_win64_console.exe --headless --path . --import`. Esperado: `.import` creados, sin errores.
- [ ] **Paso 3:** commit `feat: slate roof texture (HD-0b)`.

### Task 3 —: `ForgeBuilder`

**Archivos:**
- Crear: `game/village/forge_builder.gd` (`class_name ForgeBuilder`)
- Modificar: `game/village/building_builder.gd` (cede el edificio si `t.builder == "forge"`; `_door` pasa a admitir un nombre de lado o un yaw, sin cambiar a quien ya la usa)
- Test: `tests/unit/game/test_forge_builder.gd`

**Interfaces:**
- Consume: `Village3D.partition_rects`, `partition_doors`, `chimney_rect`, `porch_rect` (tarea 1); `art.mat("roof_slate")` (tarea 2); `BuildingBuilder.furniture`, `_box`, `_quad`, `_door`.
- Produce: `ForgeBuilder.build(b: Dictionary, d: Dictionary, root: Node3D, art: VillageArt, fx: Dictionary, houses: Array, doors: Array) -> void`, con la misma firma y efectos que `BuildingBuilder.build`: una entrada en `houses` (con `rect`, `inner`, `body`, `cut`, `nodes`, `a`, `ca`) y una puerta en `doors` por cada hueco (la de la casa y la de cada tabique). Nodos con nombre para los tests: `"ForgeRoofHigh"`, `"ForgeRoofLow"`, `"ForgeChimney"`, `"ForgeMouth"` (la boca encendida), `"ForgePorch"`, `"ForgeAwning"`, `"ForgeBanner"`, `"ForgeSmoke"`.

- [ ] **Paso 1: tests que fallan** (`test_forge_builder.gd`, con la herrería de la tarea 4 o el edificio de prueba de la tarea 1 completado con tipo y muebles):
  - `test_builds_named_parts`: existen los ocho nodos con nombre; `ForgeRoofHigh` tiene el material `roof_slate` y su cima está más alta que la de `ForgeRoofLow`.
  - `test_one_door_per_gap`: `doors.size() == 2` (casa y tabique), y la puerta del tabique está en `partition_doors(b)[0]`.
  - `test_mouth_glows_and_flickers`: `ForgeMouth` tiene un material con emisión y hay una luz nueva en `fx.flicker`.
  - `test_cut_covers_both_roofs_and_south`: los nodos de `houses[0].nodes` incluyen los dos tejados y los muros del sur; el tabique y la chimenea no están en `nodes`.
  - `test_inner_spans_the_room` (foco 3): un punto dentro del cuarto (x local 8.2, z local 4) está en `houses[0].inner`.
- [ ] **Paso 2:** `./run_tests.sh res://tests/unit/game/test_forge_builder.gd`. Esperado: fallan (no existe la clase).
- [ ] **Paso 3: implementar `ForgeBuilder.build`**:
  - **Muros:** `wall_rects` con zócalo de piedra hasta 1,2 m y, encima, `upper` con vigas de entramado (cajas de madera finas en los bordes y en diagonal en los muros largos). El tramo sur con `SOUTH_BASE`, como en `BuildingBuilder`.
  - **Cuerpos:** el bajo (x local 0 a `low.w`) con `low.wall_h` y tejado prisma de `low.roof_h`. El alto (el resto) con `wall_h` y tejado prisma de `roof_h` con la cumbrera este-oeste, más un buhardillón (caja con tejadillo y ventana `_quad`) centrado en su faldón sur.
  - **Chimenea:** caja de `forge_stone` de `chimney.size × h`, coronada por una caja más ancha. La boca es un arco oscuro con un plano emisivo naranja, una `OmniLight3D` como la de `forge_hearth` (energía 1.4, alcance 4.5, en `fx.flicker`) y `CPUParticles3D` de humo gris (pocas partículas) saliendo de la cima. El estandarte es un plano de `cloth_red` colgado de su cara sur, encima de la boca.
  - **Tarima:** cajas de `wood` de 0,15 m de alto (se pisa; sin colisión), postes en las esquinas del toldo y un plano inclinado de `cloth_red` como toldo entre `awning[0]` y `awning[1]`. Banderines de colores desde el alero sur, como la pieza `garland`.
  - **Tabiques:** de `upper`, a toda la altura del cuerpo alto. Puerta con `_door` girada para un muro norte-sur (yaw −90).
  - **Muebles:** `interior` y `exterior` con `BuildingBuilder.furniture`.
  - **Casa:** `houses.append` con `rect` = planta, `inner` = planta menos muros, y los materiales y nodos como en `BuildingBuilder` (`cut` y `nodes`: muros del sur, dintel, puerta de la casa y los dos tejados con el buhardillón).
- [ ] **Paso 4:** en `BuildingBuilder.build`, al principio: si `t.get("builder", "") == "forge"`, llamar a `ForgeBuilder.build` y salir.
- [ ] **Paso 5:** mismo comando que el paso 2. Esperado: pasan.
- [ ] **Paso 6:** commit `feat: ForgeBuilder, the forge's own two-body build (HD-0b)`.

### Task 4 —: la herrería en la aldea

**Archivos:**
- Modificar: `data/zones/pieces_3d.json` (tipo `forge` y muebles `chest`, `anvil`, `bucket`, `whetstone` y `barrels` si les falta algo para estar fuera)
- Modificar: `data/zones/aldea.json` (edificio `forja`, Brann, plantas recongeladas)
- Modificar: `tests/unit/data/test_aldea_3d.gd`, `tests/unit/game/test_zone_view_3d.gd`

**Interfaces:**
- Consume: todo lo anterior.

- [ ] **Paso 1: tests que fallan.**
  - En `test_aldea_3d.gd`:
    - `test_forge_has_the_protagonists_room`: la `forja` tiene un tabique, y en su `interior` hay `bed` y `chest` con x local > 6.6 + WALL.
    - `test_forge_works_outside`: `forge_hearth` no está en `interior`; `anvil` está en `exterior`.
    - `test_brann_on_the_porch`: Brann está dentro de `porch_rect` de la forja.
    - `test_walk_to_the_room` (foco 1): `Movement.move_circle` con `player_radius` desde la entrada (31, 27.5) hasta el centro del hueco del tabique, y de ahí 1,5 m al este, llega a menos de 0,05 m del objetivo.
    - `test_no_plant_on_porch_or_chimney` (foco 4): ningún `plants[].at` cae dentro de `porch_rect` ni de `chimney_rect` (con 0,3 m de margen).
  - En `test_zone_view_3d.gd`: `test_builds_aldea_without_errors` espera `doors.size() == buildings.size() + número de tabiques` (1).
- [ ] **Paso 2:** `./run_tests.sh res://tests/unit/data/test_aldea_3d.gd` y `./run_tests.sh res://tests/unit/game/test_zone_view_3d.gd`. Esperado: fallan.
- [ ] **Paso 3: datos.**
  - Tipo `forge` como en «Datos nuevos». Mueble `chest` = `{"size": [1.0, 0.6], "h": 0.6, "tex": "wood", "top": "iron"}`.
  - **`forja`:** se quedan `at`, `size` y `door`; se añaden `partitions`, `porch` y `chimney` con los valores de «Datos nuevos».
  - **Interior de Brann** (x local < 6.6): banco de trabajo, soporte de armas, estante, barriles, su cama, mesilla, mesa y silla.
  - **Cuarto** (x local > 6.85): cama, baúl a sus pies, mesilla y estante.
  - **Exterior:** yunque, cubo y piedra de afilar junto a la boca (x local 0,5 a 3), y barriles en el extremo este. Deja libre una franja de 1,6 m frente a la puerta (x local 4,2 a 5,8).
  - **Brann:** en la tarima, entre la boca y el yunque, mirando al yunque.
  - La entrada y el reaparecer (31, 27.5) quedan libres.
- [ ] **Paso 4:**
  ```
  node tools/json_format.mjs data/zones/aldea.json data/zones/pieces_3d.json
  Godot_v4.7.2-stable_win64_console.exe --headless --path . -s tools/freeze_plants.gd -- aldea
  node tools/json_format.mjs data/zones/aldea.json
  node tools/check_zone3d.mjs
  ```
  Esperado: `check_zone3d: OK`. Si falla, mover muebles y repetir.
- [ ] **Paso 5:** los dos comandos del paso 2. Esperado: pasan, incluidos `test_every_door_is_passable` y `test_walkers_and_npcs_stand_free`.
- [ ] **Paso 6: revisión visual.**
  ```
  Godot_v4.7.2-stable_win64.exe --path . -s tests/helpers/render_view3d.gd -- --at=40,9,40 --look=33,1.5,25.5 --name=forja
  Godot_v4.7.2-stable_win64.exe --path . -s tests/helpers/render_view3d.gd -- --at=33,9,36 --look=33,1,29 --name=forja_tarima
  ```
  - La primera es la vista de la cámara; la segunda, la tarima.
  - Revisa en las capturas: tejado azul en dos alturas, boca encendida y estandarte, toldo y Brann fuera.
  - Ajusta las medidas en los datos y repite hasta que se lea como en la referencia.
  - Enséñale las capturas al usuario.
- [ ] **Paso 7:** suite rápida (`./run_tests.sh`). Esperado: todo pasa.
- [ ] **Paso 8:** commit `feat: the new forge in the village, with Brann outside and the hero's room (HD-0b)`.

### Task 5 —: documentación
- [ ] **GDD:** en `docs/GDD/06 Mundo.md`, la línea de la Herrería de Aelhest describe la nueva: dos cuerpos con pizarra azul, fragua exterior con Brann en la tarima, cuarto del protagonista. Marcarla `[En curso]` y actualizar `actualizado`.
- [ ] **Planes:** en `docs/Planes/Planes.md`, la fila de HD-0b pasa a «Implementado, pendiente de prueba de juego», con el enlace al plan.
- [ ] **Decisiones abiertas:** en `docs/GDD/15 Decisiones abiertas.md`, una línea con lo aplazado: funciones de la cama (reaparecer y descansar) y del baúl (almacén), y empezar la víspera en el cuarto.
- [ ] **Commit:** `docs: HD-0b, the new forge`.

---
← [[Planes]]
