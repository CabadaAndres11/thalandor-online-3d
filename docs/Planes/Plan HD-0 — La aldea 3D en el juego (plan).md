---
tags: [plan]
plan: HD-0
fecha: 2026-12-06
estado: en revisión
---
# Plan HD-0 — La aldea 3D en el juego: implementación

> **Para quien lo ejecute:** ejecución nativa en el chat (norma 5 del proyecto), con `superpowers:executing-plans`. Los pasos usan casillas (`- [ ]`).

**Objetivo:** que el juego arranque en la aldea 3D de la víspera con el protagonista pelirrojo y se juegue `prologo_1` hasta «Continuará».

**Arquitectura:**
- La zona `aldea` pasa al formato 3D del prototipo (`"style": "3d"`).
- `ZoneLayout` la lee con un ayudante (`Village3D`) que saca de los datos rectángulos de colisión, rasterizados a 25 cm en `CollisionMap`.
- La vista la construye `ZoneView3D` (código del prototipo).
- Los personajes usan una base común `CharacterRig`: `HumanRig` (vóxel) y `ModelRig` (glb 3D) la implementan, así que avatares y escenas no distinguen.

**Tecnología:** Godot 4.7.2, GDScript, GUT; Node para las herramientas de datos.

**Spec:** [[Plan HD-0 — La aldea 3D en el juego (spec)]]

## Restricciones globales
- Código, nombres y commits en **inglés**; textos del juego en `data/texts`, en español.
- Contenido como datos: nada de coordenadas de la aldea en `sim/` ni en `game/`.
- **Resolución de colisión:** 1 celda/m en zonas vóxel (comportamiento actual intacto) y **4 celdas/m** en zonas 3D.
- **Medidas del prototipo**, a copiar tal cual:
  - pared `WALL = 0.25`, puerta `DOOR = 1.4`;
  - puerta: `DOOR_NEAR = 2.2` y `DOOR_OPEN = 100.0`;
  - paso del combo: `STEP = 0.3` m.
- **Interfaz sin scroll a 1280×720.**
- **Tests:**
  - mientras se trabaja, solo el script tocado (`./run_tests.sh res://tests/.../test_x.gd`);
  - antes de cada commit, `./run_tests.sh`;
  - al final, `./run_tests.sh --all` en segundo plano.
- **Tras mover o añadir assets:** `D:/Tools/Godot/Godot_v4.7.2-stable_win64_console.exe --headless --path . --import`.
- Commits con el email personal ya configurado; solo los del plan, al final de cada tarea.

## Puntos de revisión
Comportamientos que ningún test de tarea cubre por sí solo; cada uno tiene su test en la tarea indicada.

1. **Puertas con el radio del jugador:**
   - qué ocurre: la puerta mide 1,4 m y el jugador tiene radio 0,4 m;
   - qué debe pasar: el rasterizado conservador no debe cerrar el hueco, y el jugador cruza todas las puertas de la aldea;
   - test: Tarea 3.
2. **Esquiva contra pared fina:**
   - qué ocurre: una esquiva (`dodge_speed` × su duración) se lanza contra una pared de 0,25 m;
   - qué debe pasar: el jugador no la atraviesa;
   - test: Tarea 2.
3. **Paso del combo contra pared:**
   - qué ocurre: se ataca pegado a una pared;
   - qué debe pasar: el paso adelante no mete al héroe en ella;
   - test: Tarea 6.
4. **Continuar con `prologo_1` terminada:**
   - qué debe pasar: entra en la víspera (plaza) y no arranca `prologo_2`;
   - test: Tarea 7.
5. **Rutas de los paseantes (`walkers`):**
   - qué debe pasar: ningún punto de ruta cae en un mueble, una pared o fuera del mapa en la aldea nueva;
   - test: Tarea 3.

---

### Tarea 1: Assets y datos de la aldea 3D

**Archivos:**
- Crear: `assets/3d/models/` (glb rigueados de `prototypes/hd2d/art/models/`: hero, brann, villager_f, villager_m, soldier y los que usen los PNJ de la aldea), `assets/3d/props/` (los gltf/bin/png de `prototypes/hd2d/art/props/` que use `village.json`), `assets/3d/nature/` y `assets/3d/textures/`, solo lo que use la aldea.
- Crear: `data/zones/pieces_3d.json` con `building_types` y `furniture` de `village.json`, y los modelos de las piezas sueltas.
- Crear: `tools/make_aldea3d.mjs`. Convierte `prototypes/hd2d/data/village.json` en `data/zones/aldea.json` y escribe con `formatJson`.
- Crear: `tools/check_zone3d.mjs`, a partir de `prototypes/hd2d/tools/check_village.mjs`; lee `pieces_3d.json` y la zona.
- Modificar: `data/zones/aldea.json` (reescrito por la herramienta).

