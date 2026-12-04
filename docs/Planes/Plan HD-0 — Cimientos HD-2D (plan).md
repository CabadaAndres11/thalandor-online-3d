---
tags: [plan]
plan: HD-0
fecha: 2026-12-03
estado: obsoleto (ver D-027; rehacer)
---
# Plan HD-0 — Cimientos HD-2D: plan de implementación

> **Para quien lo ejecute:** se ejecuta en nativo en el chat (norma 5 del proyecto), tarea a tarea con `superpowers:executing-plans`. Los pasos usan casillas (`- [ ]`).

**Objetivo:** dejar lista la base técnica y de arte HD-2D (sprites por capas, escenario HD, cámara y ambientes, revisión) con cuerpos y cabezas de raza, visibles en el visor y en una zona de pruebas.

**Arquitectura:** los generadores en Node (`tools/art2d/`) leen datos de `data/sprites/` y `data/materials/` y escriben PNG y glTF en `assets/`. En el juego, `SpriteRig` sustituye a `HumanRig` con la misma interfaz pública. `ZoneView` dibuja en HD-2D las zonas marcadas con `"style": "hd2d"`. `sim/` y `net/` no cambian, salvo el campo `style` de `ZoneLayout` y los comandos de prueba.

**Tecnología:** Godot 4.7 (GDScript, shaders), Node 20 (`node:test`), GUT.

**Spec:** [[Plan HD-0 — Cimientos HD-2D (spec)]]. El prototipo `prototypes/hd2d` es la referencia de aspecto: luz, desenfoque, mezcla del suelo y texturas.

## Restricciones globales
- Lienzo de personaje **24×32 px**; hojas de **3 filas** (abajo, arriba, lado; el otro lado en espejo).
- Fotogramas: reposo 4, andar 6, ataque 5, esquiva 4, conjuro 5, daño 2, muerte 5.
- Alturas: humano, elfo y ogro 32 px; enano 26 px. El ogro es más ancho y usa el mismo lienzo.
- Texturas HD: 512 px por cada 2 m (256 px/m), tileables, con mapa de normales `_n`.
- Contorno: el color de la zona oscurecido un 72 % hacia `#18 0e 1a`; luz desde arriba a la izquierda.
- Cámara: sin modo tercera persona, sin F9 y yaw 0 en todo el juego.
- Relieve: desnivel caminable como pendiente; más de **0,6 m** entre casillas es un muro de roca.
- Textos del juego en `data/texts/textos.csv` (español); código y commits en inglés; JSON compactos (`node tools/json_format.mjs`).
- Tests: el script tocado mientras se trabaja; `./run_tests.sh` antes de cada commit; los de más de 5 s van a `tests/slow/`.

## Foco de revisión
1. **Pieza sin dibujo en una dirección o animación:** el generador falla con el nombre de la pieza; nunca sale una hoja con huecos. Test en la tarea 2.
2. **Apariencia guardada con un estilo de pelo o raza sin sprite:** `SpriteRig` usa el valor por defecto y avisa, sin romperse. Test en la tarea 6.
3. **Escena (cutscene) con un actor `SpriteRig`:** las poses y el andar de las escenas funcionan igual que con `HumanRig`. Test en la tarea 7.
4. **Zona sin `style`:** se dibuja en vóxel, como hasta ahora. Test en la tarea 7.
5. **Calidad Baja en una zona HD-2D:** sin niebla volumétrica ni oclusión ambiental, pero con desenfoque y bloom. Test en la tarea 12.

---

### Tarea 1: Datos de piezas y esqueleto 2D

**Archivos:**
- Crear: `tools/art2d/sprite_data.mjs`, `data/sprites/skeleton/humanoid.json`
- Test: `tools/art2d/tests/sprite_data.test.mjs`

**Interfaces:**
- Produce: `loadPiece(path) -> {id, layer, palette: {zona: [hex×3-4]}, dirs: {down, up, side: {rows: string[], anchor: [x,y]}}}` y `loadSkeleton(path) -> {anims: {nombre: {frames: n, dirs: {down|up|side: [{joints: {head, hand_r, hand_l, foot_r, foot_l, body}: [x,y]}]}}}}`.
- Formato de pieza: cada carácter de `rows` es `.` (transparente) o una letra `<zona><tono>` de la leyenda de la pieza, por ejemplo `s1` para piel tono 1. La leyenda va en la cabecera del archivo.

