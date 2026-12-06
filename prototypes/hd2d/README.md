# Prototipo HD-2D: la aldea de Aelhest

Demo independiente del juego principal para valorar un cambio de estilo gráfico. No toca nada fuera de esta carpeta (`prototypes/.gdignore` hace que el proyecto principal la ignore).

**Contenido:** la aldea rediseñada para HD-2D (plan HD-A, plano `docs/Referencia/Aldea HD-2D plano v1.svg`): calle mayor con plaza central, 9 edificios con interior (forja, casas de Mira, Edda, Garet y dos vecinos, panadería, iglesia blanca y establo con cercado) y la misión completa «La víspera». Se entra en las casas sin cambiar de escena: el tejado y la pared sur se desvanecen. Todos los personajes y enemigos son modelos 3D rigueados (ver abajo).

**Datos:** la aldea está en `data/village.json` (se edita a mano) y `node tools/check_village.mjs` la valida: solapes, puertas, caminos y que ningún personaje quede dentro de un obstáculo. Las texturas HD salen de `node tools/make_hd.mjs`.

**Capturas:** `godot --path . -s tools/shot.gd -- capturas hd vistas`.

**Estilo:** todo en 3D (D-028): personajes, enemigos, edificios, muebles y vegetación, con luz de atardecer, sombras, bloom, desenfoque de profundidad (efecto maqueta), oclusión ambiental, niebla y luces parpadeantes. Las casas entre la cámara y el jugador se vuelven translúcidas.

**Abrir:** en Godot 4.7, *Importar* → `prototypes/hd2d/project.godot` → F5. O bien:
`Godot_v4.7.2-stable_win64.exe --path prototypes/hd2d`

**Arte:** edificios y texturas por código (`node tools/make_art.mjs`, `make_hd.mjs`); personajes de Meshy y Sketchfab; vegetación, muebles y puertas de Quaternius (CC0). Créditos CC BY en `art/models/CREDITS.txt`.

**Controles:** WASD mover · E hablar · clic atacar · Espacio esquivar · J diario.


**Modelos de IA (revisión de D-028):** los personajes se generan en Meshy a partir de su imagen de referencia y se guardan en `art/models/`. El protagonista es `hero_meshy_textured.glb`, con textura. Los scripts de Blender están en `tools/blender/` y se ejecutan con `blender -b -P <script> -- <args>`.

**Héroe rigueado:** `tools/blender/rig_character.py` escala y reduce el modelo, le pone un esqueleto con los nombres de la Universal Animation Library de Quaternius (CC0, en `D:/Tools/Quaternius`), calcula los pesos y le pasa las animaciones de la librería (reposo, andar, correr, combos de espada, bloqueo, golpe, muerte, voltereta), con la cabeza y la espalda enderezadas, la hoja apartada de la cabeza y, en reposo, andar y correr, los brazos devueltos de media a la postura de reposo del modelo (colgando a los lados; el maniquí los echa hacia atrás). Sale `art/models/hero_rigged.glb`, que usa `scripts/hero_model.gd`: en la aldea el protagonista ya es este modelo, con combo de tres golpes al hacer clic.

**Aldeanos genéricos.** `art/models/villager_f_meshy.glb` y `villager_m_meshy.glb` (Meshy) se riguean con `rig_character.py profile=villager_f` o `villager_m`, sin nada en las manos; a la aldeana, la falda se le pesa hacia la cadera. Cualquier paseante con `"model": "villager_f"` o `"villager_m"` en `data/demo.json` usa ese modelo con `scripts/npc_model.gd` en vez del sprite. Los personajes con nombre sin modelo propio (Mira, Edda, Tobías y Garet) llevan también un `"model"` genérico en `data/village.json`, hasta que tengan el suyo.

**Soldado.** `art/models/soldier_meshy.glb` (Meshy) sale rigueado en `soldier_rigged.glb` con `rig_character.py profile=soldier`, con espada y las animaciones de combate del héroe. Está listo para cuando haga falta, pero la aldea aún no lo usa.

**Cultista.** `art/models/cultist_meshy.glb` (Meshy) sale rigueado en `cultist_rigged.glb` con `rig_character.py profile=cultist`: daga, puñalada (`Sword_Regular_A`) y el ciclo de hechizo `Spell_Simple_*` para el piromante (D-029: no hay cultistas arqueros). Aún no aparece en el prototipo.

**Lobo y goblin de packs.** Son modelos de Sketchfab con licencia CC BY (autores en `art/models/CREDITS.txt`), descargados a `D:/Tools/Sketchfab`. El lobo trae sus animaciones; `tools/blender/prep_animated.py` lo escala, reduce las texturas y limpia los nombres de las animaciones. El goblin viene en T-pose con esqueleto de Character Creator: `tools/blender/prepose.py` le baja los brazos y guarda sus articulaciones y sus pesos con nuestros nombres de huesos en un `.blend`, y `rig_character.py profile=goblin` monta sobre ellos el esqueleto de la librería y le pasa las animaciones (reposo, andar, correr, golpe con daga, recibir golpe, muerte). En la aldea los mueve `scripts/beast_model.gd`.

**Naturaleza 3D.** Árboles, arbustos y rocas son modelos del *Stylized Nature MegaKit* de Quaternius (CC0, `art/nature/`); las tumbas de la colina salen de `tools/blender/make_tombs.py`. Arbustos y rocas tienen colisión, los árboles y arbustos que tapan al héroe se vuelven translúcidos y el héroe se ve en silueta (rayos X) detrás de cualquier obstáculo. Los árboles proyectan la sombra de una copa simple para no hundir los FPS. La colina tiene relieve (`hills` en `data/village.json`). El césped son matas 3D del mismo pack en trozos de MultiMesh de 8 m (una llamada de dibujo por trozo, sin sombras, ocultas a más de 40 m) con viento y color de `scripts/grass.gdshader`.

**Muebles, puertas y farolas.** Los muebles y las puertas son modelos de Quaternius (Fantasy Props MegaKit y Medieval Village MegaKit, CC0, en `D:/Tools/Quaternius/props` y `village`) copiados a `art/props/` con las texturas a 1024. En `data/village.json`, cada mueble lleva `model` (o `parts`) y `scale`, y en cada casa su `rot` (0, 90, 180 o 270) pone la espalda contra la pared, con el frente (+z) hacia la sala. Las puertas se abren hacia dentro cuando alguien se acerca. Las farolas (`torches`) se reparten por la plaza, la calle mayor y los caminos norte y sur. `node tools/check_village.mjs` comprueba que todo cabe y se puede recorrer.