**Interfaces que produce (formato de `aldea.json`):**
- Lleva `"style": "3d"` y `name`, `ambience: "atardecer"`, `levels`.
- Del prototipo conserva `size`, `hills`, `paths`, `areas`, `buildings`, `pieces`, `torches` y `scatter`.
- `plants: []` se rellena en la Tarea 3.
- `npcs: [{id, model, at: [m, m], facing}]` con los ids de PNJ del juego: `brann`, `mira`, `panadero`, `cazador`, `anciana_cantora` y los vecinos.
- `quest_points`: `mira_casa`, `colina` y `plaza` (en metros, con su `radius`).
- `entries: {"default": entry}` y `respawn`.
- `spawns: [{"type": "training_dummy", "at": dummy, "count": 1, "radius": 0}]`.
- `walkers` recolocados y `variants: {"vispera": {}}`.
- No lleva `exits`.
- **Posiciones en metros con decimales.**

- [ ] **Paso 1.** Escribir `tools/make_aldea3d.mjs`. Lee `village.json` y añade la tabla de equivalencias de PNJ (id del prototipo → id del juego, con su `model`). Mantiene `walkers` y `quest_points` en una sección fija dentro del propio script.
- [ ] **Paso 2.** Ejecutar `node tools/make_aldea3d.mjs` y `node tools/check_zone3d.mjs data/zones/aldea.json`. Se espera `ok` y ningún solape.
- [ ] **Paso 3.** Copiar los assets a `assets/3d/` y reimportar. Se espera que la importación no dé errores. Los gltf deben llevar sus texturas al lado: si no, se ven morados.
- [ ] **Paso 4.** Commit: `feat(data): 3D village zone data and assets`.

### Tarea 2: Resolución de colisión

**Archivos:**
- Modificar: `sim/collision_map.gd`, `sim/movement.gd:52-105`, `sim/ai/pathfinder.gd`.
- Modificar los 27 sitios que pasan de celda a mundo con `+ 0.5` (`grep -rn "+ 0\.5" sim game net`) en: `sim/ai/spawner.gd`, `sim/npc_db.gd`, `sim/quests/quest_rules.gd`, `sim/walker_path.gd`, `sim/zone_layout.gd`, `game/cutscene_player.gd`, `game/game_session.gd`, `game/zone_map_image.gd`, `game/zone_view.gd` y `net/host_session.gd`.
- Test: `tests/unit/sim/test_collision_resolution.gd`.

**Interfaces que produce** (`CollisionMap`):
- `var resolution: int = 1`: celdas por metro.
- `func to_cell(x: float, z: float) -> Vector2i`: `floori(x * resolution)`.
- `func cell_center(c: Vector2i) -> Vector3`: el centro de la celda en metros (con resolución 1 da `c + 0.5`, como ahora).
- `func point_world(at: Array) -> Vector3`: un punto de los datos pasado a mundo. En vóxel es el centro de su celda de 1 m; en 3D, `Vector3(at[0], 0, at[1])` tal cual.
- `func set_solid_rect(r: Rect2) -> void`: marca sólida toda celda que el rectángulo solape, aunque sea en parte.
- `spawn_point()` y `respawn_point()` usan `cell_center`.
- `size` sigue en metros; la cuadrícula mide `size * resolution`.
- `Movement.move_circle` resuelve contra caras de celda de lado `1.0 / resolution`, con los mismos pasos y sin cambiar la lógica.
- `Pathfinder` construye su `AStarGrid2D` a `size * resolution` y traduce con `to_cell` y `cell_center`.