- [ ] Test: `loadSkeleton` del humanoide devuelve las 7 animaciones con los fotogramas de las restricciones globales, y cada fotograma trae las 6 articulaciones en las 3 direcciones.
- [ ] Test: `loadPiece` rechaza una fila de ancho distinto y un carácter que no está en la leyenda, con un error que nombra pieza, dirección y fila.
- [ ] Implementar ambas funciones y escribir `humanoid.json` (posiciones de articulación por fotograma: balanceo al andar, adelanto del brazo al atacar, agacharse al esquivar, brazos arriba al lanzar).
- [ ] `node --test tools/art2d/tests/` en verde. Commit `feat(art2d): sprite piece and 2D skeleton data`.

### Tarea 2: Compositor de hojas

**Archivos:**
- Crear: `tools/art2d/compose.mjs`, `tools/art2d/png.mjs` (lector y escritor de PNG; se puede reutilizar `tools/art/png.mjs` si ya lee)
- Test: `tools/art2d/tests/compose.test.mjs`

**Interfaces:**
- Consume: la tarea 1.
- Produce: `composeSheet(pieces: Piece[], skeleton, anim: string) -> {color: Img, zones: Img}`. Es una hoja de `frames×24` por `3×32` px. `zones` guarda en el canal R el índice de zona y en G el tono, para recolorear en el juego.
- Produce: `buildSprites(outDir)`, que escribe `assets/sprites/<pieza>/<anim>.png` y `<anim>_zones.png` para cada pieza de `data/sprites/`.
- Orden de capas por dirección: abajo = brazo trasero, cuerpo, piernas, cabeza, pelo, brazo delantero; arriba = brazo delantero detrás y el pelo por encima de la cabeza; lado = brazo lejano detrás del cuerpo y el cercano delante.

- [ ] Test: tamaño de la hoja por animación; un píxel transparente que toca la pieza sale con el color de contorno de las restricciones globales.
- [ ] Test: una pieza anclada en `head` sigue a la articulación en cada fotograma (comparar la posición de su primer píxel opaco con `joints.head`).
- [ ] Test (foco de revisión 1): una pieza sin dirección `up` hace fallar `buildSprites` con un mensaje que contiene el id de la pieza.
- [ ] Implementar. Sombreado: el tono de zona `n` se aclara en el borde superior izquierdo de cada pieza y se oscurece en el inferior derecho, sin inventar colores fuera de la paleta.
- [ ] Tests en verde. Commit `feat(art2d): layered sheet compositor with outline and zone maps`.

### Tarea 3: Cuerpos de hombre y mujer

**Archivos:**
- Crear: `data/sprites/body/male.json`, `data/sprites/body/female.json`, `data/sprites/arms/{male,female}.json`, `data/sprites/clothes/shirt.json`, `data/sprites/clothes/trousers.json`
- Test: `tools/art2d/tests/bodies.test.mjs`

**Interfaces:**
- Produce: las ids `body_male`, `body_female`, `arms_male`, `arms_female`, `shirt_basic`, `trousers_basic`. Zonas de paleta: `skin`, `cloth1`, `cloth2`, `leather`.

- [ ] Test: con cada cuerpo, todas las animaciones caben en el lienzo (ningún píxel opaco fuera de 24×32) y los pies tocan la fila 31 en reposo.
- [ ] Dibujar las piezas: proporción de unas 3 cabezas, brazos aparte y manos de 2×2 px.
- [ ] `node tools/art2d/build.mjs` genera las hojas. Tests en verde. Commit `feat(art2d): male and female bodies with base animations`.

### Tarea 4: Razas completas, pelos, barbas, ojos y marcas

Cada raza conserva **todo** lo que hoy la distingue en `data/characters/races.json` y `appearance.json`, no solo la cabeza.

