---
tags: [plan]
plan: 9
fecha: 2026-11-30
estado: borrador
---
# Plan 9 — La mansión zombie: implementación

> Ejecución nativa en el chat (norma 5), con superpowers:executing-plans. Los pasos usan casillas `- [ ]`.

**Objetivo:** primera misión secundaria, «La mansión zombie», con dos zonas nuevas (cementerio y mansión), tres no muertos y el ajuste de la historia (acólito sin nombre y Vaelthar).

**Arquitectura:** todo el contenido va como datos (`data/zones`, `data/monsters`, `data/abilities/monsters.json`, `data/quests`, `data/dialogues`, `data/cutscenes`, `data/npcs`, `data/ambiences` y `textos.csv`). En `sim/` solo hay tres cambios de reglas pequeños:
- el respawn propio de los jefes;
- la pausa de reaparición mientras la misión está en curso;
- el PNJ que muere para quien recibe su misión.

El arte se genera con los scripts de `tools/art`.

**Tecnología:** Godot 4 con GDScript, GUT para los tests y Node para los generadores de arte.

**Spec:** [[Plan 9 — La mansión zombie (spec)]]

## Restricciones globales
- Siempre «Zombie», con esa grafía, en textos, nombres y misión. Los textos van en español en `data/texts/textos.csv`; el código y los commits, en inglés.
- **Niveles:** el cementerio y la mansión, 10–15.
- **Reapariciones:** zombies cada 60 s, Heraldos cada 180 s y Reina cada 300 s.
- **Recompensas:** `{"levels": 1, "gold": 300}`. Más `"title": "TITLE_REINA_NO_MUERTOS"` y `"set_item": "reina_no_muertos"`, que se anotan y no se aplican hasta los planes 10 y 12.
- **Identificadores:**
  - zonas `cementerio` y `mansion`;
  - monstruos `zombie`, `undead_herald` y `undead_queen`;
  - misión `mansion_zombie`;
  - PNJ `noble_herido`;
  - escena `mansion_reina`;
  - el monstruo `heraldo` pasa a ser `acolito_asalto`.
- **Interfaz sin scroll** a 1280×720. El JSON va compacto (`node tools/json_format.mjs`).
- **Tests:** mientras se trabaja, solo los scripts que se tocan; antes de cada commit, `./run_tests.sh`.

## Puntos de revisión
1. **Grupo con la misión en pasos distintos:** quien ya mató a los Heraldos no debe volver a encontrarlos en la puerta mientras otro del mundo siga en el paso 3. La pausa cuenta a cualquier jugador con la misión en el paso 3 o 4.
2. **Reina muerta por otro jugador sin la misión:** el kill cuenta a los del grupo que estén a 30 m (regla actual). Si no hay nadie así, se espera el respawn de 5 min. No debe quedar ninguna misión sin enemigo.
3. **Volver a entrar en la mansión durante el paso 4:** la escena solo se ve una vez por jugador, que es lo que hace `on_done.scene`.
4. **Noble muerto:** un jugador sin la misión lo ve vivo y con «!»; quien la tiene o ya la terminó lo ve tumbado, sin cartel ni diálogo. Debe aguantar una recarga de zona y una partida cargada.
5. **Bolsa llena al vencer a la Reina:** la misión no da objetos ahora, así que no puede bloquearse. Un test lo comprueba.

---

### Tarea 1: Acólito del asalto sin nombre y Vaelthar en la historia
**Archivos:**
- Renombrar `data/monsters/heraldo.json` → `acolito_asalto.json` (`id`; el texto `MON_HERALDO` pasa a `MON_ACOLITO_ASALTO`, con el mismo valor «Acólito»).
- Cambiar `heraldo` por `acolito_asalto` en `data/cutscenes/prologo_huida.json`, `prologo_secuestro.json`, `data/quests/prologo_2.json`, `data/zones/aldea.json`, `game/main.gd:632` (comentario), `tests/integration/test_prologue.gd`, `tests/slow/test_zones_data.gd`, `tests/unit/data/test_monster_data.gd` y `tests/unit/sim/test_dummy_and_flee.gd`.
- Documentación:
  - `docs/Historia/Guion.md`: el asalto lo dirige un acólito sin nombre; la escena de Mira del arco 1 y el ritual del volcán pasan a Vaelthar, que también dice el diálogo clave.
  - `06 Mundo.md`, `07 Misiones.md` y `D-019`.
  - Nueva `docs/Decisiones/D-022 Acólito sin nombre y Vaelthar.md`, enlazada en el índice.
  - No tocar «heraldo solar» (objetos del clérigo).

