---
tags: [plan]
plan: 9.2
fecha: 2026-11-30
estado: en curso
---
# Plan 9.2 — La aldea goblin: plan

Spec: [[Plan 9.2 — La aldea goblin (spec)]]. Ejecución nativa; «implementa directamente».

1. **Cuerpos propios** (`tools/art/goblin_bodies.mjs` → `assets/characters/vox_goblin`): goblin, trasgo guerrero, trasgo arquero, trasgo chamán, ogro y Rey Goblin. Mismos nombres de partes que el humano v2, para que sirvan todas las animaciones. Se registran en `HumanRig.BODIES`.
2. **Armas y mochila** como piezas v2 (`tools/art/goblin_v2.mjs`, importado por `make_pieces_v2.mjs`): pico de goblin, mochila de botín, hacha de trasgo, bastón de calavera, garrote del ogro y ancla del Rey. El arquero usa `weapon_bow`.
3. **Monstruos** en `data/monsters` y **habilidades** en `data/abilities/monsters.json`. El Rey es un jefe con fases e invoca goblins desde la fase 2 (como mucho 6 vivos). Tiene `hold` hasta el paso 4 y `boss_respawn_s` de 300.
4. **Piezas de la aldea** (`make_world.mjs`, paleta propia): empalizada y puerta, chozas (en el suelo y sobre pilotes), plataforma de vigía, hoguera, jaula, tótem, montones de botín, carro volcado y trono de chatarra.
5. **Aldea en `bosque`**, en el claro del noreste (sustituye a la horda de cultistas), con el camino que ya llega desde la carretera. Incluye hordas, el Rey, los puntos de misión y el sargento con el carro volcado.
6. **Contenido de la misión:** el PNJ `sargento_holt`, la misión `aldea_goblin`, sus diálogos, las escenas `rey_goblin` y `rey_goblin_muerte`, y los textos.
7. **Tests:** datos de los monstruos, de la zona y de la misión completa (en `tests/slow`). Después, capturas de los enemigos y de la aldea, y la documentación del GDD.