**Archivos:**
- Crear: `data/sprites/heads/{human,elf,dwarf,ogre,lizard}.json`, `data/sprites/race_parts/{ears_elf,nose_dwarf,tusks_ogre,tail_lizard}.json`, `data/sprites/bodies_race/{dwarf,ogre,lizard}_*.json` (variantes de cuerpo donde la silueta cambia), `data/sprites/hair/*.json`, `data/sprites/beard/*.json`, `data/sprites/eyes/*.json`, `data/sprites/marks/*.json`, `data/sprites/races.json`
- Test: `tools/art2d/tests/races.test.mjs`

**Interfaces:**
- Produce: `races.json` → `{raza: {head, body, height_px, widen_px, parts: [ids], skin_pattern?}}`.
  - **Humano:** la base, de 32 px.
  - **Elfo:** 32 px, más esbelto (1 px menos de ancho en torso y brazos) y con orejas largas `ears_elf`. Las capuchas y los yelmos cerrados las ocultan, como hoy.
  - **Enano:** **26 px**, con torso y brazos más anchos (+1 px por lado), piernas más cortas, cabeza algo mayor y nariz `nose_dwarf`. Cuerpo propio (`dwarf_male`/`dwarf_female`) con sus mismas animaciones, porque las piernas cortas cambian el andar.
  - **Ogro:** llena el lienzo, con hombros y torso +2 px por lado, cabeza propia (mandíbula, ceja gruesa) y `tusks_ogre`. Cuerpo propio (`ogre_*`).
  - **Lagarto:** cabeza propia (hocico, ojos de reptil) y **cola `tail_lizard` como capa animada**, que se balancea al andar y va detrás del cuerpo de frente, delante de espaldas y a un lado de perfil. Lleva un **patrón de escamas** (`skin_pattern: "scales"`) en el mapa de zonas, que el shader tiñe con el color de piel.
- **Colores de piel por raza:** el shader usa los de `appearance.json` filtrados por `races` (los grises y verdes del ogro, los verdes, jade, arena, óxido, negro azulado y albino del lagarto). Cada color base se convierte en una rampa de 4 tonos con la misma fórmula para todas las razas.
- Produce: la id de cada estilo actual de pelo (`hair_<estilo>`), barba (`beard_<estilo>`), ojos (`eyes_<estilo>`) y marcas (`marks_<estilo>`), con el mismo nombre que en la apariencia guardada.

- [ ] Test: en reposo hacia abajo, la altura opaca es de 26 px para el enano y de 32 px para el humano; el ogro es 4 px más ancho que el humano y el elfo 2 px más estrecho.
- [ ] Test: el lagarto tiene la capa `tail_lizard` en las 7 animaciones y las 3 direcciones, y está detrás del cuerpo en «abajo» y delante en «arriba».
- [ ] Test: cada color de piel de `appearance.json` produce una rampa de 4 tonos ordenada de claro a oscuro, y las rampas del ogro y del lagarto salen de sus propios colores.
- [ ] Test: cada estilo de pelo, barba, ojos y marcas de la apariencia actual tiene su pieza sprite.
- [ ] Dibujar y generar. Tests en verde. Commit `feat(art2d): full races (bodies, parts, tail, skin ramps), hair, beards, eyes and marks`.

### Tarea 5: Láminas de revisión

**Archivos:**
- Crear: `tools/art2d/sheet.mjs`
- Test: `tools/art2d/tests/sheet.test.mjs`

**Interfaces:**
- Produce: `node tools/art2d/sheet.mjs <pieza|raza|todo> [--anim walk]`, que escribe `build/laminas/<nombre>.png`: cada fotograma ampliado ×6 sobre un fondo gris medio, con el número `fila.columna` encima, y una fila por raza cuando se pide una raza o `todo`.

- [ ] Test: las dimensiones de la lámina para una animación de 6 fotogramas y 3 filas coinciden con lo esperado; el número `2.4` aparece en la celda de la fila 2, columna 4 (comparar la región del rótulo con un patrón de dígitos de 3×5).
- [ ] Implementar (dígitos con una fuente propia de 3×5 px). Tests en verde. Commit `feat(art2d): numbered review sheets`.

### Tarea 6: `SpriteRig` y shader de paleta

**Archivos:**
- Crear: `game/sprites/sprite_rig.gd`, `game/sprites/sprite_palette.gdshader`, `game/sprites/sprite_catalog.gd`
- Test: `tests/unit/game/test_sprite_rig.gd`