- [ ] `grep -rni "heraldo" data game sim tests docs | grep -vi "heraldo solar\|undead_herald\|Heraldo Zombie"` no devuelve nada.
- [ ] `./run_tests.sh res://tests/integration/test_prologue.gd` y `res://tests/unit/data/test_monster_data.gd` pasan.
- [ ] Commit `refactor: the assault's leader is a nameless acolyte; Vaelthar takes the Heraldo's later role`.

### Tarea 2: Reapariciones: respawn propio de jefes y pausa por misión
**Archivos:** `sim/ai/spawner.gd`, test `tests/unit/sim/test_spawner_hold.gd`.

**Interfaz:**
- Un punto de aparición acepta `"hold": {"quest": String, "steps": Array[int]}`. Mientras algún jugador del mundo tenga esa misión activa en uno de esos pasos (índice base 0), los respawns pendientes del punto esperan, igual que con `_story_open`. Añadir `static func _held(world: SimWorld, d: Dictionary) -> bool` y aplicarlo en el bucle de puntos y en el de hordas.
- **Corrige un error:** un jefe usaba siempre `balance.boss_respawn_s` aunque el punto tuviera `respawn_s`. Ahora, `respawn_s` del punto si existe y, si no, `boss_respawn_s`.

- [ ] Tests que primero fallan:
  - `test_boss_uses_point_respawn`: un jefe en un punto con `respawn_s: 300` sigue sin aparecer a los 180 s y aparece a los 300 s.
  - `test_hold_pauses_while_quest_on_step`: con un jugador en el paso 2 de `mansion_zombie` y `hold.steps = [2, 3]`, el Heraldo no reaparece pasados 180 s; al abandonar la misión, reaparece.
  - `test_hold_ignores_other_steps`: un jugador en el paso 1 no lo detiene.
- [ ] Implementar y pasar `./run_tests.sh res://tests/unit/sim/test_spawner_hold.gd`.
- [ ] Commit `feat: boss spawn points keep their own respawn; spawns can hold while a quest step is on`.

### Tarea 3: PNJ que muere al dar su misión
**Archivos:**
- `sim/quests/npc_talk.gd`, `game/npc_avatar.gd`, `game/game_session.gd` (alrededor de `:769`, el cartel), `game/main.gd` (`_talk_to` y `_greet`).
- Prop `blood_pool` en `tools/art/make_props.mjs` → `assets/props`.
- Test `tests/unit/sim/test_npc_dies.gd`.

**Interfaz:**
- En los datos de un PNJ, `"dies_with": "<quest id>"`.
- `static func NpcTalk.is_dead(npc: Dictionary, log: QuestLog) -> bool`: es verdadero si la misión está activa o hecha.
- Mientras `is_dead`:
  - `NpcTalk.pick` devuelve `{"dialogue": "", "quest": "", "kind": "dead"}` y `mark` devuelve `""`;
  - `main.gd` no abre nada, tampoco el saludo;
  - el avatar pasa a la pose `lie` con `blood_pool` debajo y sin cartel.
- Es por jugador: se lee del registro de misiones de cada cliente, y el avatar se actualiza al cambiar ese registro.

- [ ] Tests que primero fallan:
  - `test_alive_until_quest_taken`: `pick` da `offer` sin la misión y `dead` con la misión activa o hecha, y `mark` pasa de «!» a «».
  - `test_dead_npc_has_no_greet`.
- [ ] Implementar la parte de `sim` y pasar el test. Después, la vista: pose, charco y cartel oculto.
- [ ] `./run_tests.sh` y commit `feat: an NPC can die once it hands over its quest (per player)`.