- [ ] **Paso 1.** Tests:
  - `test_resolution_one_is_unchanged`: con resolución 1, `cell_center(Vector2i(3, 4)) == Vector3(3.5, 0, 4.5)` y `to_cell(3.9, 4.1) == Vector2i(3, 4)`.
  - `test_thin_wall_stops_a_walk`: con resolución 4 y `set_solid_rect(Rect2(5, 0, 0.25, 10))`, `move_circle(Vector3(4, 0, 5), Vector2(3, 0), 0.4, map).x` es `<= 5.0 - 0.4 + 0.001`.
  - `test_thin_wall_stops_a_dodge`: lo mismo con un desplazamiento igual a `balance.dodge_speed * balance.dodge_duration` en un solo `move_circle`.
  - `test_rect_rasterizes_partial_cells`: `set_solid_rect(Rect2(1.1, 1.1, 0.1, 0.1))` marca la celda `Vector2i(4, 4)`.
- [ ] **Paso 2.** `./run_tests.sh res://tests/unit/sim/test_collision_resolution.gd`. Se espera FAIL (no existe `resolution`).
- [ ] **Paso 3.** Implementar las interfaces y sustituir los `+ 0.5` por `cell_center` o `point_world`. Cada sitio elige según tenga una celda (`Vector2i`) o un punto de los datos (`Array`).
- [ ] **Paso 4.** Pasar el test y la suite rápida (`./run_tests.sh`). Las zonas vóxel no deben cambiar nada.
- [ ] **Paso 5.** Commit: `feat(sim): collision maps with a cell resolution`.

### Tarea 3: Disposición 3D en la simulación

**Archivos:**
- Crear: `sim/village_3d.gd`, `class_name Village3D` (solo funciones estáticas, sin nodos).
- Crear: `tools/freeze_plants.gd`. Es un script `-s` de Godot que escribe `plants` en `aldea.json`.
- Modificar: `sim/zone_layout.gd`. `from_dict` reconoce `style == "3d"` y rellena los campos con `Village3D`.
- Tests: `tests/unit/sim/test_village_3d.gd` y `tests/unit/data/test_aldea_3d.gd`.

**Interfaces que produce:**
- En `ZoneLayout`:
  - `var style: String = "voxel"`;
  - `var data3d: Dictionary` (el JSON de la zona más `pieces_3d.json` fusionados);
  - `collision()` devuelve un mapa con `resolution = 4` y todos los `Village3D.colliders(data3d)` aplicados con `set_solid_rect`.
- Las posiciones lógicas de `quest_points`, `entries` y `respawn` se guardan en celdas finas (`to_cell` de los metros), de modo que los consumidores tipados `Vector2i` no cambian.
- `npcs`, `spawns` y `walkers` siguen como `Array` en metros y se leen con `point_world`.
- `Village3D.colliders(d: Dictionary) -> Array[Rect2]`. Es la misma geometría que reúne el prototipo en `colliders` (`prototypes/hd2d/scripts/main.gd`):
  - paredes con hueco de puerta (`_wall_rects`) y muebles (`_furniture`, ancho y fondo intercambiados con rot 90/270);
  - piezas (`_build_piece`), cobertizo, farolas, hoguera y agua (líneas 224, 351, 396, 486, 537, 610, 669, 675, 763);
  - plantas con `collide`;
  - el muñeco no, porque es un monstruo.
- `Village3D.height_at(d: Dictionary, x: float, z: float) -> float` es `ground_h` del prototipo (colinas `0.5 + 0.5·cos`).
- `Village3D.scatter_plants(d: Dictionary) -> Array` porta `_build_vegetation` y `_blocked_for_plants` con su propio `RandomNumberGenerator`, de semilla `scatter[i].seed`. Devuelve `[{kind, at: [x, z], scale, collide}]`.

- [ ] **Paso 1.** Tests:
  - `test_wall_has_door_gap`: en un edificio de prueba de 6×5 con puerta al sur, las celdas del hueco central quedan libres y las de la pared, sólidas.
  - `test_rotated_furniture_swaps_size`: una cama a rot 90 ocupa `size[1]` × `size[0]`.
  - `test_height_on_hill_top`: `height_at` en el centro de una colina vale su `height`.
  - `test_every_door_is_passable` (en `test_aldea_3d.gd`): para cada edificio de `aldea.json`, `move_circle` con radio `balance.player_radius` va de 1,5 m fuera de la puerta a 1,5 m dentro y llega a menos de 0,05 m del destino.
  - `test_walkers_and_npcs_stand_free`: ningún punto de `walkers`, `npcs` ni `quest_points` es sólido.
  - `test_prologo_1_points_exist`: `mira_casa`, `colina` y `plaza` están en `quest_points`, y `brann`, `mira`, `panadero`, `cazador` y `anciana_cantora` en `npcs`.