**Interfaces:**
- Consume: las hojas de las tareas 2 a 4; los colores de la apariencia (`appearance.skin`, `.hair_color`, `.eyes`, `.race`, `.hair`, `.body`).
- Produce: `class_name SpriteRig extends Node3D` con la **misma interfaz pública que `HumanRig`**: `static create(class_id, appearance, catalog = null, upgrade = "", gear = []) -> SpriteRig`, `static build(look) -> SpriteRig`, `set_moving_speed(speed_mps, move_speed)`, `play_action(kind, combo = false) -> float`, `set_pose_now(kind)`, `action_progress() -> float`, `current_action() -> String`, `current_animation() -> String`, `update(delta)`, `height() -> float`, `overhead_height() -> float`, `walk_rate() -> float`, `set_facing(dir: Vector2)`.
- Las acciones de `HumanRig.ACTIONS` que no tengan animación propia se asignan en `SpriteRig.ACTION_ANIM` (por ejemplo, todos los golpes van a `attack` y los conjuros a `cast`).
- Cada capa es un `Sprite3D` billboard Y con `pixel_size = 1/16`, `alpha_cut = DISCARD`, sombra proyectada y el shader de paleta (uniformes: `zones` textura, `palette` 8×4 colores, `flash: float`, `alpha: float`).

- [ ] Test: con `set_facing(Vector2(0, -1))` el orden de dibujo (`sorting_offset`) es el de la dirección «arriba» de la tarea 2; con `(-1, 0)` usa la fila de lado con `flip_h`.
- [ ] Test: andando a la velocidad de paso, el fotograma avanza por los 6 de `walk` en `1/walk_rate()` segundos; `play_action("slash")` pasa a `attack` y vuelve a `idle` al acabar.
- [ ] Test (foco de revisión 2): una apariencia con `hair: "inexistente"` crea el rig con el pelo por defecto y `push_warning`, sin error.
- [ ] Implementar. `./run_tests.sh res://tests/unit/game/test_sprite_rig.gd` en verde. Commit `feat(sprites): SpriteRig with palette shader`.

### Tarea 7: Estilo por zona y avatares que eligen rig

**Archivos:**
- Modificar: `sim/zone_layout.gd` (campo `style: String = "voxel"` leído del JSON), `game/player_avatar.gd`, `game/npc_avatar.gd`, `game/cutscene_actor.gd`, `game/cutscene_player.gd`, `game/game_session.gd:638-640`
- Test: `tests/unit/sim/test_zone_layout_style.gd`, `tests/unit/game/test_avatar_rig_choice.gd`

**Interfaces:**
- Produce: `RigFactory.make(style: String, class_id, appearance, upgrade, gear) -> Node3D` y `RigFactory.make_look(style, look) -> Node3D` en `game/sprites/rig_factory.gd`; `"hd2d"` → `SpriteRig`, cualquier otro valor → `HumanRig`.
- Los `is HumanRig` de `cutscene_player.gd` pasan a comprobar `has_method("play_action")` o `has_method("set_moving_speed")`.

- [ ] Test (foco de revisión 4): un JSON de zona sin `style` da `"voxel"`; con `"hd2d"` da `"hd2d"`.
- [ ] Test: `RigFactory.make("hd2d", …)` devuelve `SpriteRig`, y con `"voxel"` devuelve `HumanRig`.
- [ ] Test (foco de revisión 3): `CutscenePlayer` mueve y posa un actor con `SpriteRig` (pose `kneel`, andar a 3 m/s) sin errores, y `current_animation()` cambia.
- [ ] Implementar. Los avatares piden el rig al cambiar de zona según `layout.style`. Suite rápida en verde. Commit `feat(game): choose voxel or sprite rig by zone style`.

### Tarea 8: Cámara HD-2D

**Archivos:**
- Modificar: `game/iso_camera.gd`, `game/input_setup.gd` (quitar `toggle_camera`) y los textos de ayuda que mencionan F9
- Test: los tests existentes de la cámara (`grep -rl IsoCamera tests/`) se adaptan

**Interfaces:**
- Produce: `IsoCamera` sin `Mode` ni `THIRD`. Constantes `PITCH := 55.0`, `YAW := 0.0`, `DISTANCE := 18.0`, `MIN := 12.0`, `MAX := 24.0`, `FOV := 40.0`.