### Tarea 4: Arte de los no muertos
**Archivos:**
- `tools/art/monsters_v2.mjs` y `tools/art/make_pieces.mjs`, con las piezas nuevas. Salida en `assets/characters/pieces*` y `data/characters/pieces*.json`.
- `tests/helpers/render_characters.gd`, con el set `undead`.
- Referencias en `docs/Referencias/no_muertos/`.

Los tres comparten el canal brillante 253 en verde (`#4dff5a`) para los ojos, las marcas del pecho y las partículas.

**Zombie** (`humanoid:zombie`):
- piel `#6f7d68` con manchas `#7a5a3a`;
- harapos marrones: camisa rota y pantalón corto deshilachado;
- grillete con cadena en la muñeca derecha;
- cruz verde brillante en el pecho;
- postura encorvada mediante `body_scale` y la pose de reposo.

**Heraldo Zombie** (`humanoid:undead_herald`):
- armadura `#3a3d42` con filos dorados `#b8995a`;
- hombrera grande en el lado derecho;
- costillas y columna de hueso `#d8cba8` al aire en el torso;
- faldón negro roto;
- grebas;
- espadón oscuro de filo dorado;
- núcleo verde en el pecho;
- escala de 2,0.

**Reina** (`humanoid:undead_queen`):
- `hover`, con `hide_parts` de las piernas como Vaelthar;
- vestido en jirones verde pálido `#a9d6be`, semitranslúcido si el material lo permite (si no, opaco claro);
- melena larga gris verdosa con mechones sueltos, anclada como `vaelthar_mane` en `CAPE_ANCHORS`;
- libro de hechizos que flota junto a la mano izquierda, con las páginas en verde brillante;
- partículas verdes en `look.particles`, si existe; si no, el aura de `combat_fx`.

- [ ] `node --test tools/art/tests/` pasa.
- [ ] Generar el arte y la captura `--set=undead` (de frente, de lado y de espaldas). Compararla con las referencias y corregir hasta que se parezca.
- [ ] Commit `art: zombie, undead herald and undead queen`.

### Tarea 5: Datos y combate de los no muertos
**Archivos:**
- `data/monsters/zombie.json`, `undead_herald.json` y `undead_queen.json`.
- Habilidades en `data/abilities/monsters.json`.
- Textos `MON_*` y `AB_*`.
- Iconos que ya existen.
- Test `tests/unit/data/test_undead.gd`.

**Valores iniciales** (se ajustan en la prueba). El nivel lo pone la zona (10–15) y escala con `balance`.

| Monstruo | Base y comportamiento | Habilidades |
|---|---|---|
| `zombie` | `behavior` cuerpo a cuerpo normal, `speed` 2,4 y `max_hp` alto para su nivel: ×1,4 sobre el cultista de la misma banda | `zombie_claw`: `melee_arc` de 70° y 1,8 m |
| `undead_herald` | élite y no jefe; `behavior: "charger"` | `undead_herald_cleave`: `melee_arc` de 150° y 3 m; `charge` con `undead_herald_charge` (3–8 m, línea avisada, como el jabalí) |
| `undead_queen` | `boss`, `hover` 0,8 y `attack_range` 12 (va a distancia) | ataque `undead_queen_bolt` (proyectil verde, `element: "shadow"`); `specials`: `undead_queen_volley` (5 proyectiles en abanico) desde la fase 1 y `undead_queen_blight` (área a cursor, avisada, 4 pulsos, veneno y lentitud) desde la fase 3; `summon`: `{"type": "zombie", "count": 3, "every_s": 18, "from_phase": 2, "max_alive": 6}` |

- [ ] Tests que primero fallan:
  - `test_undead_load`: los tres cargan y sus habilidades existen.
  - `test_queen_summons_from_phase_2`: con la vida al 60 %, aparecen zombies, sin pasar nunca de 6 vivos.
  - `test_queen_blight_only_phase_3`.
  - `test_herald_charges`.
- [ ] Implementar los datos y pasar los tests.
- [ ] Commit `feat: undead bestiary data and abilities`.

### Tarea 6: Piezas del mundo y ambientes
**Archivos:** `tools/art/make_world.mjs` → `assets/world` y `data/zones/pieces.json`; `data/ambiences/cementerio_noche.json` y `mansion.json`.

