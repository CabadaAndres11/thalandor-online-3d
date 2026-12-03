# Prototipo HD-2D: la aldea de Aelhest

Demo independiente del juego principal para valorar un cambio de estilo gráfico. No toca nada fuera de esta carpeta (`prototypes/.gdignore` hace que el proyecto principal la ignore).

**Contenido:** la aldea en su variante «víspera» (mismas posiciones que `data/zones/aldea.json`) y la misión completa «La víspera»: Mira, recados de Brann, las tres entregas, el muñeco, las esquivas, la colina y la fiesta, con sus diálogos.

**Estilo:** sprites pixel art 16 px como billboards sobre un mundo 3D con texturas pixel art, luz de atardecer, sombras, bloom, desenfoque de profundidad (efecto maqueta), oclusión ambiental, niebla y luces parpadeantes. Las casas entre la cámara y el jugador se vuelven translúcidas.

**Abrir:** en Godot 4.7, *Importar* → `prototypes/hd2d/project.godot` → F5. O bien:
`Godot_v4.7.2-stable_win64.exe --path prototypes/hd2d`

**Arte:** todo generado por código (`node tools/make_art.mjs`), sin descargas. Es arte de marcador de posición: un juego HD-2D real necesitaría sprites dibujados a mano o packs gratuitos.

**Controles:** WASD mover · E hablar · clic atacar · Espacio esquivar · J diario.