- [ ] Ajustar los tests: no existe `toggle_mode` y el yaw es 0.
- [ ] Implementar. Mantener `bounds`, `inset` y el acercamiento al hablar. Suite rápida en verde. Commit `feat(camera): single HD-2D front camera, drop third person`.

### Tarea 9: Texturas HD por código

**Archivos:**
- Crear: `tools/art2d/materials.mjs`, `data/materials/materials.json` (paleta y parámetros de cada material)
- Test: `tools/art2d/tests/materials.test.mjs`

**Interfaces:**
- Produce: `assets/textures/hd/<id>.png` y `<id>_n.png` de 512×512 para `grass`, `dirt`, `cobble`, `stone_wall`, `rock_cliff`, `wood`, `plaster_timber`, `roof_tiles`, `roof_thatch`, `marble`, `carpet`. Los patrones salen de `prototypes/hd2d/tools/make_hd.mjs` y `make_palace.mjs`, con los colores pasados a `materials.json`. Se añade `rock_cliff` para los muros del relieve.
- Godot importa estas texturas con mipmaps; las `_n` se marcan como mapa de normales en su `.import`.

- [ ] Test: cada textura es tileable (la columna 0 y la 511 difieren menos de 24 por canal de media, y lo mismo las filas) y mide 512×512.
- [ ] Implementar. Tests en verde. Commit `feat(art2d): code-generated HD material textures`.

### Tarea 10: Suelo HD y relieve con pendientes y muros

**Archivos:**
- Crear: `game/visual/ground_hd.gdshader`, `game/visual/hd_ground.gd`
- Modificar: `game/zone_view.gd` (rama `layout.style == "hd2d"` en `_build_ground`)
- Test: `tests/unit/game/test_hd_ground.gd`

**Interfaces:**
- Produce: `HdGround.splat_image(layout: ZoneLayout, px_per_cell := 8) -> Image`, con R = tierra, G = camino, B = agua y bordes irregulares por ruido (como `make_hd.mjs`). `HdGround.mesh(layout) -> ArrayMesh`: rejilla de 0,5 m con la altura de `layout.height_at`, suavizada donde el desnivel entre casillas es ≤ 0,6 m. `HdGround.cliffs(layout) -> Array[Dictionary]`: `{from: Vector2i, to: Vector2i, height: float}` donde el desnivel es mayor, que se dibujan como paredes con `rock_cliff`.

- [ ] Test: en una zona de prueba con un camino horizontal de ancho 3, el píxel central del camino tiene G > 200 y un píxel a 4 casillas tiene G < 30.
- [ ] Test: una meseta de 2 m con `slope` sale como pendiente (sin muros) y una sin `slope` produce muros en su contorno; ninguna altura de la malla en una casilla difiere de `height_at` en más de 0,05.
- [ ] Implementar. Tests en verde. Commit `feat(zones): HD ground blend and relief slopes with cliff walls`.

### Tarea 11: Modelos 3D por código y vegetación HD

**Archivos:**
- Crear: `tools/art2d/models.mjs` (primitivas, extrusión y escritura glTF), `tools/art2d/vegetation.mjs`, `data/zones/pieces_hd.json`, `game/visual/foliage_wind.gdshader`
- Modificar: `game/zone_view.gd` (en HD-2D, las piezas se buscan en `pieces_hd.json`; si una pieza no está, se dibuja la vóxel y se avisa)
- Test: `tools/art2d/tests/models.test.mjs`, `tests/unit/game/test_pieces_hd.gd`

**Interfaces:**
- Produce: `assets/models/hd/<id>.glb` del primer lote: `house_small`, `house_timber`, `house_stone`, `well`, `fence`, `lantern_post`, `cart`, `crates`, `bench`. Las huellas coinciden con las de las piezas vóxel del mismo id, para que `CollisionMap` no cambie.
- Produce: `assets/textures/hd/tree_oak.png`, `tree_pine.png`, `bush.png` y `grass_clump.png` (billboards). El shader de viento mueve la copa según la altura del píxel en la textura.

