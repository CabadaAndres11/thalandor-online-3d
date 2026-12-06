---
tags: [decision]
id: D-028
fecha: 2026-12-06
estado: aceptada
---
# D-028 · Todo en 3D low-poly generado por código

> **Revisión del 2026-12-06 (vigente):** los personajes ya no se modelan por código. Se generan con IA de imagen a 3D y se terminan en Blender por script; ver «Revisión: personajes por IA de imagen a 3D» al final. Los escenarios, edificios y objetos siguen hechos por código.

## Contexto
En la aldea HD-2D del prototipo (plan HD-A), las casas, los muebles y el decorado se hicieron en 3D por código y convencieron. Los personajes en sprite no encajan con ellos, y además dependen de generar imágenes con IA ([[D-027 Protagonista fijo con animaciones generadas por IA]]).

## Decisión
- **Todo el juego en 3D generado por código:** escenarios, edificios, objetos, personajes y enemigos se modelan con primitivas (cajas, cilindros, esferas, prismas), con texturas también generadas por código (`make_hd.mjs`).
- **Personajes como malla única con piel:** se describen con primitivas (elipsoides, cápsulas, conos…), pero `tools/make_meshes.mjs` las funde como arcilla (campos de distancia con unión suave, marching tetrahedra) en una sola malla con colores por vértice y pesos de piel, generada en pose A. Los ojos, la boca y las armas son piezas rígidas pegadas a su hueso. Se descartó montarlos como piezas sueltas porque se veían como piezas juntadas (2026-12-06).
- **Proporciones estilizadas:** de 4 a 5 cabezas, con la cabeza grande y expresiva.
- **Animación con poses clave en datos:** cada animación es una lista de poses (ángulos por articulación y tiempos) en JSON, y el juego interpola entre ellas con suavizado y puede mezclar animaciones.
- **Orden:** primero en el prototipo (`prototypes/hd2d`), con el protagonista, un lobo (bestia) y un goblin (humanoide) como muestra. Cuando el estilo convenza, se llevará al juego principal sustituyendo el arte vóxel.
- La cámara frontal de unos 31° del prototipo y la translucidez y el corte de las casas se mantienen.

## Por qué
Un solo método da coherencia visual entre el mundo y los personajes, y no hay dependencia de IA ni de assets externos, de modo que se respeta el presupuesto 0. Con las animaciones en datos, añadir contenido no toca el código.

## Alternativas consideradas
- **Sprites de IA** ([[D-027 Protagonista fijo con animaciones generadas por IA]]): chocan con el mundo 3D y dependen de cuotas de generación.
- **Vóxel:** no casa con las superficies lisas y texturizadas de la aldea.
- **Mallas orgánicas por código:** dan más detalle, pero son mucho más costosas de hacer y de animar.
- **Animación procedural pura:** los ataques salen genéricos.
- **AnimationPlayer generado:** mezcla datos con escenas.

## Revisión: personajes por IA de imagen a 3D (2026-12-06)
- **Qué falló:** se probaron tres métodos por código y ninguno llegó al nivel de la referencia (una escultura estilizada tipo figura anime):
  - piezas de primitivas, que se veían como «un conjunto de círculos»;
  - una malla única fundida con campos de distancia y piel, que seguía igual de tosca;
  - el cuerpo modelado en Blender por script (modificador Skin, ropa por capas), demasiado simple.
- **Método vigente:** el usuario genera cada personaje en **Meshy** (https://www.meshy.ai/workspace/image-to-3d) a partir de su imagen de referencia y descarga el GLB **texturizado**, con el plan gratis. Claude lo termina en Blender por script: escala (protagonista de 1,6 m), reducción de triángulos, esqueleto, pesos y animaciones, y lo integra en Godot.
- **Protagonista:** `prototypes/hd2d/art/models/hero_meshy_textured.glb` (texturizado, 114.000 triángulos, 1,9 m sin escalar). También está la versión sin textura, `hero_meshy.glb`.
- **Descartadas:**
  - **TRELLIS:** mala calidad.
  - **Hunyuan3D:** su licencia excluye la UE.
  - **Tripo:** el plan gratis no deja exportar.
  - **Colorear por script la malla sin textura** (`tools/blender/paint_hero.py`, proyección de la lámina o colores por zonas): quedaba mal.
- **Pendiente:**
  - esqueleto y pesos del GLB texturizado (en Blender, con autopesos o con Rigify);
  - las animaciones (las poses clave de `data/anims.json` pueden reaprovecharse sobre el nuevo esqueleto);
  - sustituir el `Rig` actual en la aldea;
  - generar del mismo modo el lobo, el goblin y el resto.
- **Código anterior:** `make_models.mjs`, `make_meshes.mjs`, `rig.gd` y `tools/blender/hero.py` se conservan como referencia; la aldea todavía usa `rig.gd` con las mallas fundidas.

## Afecta a
- [[D-027 Protagonista fijo con animaciones generadas por IA]]: se sustituye la parte del arte de personajes. Se mantienen el protagonista fijo y la ropa fija.
- [[D-024 Estilo HD-2D con sprites propios de 24×32]]: queda sustituida.
- [[11 Arte y audio]] y [[14 Hoja de ruta]].

---
← [[Índice de decisiones]]