**Piezas del cementerio:**
- `grave_stone` (3 variantes), `grave_open` (tierra removida con hueco), `grave_cross`;
- `mausoleum`;
- `iron_fence` y `iron_gate`;
- `dead_tree` (2);
- `mansion_facade` (fachada de 2 plantas con la puerta como salida; bloquea salvo la puerta).

**Piezas de la mansión:**
- `mansion_wall`, `mansion_floor` (tarima vieja), `mansion_stairs`;
- `broken_table`, `broken_chair`, `torn_painting`, `cobweb`, `blood_stain`;
- `candelabra` (con luz, como las antorchas de pared del palacio).

**Ambientes:**
- `cementerio_noche`: se parte de `mazmorra_noche`, con luna fría `#9fb4d8` y niebla verdosa `#16241c` de densidad 0,02, y partículas `motes` verdes.
- `mansion`: interior oscuro como `palacio`, con la luz baja y velas.

- [ ] Los tests del generador pasan.
- [ ] `test_zones_data.gd` reconoce las piezas nuevas.
- [ ] Captura de las piezas.
- [ ] Commit `art: graveyard and mansion pieces and ambiences`.

### Tarea 7: Zonas: desvío del bosque, cementerio y mansión
**Archivos:** `data/zones/bosque.json`, `cementerio.json` y `mansion.json`; `data/npcs/noble_herido.json`; textos `ZONE_*` y `loading.json`.

- **Bosque:** un camino secundario sale del camino principal hacia el norte cerca de x≈20 (al principio del bosque, desde la aldea) hasta una salida al cementerio en el borde norte. El `noble_herido` está junto al desvío (`dies_with: "mansion_zombie"`, ropa noble de corte y heridas). El rango del bosque no cambia.
- **Cementerio** (`size` de unos 120×96, `levels: [10, 15]`, `ambience: "cementerio_noche"`):
  - entrada desde el bosque al sur, con la verja;
  - 5–6 hordas de zombies dispersas entre lápidas (`count` de 4–6 y `respawn_s: 60`);
  - `quest_points` `entrada` (junto a la verja) y `tumba_1..3` (junto a `grave_open`);
  - al norte, la fachada con la salida a `mansion`;
  - 2 puntos de aparición `undead_herald` delante de la puerta (`respawn_s: 180` y `hold: {"quest": "mansion_zombie", "steps": [2, 3]}`).
- **Mansión** (`size` de unos 48×60, `levels: [10, 15]`, `ambience: "mansion"`, `exit_torches: false`):
  - recibidor con escalera y 2 pasillos con salas;
  - 2 grupos pequeños de zombies;
  - el gran salón al norte, con el punto `undead_queen` (`respawn_s: 300`);
  - el `quest_point` `recibidor` en la entrada;
  - la salida al cementerio.

- [ ] Ampliar `tests/slow/test_zones_data.gd`: ida y vuelta de las salidas, piezas válidas y los puntos de misión existen.
- [ ] Captura `render_zone --zone=cementerio` y `--zone=mansion` en vista superior e isométrica, y revisarlas.
- [ ] Commit `feat: graveyard and mansion zones, the forest detour and the wounded noble`.

### Tarea 8: Misión, diálogo, escena y textos
**Archivos:**
- `data/quests/mansion_zombie.json`;
- `data/dialogues/mansion_noble_encargo.json`;
- `data/cutscenes/mansion_reina.json`;
- `data/texts/textos.csv`.