- [ ] Test (Node): cada `.glb` se lee como glTF 2.0 válido y su caja en planta coincide con la huella de `data/zones/pieces.json` con ±0,1 m.
- [ ] Test (GUT): `ZoneView` en HD-2D, con una pieza sin entrada en `pieces_hd.json`, la dibuja en vóxel y lo registra.
- [ ] Implementar. Tests en verde. Commit `feat(art2d): code-built HD models and foliage billboards`.

### Tarea 12: Ambientes y oclusión HD-2D

**Archivos:**
- Modificar: `game/visual/ambience.gd`, `game/visual/ambience_builder.gd`, `data/ambiences/*.json` (bloque `hd2d`)
- Crear: `game/visual/occluder_fade.gd`
- Test: `tests/unit/game/test_ambience_hd2d.gd`, `tests/unit/game/test_occluder_fade.gd`

**Interfaces:**
- Produce: un bloque opcional `"hd2d": {"dof_near": m, "dof_near_fade": m, "dof_far": m, "dof_far_fade": m, "dof_amount": f, "saturation": f}` en cada ambiente, que solo se aplica en zonas HD-2D. Valores de partida (exteriores): near 9/4, far 21/9, amount 0,14, saturation 1,2.
- Produce: `OccluderFade.update(cam_pos, target, nodes)`, que lleva a alfa 0,3 los modelos HD entre la cámara y el jugador y los devuelve a opaco.

- [ ] Test (foco de revisión 5): con calidad Baja en HD-2D, el `Environment` resultante tiene `volumetric_fog_enabled == false` y `ssao_enabled == false`, pero `CameraAttributesPractical.dof_blur_far_enabled == true` y `glow_enabled == true`.
- [ ] Test: una casa entre la cámara y el jugador llega a alfa ≤ 0,35 en 1 s y vuelve a 1 al salir de la línea.
- [ ] Implementar y rellenar el bloque `hd2d` en todos los ambientes. Tests en verde. Commit `feat(visual): HD-2D ambiences and occluder fade`.

### Tarea 13: Zona de pruebas y visor

**Archivos:**
- Crear: `data/zones/prueba_hd.json` (unas 40×40 casillas de aldea con caminos, una colina con pendiente, una meseta con muro, agua y el primer lote de modelos), `game/sprites/sprite_viewer.gd`, `game/sprites/sprite_viewer.tscn`
- Modificar: `net/host_session.gd` (comandos `/zona prueba_hd` si no existe un comando para ir a una zona, y `/visor`), `data/texts/textos.csv` (`ZONE_PRUEBA_HD` y los textos del visor)
- Test: `tests/integration/test_prueba_hd.gd`, `tests/unit/game/test_sprite_viewer.gd`

**Interfaces:**
- Produce: `/visor` abre una escena con un `SpriteRig` en el centro y un panel sin scroll a 1280×720: cuerpo, raza, pelo, colores de piel, pelo y ojos, animación, dirección (o giro automático) y ambiente.

- [ ] Test (integración): la zona `prueba_hd` se carga en HD-2D, el jugador aparece con `SpriteRig` y puede andar hasta el otro extremo sin chocar con nada inesperado.
- [ ] Test: el visor cambia de raza y de animación y `current_animation()` lo refleja; el panel cabe en 1280×720.
- [ ] Implementar. Suite rápida en verde. Commit `feat: HD-2D test zone and sprite viewer`.

### Tarea 14: Documentación y revisión final

**Archivos:**
- Modificar: `docs/GDD/11 Arte y audio.md`, `docs/GDD/03 Cámara y controles.md` (sin F9), `docs/GDD/06 Mundo.md` (`style` y relieve HD), `docs/Planes/Planes.md`, `tools/art2d/README.md` (cómo añadir una pieza y generar láminas)

- [ ] Actualizar estados: guía HD-2D **[En curso]** (cimientos **[Implementado]**).
- [ ] `./run_tests.sh --all` en segundo plano, en verde.
- [ ] Revisión final de la rama con un revisor nuevo (`superpowers:requesting-code-review`) y corrección de lo que salga.
- [ ] Láminas de cuerpos y razas en `build/laminas/` para que el usuario las revise, junto con el visor y la zona de pruebas.
- [ ] Commit `docs: HD-0 foundations`.

---
← [[Planes]]
