# Prototipo HD-2D: la aldea de Aelhest

Demo independiente del juego principal para valorar un cambio de estilo gráfico. No toca nada fuera de esta carpeta (`prototypes/.gdignore` hace que el proyecto principal la ignore).

**Contenido:** la aldea rediseñada para HD-2D (plan HD-A, plano `docs/Referencia/Aldea HD-2D plano v1.svg`): calle mayor con plaza central, 9 edificios con interior (forja, casas de Mira, Edda, Garet y dos vecinos, panadería, iglesia blanca y establo con cercado) y la misión completa «La víspera». Se entra en las casas sin cambiar de escena: el tejado y la pared sur se desvanecen. El protagonista usa sus animaciones de IA (idle y walk de frente). La aldea anterior queda en `data/village_v0.json`.

**Datos:** `node tools/make_village.mjs` genera `data/village.json` y `node tools/check_village.mjs` lo valida (solapes, puertas y caminos). Las texturas HD salen de `node tools/make_hd.mjs`.

**Capturas:** `godot --path . -s tools/shot.gd -- capturas hd vistas`.

**Estilo:** sprites pixel art 16 px como billboards sobre un mundo 3D con texturas pixel art, luz de atardecer, sombras, bloom, desenfoque de profundidad (efecto maqueta), oclusión ambiental, niebla y luces parpadeantes. Las casas entre la cámara y el jugador se vuelven translúcidas.

**Abrir:** en Godot 4.7, *Importar* → `prototypes/hd2d/project.godot` → F5. O bien:
`Godot_v4.7.2-stable_win64.exe --path prototypes/hd2d`

**Arte:** todo generado por código (`node tools/make_art.mjs`), sin descargas. Es arte de marcador de posición: un juego HD-2D real necesitaría sprites dibujados a mano o packs gratuitos.

**Controles:** WASD mover · E hablar · clic atacar · Espacio esquivar · J diario.

**Personajes 3D por código (plan HD-B, D-028):** el protagonista, un lobo (prado) y un goblin (camino norte) son modelos low-poly de primitivas, definidos en `data/models.json` y animados con poses clave de `data/anims.json` (idle, andar, ataque y golpe). Se generan con `node tools/make_models.mjs` y se funden en una malla única con piel con `node tools/make_meshes.mjs` (unos 30 s; sale en `data/meshes/`), se validan con `node tools/check_models.mjs` y la lámina sale con `godot --path . -s tools/models_sheet.gd -- capturas`. El lobo y el goblin reaccionan al golpe y atacan al aire. Los PNJ de la misión siguen en sprite.

**Modelos de IA (revisión de D-028):** los personajes se generan en Meshy a partir de su imagen de referencia y se guardan en `art/models/`. El protagonista es `hero_meshy_textured.glb`, con textura. Los scripts de Blender están en `tools/blender/` y se ejecutan con `blender -b -P <script> -- <args>`. Pendiente: esqueleto, animación e integración en la aldea.