**Misión:**
```json
{"id": "mansion_zombie", "name": "QUEST_MANSION_ZOMBIE", "summary": "QUEST_MANSION_ZOMBIE_SUM", "story": false, "auto": false,
 "giver": "noble_herido", "turn_in": "", "requires": {"level": 10}, "dialogues": {"offer": "mansion_noble_encargo"},
 "steps": [
  {"text": "QUEST_MZ_S1", "objectives": [{"type": "reach", "zone": "cementerio", "point": "entrada"}]},
  {"text": "QUEST_MZ_S2", "objectives": [{"type": "kill", "monster": "zombie", "count": 20, "zone": "cementerio"},
     {"type": "interact", "zone": "cementerio", "point": "tumba_1"}, {"type": "interact", "zone": "cementerio", "point": "tumba_2"}, {"type": "interact", "zone": "cementerio", "point": "tumba_3"}]},
  {"text": "QUEST_MZ_S3", "objectives": [{"type": "kill", "monster": "undead_herald", "count": 2, "zone": "cementerio"}]},
  {"text": "QUEST_MZ_S4", "objectives": [{"type": "reach", "zone": "mansion", "point": "recibidor"}], "on_done": {"scene": "mansion_reina"}},
  {"text": "QUEST_MZ_S5", "objectives": [{"type": "scene", "scene": "mansion_reina"}, {"type": "kill", "monster": "undead_queen", "count": 1, "zone": "mansion"}]}
 ],
 "rewards": {"levels": 1, "gold": 300, "title": "TITLE_REINA_NO_MUERTOS", "set_item": "reina_no_muertos"}}
```
Con la misión en 5 pasos, los Heraldos son el índice 2 y la escena el 3. Por eso `hold.steps` es `[2, 3]`; hay que comprobarlo con el test de la tarea 2. Si el validador de `QuestDB` rechaza `title` o `set_item`, se aceptan como campos «pendientes» (se ignoran al entregar).

**Diálogo del noble:** cuenta que tomaron su mansión, que un ejército de zombies va a por la capital y que no hay tiempo de avisar al ejército. La acción `accept` termina con quejidos («Agh…», «Ngh… no hay… tiempo…», «…»).

**Escena:** la cámara en el gran salón; la Reina flota con el libro abierto, se alzan 3 zombies y dice una línea. Unos 8 s, que se pueden saltar como las demás. Se prueba con `/escena mansion_reina`.

**Textos:** nombre y resumen de la misión, pasos, examen de cada tumba (3 frases que dejan ver que alguien está levantando a los muertos), diálogo, escena, nombres de zona y de PNJ y `TITLE_REINA_NO_MUERTOS` («Azote de la Reina», reservado).

- [ ] `test_quests_data.gd` valida la misión nueva.
- [ ] Commit `feat: "La mansión zombie" quest, the noble's dialogue and the Queen's scene`.

### Tarea 9: La misión de principio a fin
**Archivo:** `tests/integration/test_mansion_zombie.gd`, con el mismo montaje que `test_prologue_4.gd` y el host en memoria.

- [ ] Tests:
  - `test_full_run`:
    - nivel 10: hablar con el noble, aceptar → el noble está `dead` para este jugador;
    - llegar a la entrada; matar 20 zombies; examinar 3 tumbas; matar 2 Heraldos;
    - llegar al recibidor → escena;
    - matar a la Reina → la misión queda en `done` sin entregarla, el nivel sube uno (con la experiencia previa guardada) y el oro aumenta en 300.
  - `test_second_player_sees_noble_alive`: otro cliente sin la misión recibe `offer`.
  - `test_heralds_held_for_group`: con un jugador en el paso 3, los Heraldos muertos no vuelven a los 180 s.
  - `test_full_bag_does_not_block`.
- [ ] `./run_tests.sh` completo y commit `test: the zombie mansion end to end`.

### Tarea 10: Documentación y versión 0.18.0
**Archivos:**
- `project.godot` (`0.18.0`);
- `.github/release-notes.md`;
- `docs/GDD`: `05 Combate` (no muertos), `06 Mundo` (zonas y desvío), `07 Misiones` (misión, PNJ que muere y `hold`), `14 Hoja de ruta` (plan 9 partido en 9.1, 9.2…; la línea del plan 12 corregida, con sets permitidos y sin obligación), `15 Decisiones abiertas` (la clase oculta que pide esta misión, con más requisitos), `Registro de cambios`;
- `docs/Planes/Planes.md` (plan 9 «La mansión zombie» en curso o hecho).

- [ ] `./run_tests.sh --all` en segundo plano, todo verde.
- [ ] Revisión final (superpowers:requesting-code-review), corregir y commit `chore: 0.18.0 — release notes and docs`.
- [ ] La prueba de juego la hace el usuario.

---
← [[Planes]]