- [ ] **Paso 2.** Ejecutar los dos scripts. Se espera FAIL.
- [ ] **Paso 3.** Implementar `Village3D` y la rama 3D de `ZoneLayout`.
- [ ] **Paso 4.** Congelar las plantas en los datos:
  - ejecutar `Godot --headless --path . -s tools/freeze_plants.gd`;
  - formatear con `node tools/json_format.mjs data/zones/aldea.json`;
  - comprobar con `node tools/check_zone3d.mjs data/zones/aldea.json`, que debe dar `ok`.
- [ ] **Paso 5.** Pasar los tests y la suite rápida.
- [ ] **Paso 6.** Commit: `feat(sim): 3D zone layout with collisions from its data`.

### Tarea 4: Vista de la zona 3D

**Archivos:**
- Crear: `game/zone_view_3d.gd` (`class_name ZoneView3D extends Node3D`). Coordina el montaje.
- Crear, en `game/village/`:
  - `ground_builder.gd`: terreno, colinas, caminos, agua y hierba;
  - `building_builder.gd`: edificios, interiores, muebles y puertas;
  - `prop_builder.gd`: piezas, farolas, hoguera y cobertizo;
  - `plant_builder.gd`: plantas desde `plants`, con su desvanecido.
- Modificar: `game/game_session.gd:357-376`. `build_zone` crea `ZoneView3D` si `layout.style == "3d"`; `zone_view` pasa a tipo `Node3D`.
- Test: `tests/unit/game/test_zone_view_3d.gd`.

**Interfaces que produce:** `ZoneView3D` ofrece la misma API que `GameSession` usa de `ZoneView`:
- `layout` y `ambience_id`;
- `build_steps(layout: ZoneLayout, quality: int) -> Array[Callable]`, `set_quality(q: int)`, `set_ambience(id: String) -> bool` y `follow(pos: Vector3)`;
- `occluders(cam: Vector3, target: Vector3) -> Array` y `open_houses(indices: Array)`. Equivalen al corte de tejados y paredes del prototipo (`houses`, `cut`).
- `show_gates(log)` y `show_story_pieces(log, quests)` no hacen nada.
- `ground_at(x: float, z: float) -> float` devuelve `Village3D.height_at`.
- Las puertas se abren en `_process` con los actores que pasa `set_actors(nodes: Array)`.
- `GameSession` usa `zone_view.ground_at` para la `y` de avatares y PNJ en zonas 3D, donde hoy usa `ground_y`.

- [ ] **Paso 1.** Tests:
  - `test_builds_aldea_without_errors`: ejecuta todos los `build_steps` de `aldea` y comprueba que hay un `MeshInstance3D` o más, puertas igual a `buildings.size()` y luces de farola igual a `torches.size()`.
  - `test_door_opens_near_actor`: con un actor a 1 m del centro de una puerta y tras 1 s de `_process`, la bisagra gira más de 60° desde su posición cerrada.
  - `test_session_picks_3d_view`: `GameSession.build_zone(ZoneLayout.load_id("aldea"))` crea un `zone_view` que es `ZoneView3D`.
- [ ] **Paso 2.** Comprobar que fallan.
- [ ] **Paso 3.** Portar el código del prototipo. Cambios al portarlo:
  - las rutas `res://art/` pasan a `res://assets/3d/`;
  - no se añade nada a `colliders` (eso ya está en `Village3D`);
  - no queda ni rastro de la misión de demo.
- [ ] **Paso 4.** Pasar los tests y la suite rápida.
- [ ] **Paso 5.** Commit: `feat(game): build 3D zones with the prototype's village builder`.

### Tarea 5: Personajes 3D

**Archivos:**
- Crear: `game/characters/character_rig.gd` (`class_name CharacterRig extends Node3D`).
- Crear: `game/characters/model_rig.gd` (`class_name ModelRig extends CharacterRig`), a partir de `HeroModel` y `NpcModel` del prototipo.
- Modificar:
  - `game/characters/human_rig.gd:2` pasa a `extends CharacterRig`;
  - `game/player_avatar.gd`, `game/npc_avatar.gd`, `game/monster_avatar.gd` y `game/cutscene_player.gd` (los `is HumanRig` pasan a `is CharacterRig`);
  - `data/npcs/*.json` de la aldea (añadir `"model"`) y `data/monsters/training_dummy.json` (`"model": "glb:dummy"`).
