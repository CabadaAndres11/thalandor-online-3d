# Prototipo HD-2D: el palacio

Demo independiente del juego principal (`prototypes/.gdignore` hace que el proyecto principal la ignore). **La aldea de este prototipo pasó al juego en el plan HD-0** (`data/zones/aldea.json`, `game/zone_view_3d.gd`, `game/characters/model_rig.gd`, arte en `assets/3d/`); aquí solo queda la sala del trono, para cuando le toque su tramo.

**Abrir:** en Godot 4.7, *Importar* → `prototypes/hd2d/project.godot` → F5, o `Godot_v4.7.2-stable_win64.exe --path prototypes/hd2d`.

**Capturas:** `godot --path . -s tools/shot.gd -- capturas [hd]`.

**Modelos sin usar aún en el juego** (`art/models/`): las fuentes de Meshy (`*_meshy*.glb`), el soldado, el cultista y el goblin rigueados. Créditos CC BY en `art/models/CREDITS.txt`. Se riguean con los scripts de Blender de `tools/blender/` (`blender -b -P <script> -- <args>`): `rig_character.py profile=<perfil>` monta el esqueleto de la Universal Animation Library de Quaternius (CC0, en `D:/Tools/Quaternius`) y le pasa sus animaciones; `prepose.py` y `prep_animated.py` preparan los modelos de Sketchfab; `make_tombs.py` hace las tumbas.

**Texturas por código:** `node tools/make_art.mjs`, `make_hd.mjs` y `make_palace.mjs`.