- Test: `tests/unit/characters/test_model_rig.gd`.

**Interfaces que produce:**
- `CharacterRig` es la API que `HumanRig` ya tiene, y `ModelRig` la implementa:
  - `play_action(kind: String, combo := false) -> float` y `set_moving_speed(speed_mps: float, move_speed: float)`;
  - `current_action() -> String`, `update(delta: float)`, `overhead_height() -> float`;
  - `set_pose_now(kind: String)`, `set_bow_charging(on: bool)` y `face(dir: Vector2)`.
- `static func ModelRig.create(model_id: String) -> ModelRig` carga `res://assets/3d/models/<id>_rigged.glb`.
- Tabla de acciones del héroe (`play_action`):
  - `melee`: combo `Sword_Regular_A → B → C`; si llega con `combo == true` en menos de 0,6 s tras el anterior, pasa al siguiente; si no, vuelve a A;
  - `dash` y `dodge`: `Roll`;
  - `hurt`: `Hit_Chest`;
  - `die` y `downed`: `Death01`;
  - `cast`, `cast_long` y `shoot`: `Sword_Attack`, apuntado para HD-1;
  - `idle`: `Sword_Idle`;
  - al moverse: `Jog_Fwd`.
- Tabla de los PNJ:
  - `talk`: `Idle_Talking`;
  - `nod`: `Yes`;
  - `give`: `Interact`;
  - trabajo: `TreeChopping`, con la lógica de `post_facing` y `NEAR = 3.5` de `NpcModel`.
- **Elección del rig:**
  - `PlayerAvatar.setup` crea `ModelRig.create("hero")` si `ZoneLayout` de la zona actual es 3D (la sesión lo pasa como argumento `three_d: bool`) y `HumanRig` en otro caso.
  - `NpcAvatar` crea `ModelRig` si el PNJ tiene `model`.

- [ ] **Paso 1.** Tests:
  - `test_hero_combo_advances`: tres `play_action("melee", true)` seguidos dan como `current_action()` `Sword_Regular_A`, `Sword_Regular_B` y `Sword_Regular_C`.
  - `test_hero_roll_and_death`: `dash` → `Roll`; `die` → `Death01`, y `play_action` devuelve más de 0.
  - `test_npc_turns_to_player_and_back`: con `player` a 2 m, deja de trabajar y mira al jugador; a 6 m vuelve a `TreeChopping` con su `post_facing`.
  - `test_avatar_uses_model_rig_in_3d`: `PlayerAvatar.setup(..., three_d = true)` tiene un `rig` que es `ModelRig`.
- [ ] **Paso 2.** Comprobar que fallan.
- [ ] **Paso 3.** Implementar y actualizar los datos.
- [ ] **Paso 4.** Pasar los tests y la suite rápida (los tests de `HumanRig` siguen igual).
- [ ] **Paso 5.** Commit: `feat(game): 3D character rigs for the hero, villagers and the dummy`.

### Tarea 6: Paso adelante del ataque básico

**Archivos:**
- Modificar: `data/balance.json` (`"attack_step_m": 0.3`), `sim/balance.gd` y `sim/combat/combat.gd` (donde arranca el ataque básico del jugador).
- Test: `tests/unit/combat/test_attack_step.gd`.

**Interfaces que produce:**
- Al empezar un ataque básico, el jugador se mueve `attack_step_m` en la dirección de su `facing` mediante `Movement.move_circle`, con su radio y el mapa.
- Solo en zonas con `map.resolution > 1`, para no cambiar el combate vóxel.

- [ ] **Paso 1.** Tests:
  - `test_basic_attack_steps_forward`: tras un ataque básico en un mapa 3D, la posición avanza 0,3 m (±0,01) hacia `facing`.
  - `test_attack_step_stops_at_wall`: pegado a una pared de 0,25 m, la posición no entra en ella.
  - `test_voxel_attack_does_not_step`: en un mapa de resolución 1 no se mueve.
- [ ] **Paso 2.** Comprobar que fallan.
- [ ] **Paso 3.** Implementar.
- [ ] **Paso 4.** Pasar los tests y la suite rápida.
- [ ] **Paso 5.** Commit: `feat(sim): basic attacks step forward in 3D zones`.

### Tarea 7: Misiones activas y «Continuará»

**Archivos:**
- Crear: `data/quests/active.json`, con `{"quests": ["prologo_1"]}`.
- Modificar:
  - `sim/quests/quest_db.gd`: `load_default()` solo carga las activas, y `validate` solo revisa esas y sus escenas;
  - `sim/quests/quest_rules.gd:225` (`_apply`): con `od.end == "continuara"` emite `["quest_end", p.id, "continuara"]`;
  - `data/quests/prologo_1.json`: el `on_done` de la misión pasa a `{"end": "continuara"}`;
  - `game/main.gd`: muestra el aviso y vuelve al título;
  - `ui/`: nueva `ui/to_be_continued_overlay.gd`, de pantalla completa, sin scroll, que se cierra con cualquier tecla.
  - `data/texts`: `UI_TO_BE_CONTINUED` = «Continuará…».
- Tests: `tests/integration/test_prologue.gd` (adaptado) y `tests/unit/data/test_quests_data.gd`.

**Interfaces que produce:**
- `QuestDB.active_ids() -> Array[String]`.
- La señal `GameSession.story_ended(kind: String)`.
- Al cargar una partida con `prologo_1` terminada, la sesión la pone en `aldea~vispera` en `quest_points.plaza` y muestra el aviso una vez.

- [ ] **Paso 1.** Tests:
  - `test_the_prologue` (adaptado): recorre `prologo_1` en el mapa nuevo y termina con el evento `quest_end` `continuara`, sin que arranque `prologo_2`.
  - `test_only_active_quests_load`: `QuestDB.load_default().get_quest("prologo_2")` está vacío.
  - `test_finished_save_lands_on_the_plaza`: un jugador con `prologo_1` en `done` entra en la instancia `aldea~vispera`, a menos de 4 m de `plaza`.
  - `test_a_guest_never_lands_in_the_hosts_moment` sigue pasando sin cambios.
- [ ] **Paso 2.** Comprobar que fallan.
- [ ] **Paso 3.** Implementar.
- [ ] **Paso 4.** Pasar los tests y la suite rápida.
- [ ] **Paso 5.** Commit: `feat(quests): only active quests, the eve ends in "to be continued"`.

### Tarea 8: Escenas y diálogos en el plano nuevo

**Archivos:**
- Modificar:
  - `data/cutscenes/prologo_colina.json` y `prologo_fiesta.json`: actores y cámara en metros sobre el plano nuevo. La colina tiene su centro en [31, 11.5] y la plaza en [44, 34]; las alturas de cámara se suman a `height_at`;
  - `game/cutscene_player.gd`: `_cell` usa `map.point_world` y la altura de la zona 3D;
  - `data/dialogues/prologo_*.json` y `data/texts`: solo si nombran lugares que ya no existen.
- Herramienta de comprobación: `tools/shot.gd` del juego (o `tests/helpers/render_shot.gd`), con una captura por escena en `D:/Thalandor3D/capturas/hd0/`.
- Test: `tests/unit/data/test_prologue_art.gd` (adaptado).

- [ ] **Paso 1.** Test `test_eve_scenes_stand_free`: los `at` de los actores de `prologo_colina` y `prologo_fiesta` caen en celdas libres de `aldea` y a menos de 8 m de su punto (`colina` o `plaza`).
- [ ] **Paso 2.** Comprobar que falla.
- [ ] **Paso 3.** Recolocar las escenas.
- [ ] **Paso 4.** Hacer las capturas y revisarlas: los actores tienen que verse en el cuadro, sobre el suelo.
- [ ] **Paso 5.** Revisar con grep los diálogos de `prologo_1` en busca de lugares (`pozo`, `carro`, `tiendas`…) y ajustar los textos que no encajen.
- [ ] **Paso 6.** Pasar los tests y la suite rápida.
- [ ] **Paso 7.** Commit: `feat(data): eve scenes placed on the new village`.

### Tarea 9: Título, partida única y borrado de partidas

**Archivos:**
- Borrar: `ui/character_create_screen.gd` y `ui/character_select_screen.gd` (con sus `.uid`), sus tests, y lo que solo usaban ellas en `game/menu_scene.gd`.
- Modificar:
  - `ui/title_screen.gd`: botones **Nueva partida**, **Continuar** (solo si hay partida), **Unirse a un grupo**, Opciones, Créditos y Salir;
  - `game/main.gd`: quitar `_show_select`, `_show_create`, `_on_create_requested`, `_on_select_*` y los de importar/exportar (`main.gd:876-1070`), y añadir `_on_new_game` y `_on_continue`;
  - `save/character_data.gd`: `VERSION := 9` y `MIN_VERSION := 9`;
  - `save/character_store.gd`: nueva `purge_old() -> int`.
- Tests: `tests/unit/save/test_character_store.gd` (o el que cubra `retire_old`) y `tests/slow/test_main_flow.gd`.

**Interfaces que produce:**
- `CharacterStore.purge_old() -> int`:
  - borra los archivos con versión menor que `MIN_VERSION` y todo `OLD_DIR`;
  - devuelve cuántos ha borrado;
  - se llama al arrancar en lugar de `retire_old`.
- `CharacterStore.the_one() -> CharacterData` devuelve la única partida, o `null` si no hay.
- **Nueva partida:**
  - si ya hay una, pide confirmación con el diálogo existente («Se borrará la partida actual»);
  - crea el personaje con `CharacterCatalog.DEFAULT_CLASS`, apariencia fija `{}` y el nombre `"Protagonista"` (texto en `data/texts`).
- La señal `TitleScreen.continue_requested()`.

- [ ] **Paso 1.** Tests:
  - `test_purge_deletes_old_saves`: un archivo de versión 8 y otro en `OLD_DIR` desaparecen, y uno de versión 9 sigue.
  - `test_new_game_enters_the_eve` (en `test_main_flow.gd`): Nueva partida da una sesión en `aldea~vispera` con `prologo_1` activa.
  - `test_continue_hidden_without_save`.
- [ ] **Paso 2.** Comprobar que fallan.
- [ ] **Paso 3.** Implementar y borrar lo que sobra. `grep -rn "CharacterCreateScreen\|CharacterSelectScreen" .` debe quedar vacío.
- [ ] **Paso 4.** Pasar los tests y la suite rápida. El título no debe necesitar scroll a 1280×720 (con el render de prueba existente, si lo hay).
- [ ] **Paso 5.** Commit: `feat(ui): single save with new game and continue; drop character creation`.

### Tarea 10: Mundo desactivado, limpieza y documentación

**Archivos:**
- Modificar:
  - `game/main.gd` y `ui/`: quitar la Arena y los accesos de prueba del menú;
  - los tests de flujo de otras zonas y de `prologo_2`/`prologo_3` (`tests/integration/test_prologue_4.gd`, `tests/slow/test_aldea_goblin.gd`, `test_espora.gd`, `test_zone_build.gd` en lo que toque a `aldea`, `tests/unit/net/test_moments.gd` en lo que dependa de `asalto`): `pending("HD-2: <motivo>")` al principio de cada test afectado.
- Borrar del prototipo:
  - `prototypes/hd2d/data/village.json`, `prototypes/hd2d/tools/check_village.mjs` y la aldea y la misión de demo de `prototypes/hd2d/scripts/main.gd` (se queda la escena mínima que necesitan `shot.gd` y el palacio);
  - de `prototypes/hd2d/art/`, lo ya copiado a `assets/3d/` que el prototipo ya no use.
- Documentación:
  - `docs/GDD/11` (arte), `docs/GDD/14` (hoja de ruta: HD-0 [Implementado]) y `docs/GDD/15` (decisiones abiertas);
  - una nota nueva `docs/Decisiones/D-030 Protagonista único, partida única y mundo por tramos.md`, enlazada en `Índice de decisiones.md`;
  - `docs/Planes/Planes.md`, `README.md` y `docs/GDD/Registro de cambios.md` (al publicar).

- [ ] **Paso 1.** Marcar los tests pendientes y quitar la Arena del menú.
- [ ] **Paso 2.** Limpiar el prototipo y reimportar.
- [ ] **Paso 3.** Lanzar `./run_tests.sh --all` en segundo plano. Se espera que todo pase, salvo los pendientes marcados.
- [ ] **Paso 4.** Actualizar la documentación.
- [ ] **Paso 5.** Commit: `chore: disable the rest of the world until its stretch; docs for HD-0`.
- [ ] **Paso 6.** Pedir al usuario la prueba de juego: Nueva partida → `prologo_1` completa → «Continuará» → Continuar.
