---
tags: [gdd]
estado: diseñado
actualizado: 2026-12-06
---

# 11. Arte y audio **[En curso]** (0.5.0: todo el arte es propio, hecho por código)

## Guía de estilo 3D **[En curso]** ([[D-028 Todo en 3D con modelos de IA y assets libres]])
Sustituye al vóxel y al HD-2D: **todo es 3D**, también personajes y enemigos. Solo quedan sprites en efectos (chispas, halos de luz), ventanas e interfaz. Referencia: Dragon Quest, figura estilizada tipo anime. En el juego desde el plan HD-0: la aldea (`data/zones/aldea.json`, `game/zone_view_3d.gd`) y el arte en `assets/3d/`; el prototipo `prototypes/hd2d` conserva el palacio y los modelos aún sin usar.

- **Personajes y enemigos [En curso]:** el usuario los genera en **Meshy** (GLB texturizado, plan gratis) y `tools/blender/rig_character.py` los termina con un perfil por personaje:
  - escala y reducción a 12.000 triángulos;
  - esqueleto de la Universal Animation Library;
  - pesos calculados sobre una copia en vóxeles;
  - sus animaciones y el arma o herramienta en la mano.
  - **Hechos:**
    - **Protagonista** (`hero_rigged.glb`, en el juego con `game/characters/model_rig.gd`): reposo, andar, correr, combo de espada de tres golpes con un paso corto y el impacto sincronizado, bloqueo, golpe, muerte y voltereta. Se ve en silueta detrás de los obstáculos.
    - **Brann** (`brann_rigged.glb`, `model_rig.gd`): martillea en la forja; si te acercas deja el martillo y se gira hacia ti, y al irte vuelve al yunque; habla en sus líneas, asiente o entrega, y anda.
    - **Lobo y goblin** (`wolf_rigged.glb`, `goblin_rigged.glb`, `beast_model.gd`): modelos de Sketchfab con licencia CC BY, créditos en `art/models/CREDITS.txt`. El lobo usa sus propias animaciones (trote, zarpazo, daño, aturdido). El goblin conserva sus pesos originales sobre el esqueleto de la librería: reposo, andar, correr, golpe con daga, recibir golpe y muerte.
    - **Aldeana genérica** (`villager_f_rigged.glb`, perfil `villager_f`): vestido largo y delantal; reposo, andar, hablar, asentir y entregar. La comparten varias aldeanas (en los datos, `"model": "villager_f"`) y sirve para aldeas y ciudades. La falda sigue sobre todo a la cadera.
    - **Aldeano genérico** (`villager_m_rigged.glb`, perfil `villager_m`): camisa, chaleco y fajín; mismas animaciones que la aldeana. Lo comparten los aldeanos con `"model": "villager_m"`.
    - **Soldado** (`soldier_rigged.glb`, perfil `soldier`): armadura completa y espada; guardia con espada, reposo, andar, correr, combo de tres golpes, bloqueo, golpe, muerte, hablar y asentir. Preparado para guardias y patrullas; aún no aparece en la aldea.
    - **Cultista** (`cultist_rigged.glb`, perfil `cultist`): túnica con capucha y daga; reposo, andar, correr, golpe, muerte, puñalada con daga y el ciclo de hechizo (preparar, mantener, lanzar, cerrar). Un solo modelo para las dos variantes de [[D-029 Cultistas solo con daga o fuego]]: el cultista de daga y el piromante, que usa las animaciones de hechizo y no muestra la daga.
    - **Mira** (`mira_rigged.glb`, perfil `mira`, 2026-12-07): su propio modelo de Meshy, con trenza pelirroja, cuero oscuro y botas; reposo, andar, correr (para el asalto), hablar, asentir y entregar.
  - **Pendiente: modelos propios de los personajes con nombre.** Mientras no los tengan, usan el modelo genérico (`"model"` en `data/npcs/<id>.json`; cada uno usará `assets/3d/models/<id>_rigged.glb`). El usuario conseguirá los modelos más adelante.
    - **Edda**, la anciana cantora: aldeana genérica.
    - **Tobías**, el panadero: aldeano genérico.
    - **Garet**, el cazador: aldeano genérico.
- **Modelos de packs:** para monstruos y animales se buscan primero modelos gratuitos en Sketchfab (CC0 o CC BY, con créditos) de estilo parecido; Meshy queda para lo que no se encuentra.
- **Animaciones [En curso]:** Universal Animation Library 1 y 2 de Quaternius (CC0), adaptadas a cada esqueleto. Por script se corrige la postura (espalda recta en reposo, tronco y cadera hacia delante al andar y correr) y se aparta el arma de la cabeza.
- **Vegetación [Implementado]:**
  - árboles, pinos, arbustos y rocas del **Stylized Nature MegaKit** de Quaternius (CC0); las hojas se aclaran y los arbustos van siempre en verde;
  - césped en matas 3D por trozos de MultiMesh, con viento (`grass.gdshader`);
  - tumbas de la colina por script (`make_tombs.py`);
  - arbustos y rocas tienen colisión;
  - árboles y arbustos se vuelven translúcidos al tapar al héroe.
- **Muebles, puertas y farolas [Implementado]:**
  - muebles del **Fantasy Props MegaKit** y puertas del **Medieval Village MegaKit** de Quaternius (CC0); hogares, hornos, heno y alfombras siguen siendo piezas por código;
  - cada mueble tiene la espalda contra una pared y el frente hacia la sala (`rot` en `data/zones/aldea.json`); la forja es un taller: fragua, yunque delante de Brann, cubo, piedra de afilar, banco y armero;
  - las puertas se abren hacia dentro cuando alguien se acerca;
  - farolas repartidas por la plaza, la calle mayor y los caminos;
  - `tools/check_zone3d.mjs` comprueba que nada se solapa, que ningún personaje queda dentro de un obstáculo y que todo se puede recorrer.
- **Terreno [Implementado]:** relieve por colinas definidas en datos (`hills`).
- **Rendimiento:**
  - los árboles proyectan la sombra de una copa simple;
  - sombras del sol a 30 m, en dos tramos y con un atlas de 4096;
  - la vegetación se oculta a partir de 40–45 m.
- **Protagonista fijo** (pelirrojo, chaqueta roja con capucha, camiseta blanca, vaqueros y zapatillas) con la misma ropa toda la historia; el equipo no cambia su aspecto ([[D-027 Protagonista fijo con animaciones generadas por IA|D-027]], vigente en esto).
- **Escenario, edificios y objetos:** 3D por código a partir de `data/zones/aldea.json` y `data/zones/pieces_3d.json` (plano y muebles como datos), con texturas HD por código; los edificios tienen interior y el tejado y la pared sur se desvanecen al entrar.
- **Cámara:** más baja y frontal (desfase 0, 7,5, 12,5), siguiendo al jugador.

### Estilo HD-2D (anterior, sustituido por D-028)
[[D-024 Estilo HD-2D con sprites propios de 24×32]]. Se conserva como historial:

- **Personajes (sustituido)** ([[D-027 Protagonista fijo con animaciones generadas por IA]], que sustituye a [[D-026 Personajes con sprites LPC y contorno propio]]): sprites pintados como billboards sobre el mundo 3D, con sombra.
  - **Protagonista fijo** (pelirrojo, chaqueta roja, camiseta blanca, vaqueros y zapatillas) con la **misma ropa toda la historia**; el equipo no cambia su aspecto.
  - Fotograma de **64×96** (figura de unos 90 px); contorno de 1 px #0E0A14.
  - **Vistas:** frente, espalda y un lateral; el otro lateral se voltea.
  - **Animaciones:** el usuario genera láminas con IA y Claude las monta en Aseprite (rejilla de píxeles, limpieza del contorno, fotogramas fijos y tiempos). Hechas: idle de frente (4 × 220 ms) y walk de frente (8 × 150 ms). Faltan: resto de vistas, correr, ataques por arma, conjuros, esquiva, usar objeto, daño, muerte y emoción.
  - **Enemigos:** las bestias, de packs LPC (`D:/Thalandor3D-assets/oga`); los humanoides, pendientes.
  - Referencias en `docs/Referencia/` (modelo, base de 96 px y muestras de animación).
- **Escenario:** geometría 3D con **texturas HD generadas por código** (albedo + mapa de normales, unos 256 px por metro): suelos mezclados con máscara de bordes irregulares, piedra, madera, tejados, mármol y tejidos. Los objetos grandes (estatuas, muebles, trono) son modelos 3D con esas texturas; vegetación como billboards HD.
- **Luz y posproceso:** colores saturados; profundidad de campo arriba y abajo (efecto maqueta); bloom; oclusión ambiental; niebla volumétrica en interiores; braseros, antorchas y ventanas como luces principales.
- **Cámara:** alta y casi fija (sin rotación libre), siguiendo al jugador; las casas que lo tapan se vuelven translúcidas.
- **Flujo de trabajo:** Claude genera el arte desde datos; el usuario lo revisa con láminas numeradas y un visor en el juego, y pide los retoques.

## Estilo vóxel (anterior, se retira por tramos)

- **Renovación pendiente ([[14 Hoja de ruta|Plan 6]]):** vóxel más fino en todos los modelos para ganar detalle y alejarse del aspecto infantil o indie actual; proporciones más realistas, materiales, iluminación y postprocesado. Referencias en [[Estilo gráfico objetivo (Plan 6)]]. Vóxel 2× y cuatro partes: [[D-015 Vóxel 2× y renovación gráfica en cuatro partes]]. Primera parte: ambientes como datos, calidad de vídeo y volúmenes **[Implementado 0.8.0]**: `exterior_dia` (sol cálido de tarde, polvo, antorchas casi apagadas) y `mazmorra_noche` (luna tenue, niebla baja, brasas y antorchas como luz principal); calidad Baja, Media o Alta, que solo quita efectos.
- **Estilo:** **vóxel** 3D, colores vivos y saturados, iluminación suave con sombras (estética tipo Cube World / Trove / Minecraft Dungeons).
- **Escala:** bloques del mundo de 1 m. Dos cuerpos humanoides:
  - **v2 [Implementado, sale en la 0.9.0]** (Plan 6.2): vóxel de 1,8 cm, 98 vóxeles de alto (≈1,76 m), unas 5,8 cabezas de alto. Cara con cejas, ojos con iris, nariz con volumen y boca. Esculpido con `tools/art/sculpt.mjs` y tonos de textura por vóxel. Lo usan los jugadores y los PNJ, con sus piezas de `pieces_v2.json`.
  - **v1:** vóxel de 3,6 cm, 49 vóxeles de alto. Lo usan los cultistas y los jefes hasta la 6.4. El equipo aún no rehecho se pone sobre el cuerpo v2 al doble de tamaño hasta la 6.3.
- **Personajes [Implementado 0.5.0]:** humanoide vóxel propio por huesos (`HumanRig`). Partes `.vox` generadas por `tools/art/make_humans.mjs`: cadera, torso, cabeza, brazos con antebrazo y mano, muslos y piernas con bota. Están animadas por código:
  - reposo y andar, con codos y rodillas;
  - golpe, disparo, hechizo y embestida;
  - caído y muerte.
- **Color y sombreado:** cada material tiene un tono oscuro y otro claro pintados en los vóxeles, y el mallador añade **oclusión ambiental en los vértices**. El aspecto, menos «bloque», se aprobó con una referencia del usuario.
- **Piezas:** pelo, barbas, ropa de cada clase, tocados y armas en la mano son `.vox` de `tools/art/make_pieces.mjs`. Las teñibles usan los canales piel, ojos, pelo, color principal, secundario y pantalón. Es el mismo sistema que usará el equipo visible.
- **Equipo:** un modelo vóxel por objeto base, acoplado a su hueso; variantes de material (hierro, acero, oro…) por color de paleta. **[Implementado 0.9.0]** versión v2 de todas las piezas (`tools/art/make_gear_v2.mjs`, `data/items/gear_pieces_v2.json`), con los mismos diseños y más épica por tramo. Los colores por clase y tramo están en `gear_style.mjs`, compartido con el v1.
- **Monstruos:** modelos vóxel propios con sus animaciones. Los humanoides del culto y su jefe, el Acólito Cultista, usan `HumanRig`; los sabuesos y jabalíes usan `BeastRig`, que aún tiene el vóxel grueso (pasarlos al fino está en [[15 Decisiones abiertas]]).
- **Fuentes de assets [Decidido, [[D-010 Arte propio hecho por código]]]:** todo el arte se genera con los scripts de `tools/art/`; no se usan packs de terceros.
- **Créditos:** archivo `CREDITS.md` con autor y licencia de cada asset, generado o mantenido con cada importación.
- **Iconos de habilidades [Implementado, activas y pasivas; monstruos descartados porque no se muestran]:** ilustraciones pintadas al estilo de los iconos de League of Legends, generadas con IA y recortadas a 128×128 (`assets/icons/<icono>.png`, el campo `icon` de `data/abilities/`). Cada clase tiene su paleta (Guerrero carmesí, Mago violeta, Arquero esmeralda, Asesino carbón y magenta, Clérigo oro); los rostros solo aparecen como siluetas.
- **Logo e icono [Implementado]:** logo "Thalandor Online" con el Sol Negro del culto en las O, en la pantalla de inicio (`assets/brand/logo.png`); el mismo sol como icono del ejecutable y de la ventana (`assets/brand/icono.ico`).
- **Razas [Implementado 0.10.0]:** cabezas propias del ogro y del lagarto en `tools/art/races_v2.mjs`, que se escriben junto al cuerpo v2 (`human_v2.json`, apartado `heads`). Orejas, nariz, cola, crestas, peinados, barbas y rasgos nuevos en `make_pieces_v2.mjs`. Ver [[D-016 Razas solo de aspecto con cabeza propia]].
- **Escena del menú [Implementado 0.10.0]:** altar del Sol Negro, columnas rotas, braseros, velas y losas en `make_props.mjs`, a vóxel de 5 cm. La escena es un dato (`data/scenes/title_altar.json`) y la construye `MenuScene`. Los cultistas usan la pose de oración en bucle (`pray`).
- **Gráficos provisionales:** cubos y cápsulas de colores hasta tener los modelos definitivos.
- **Audio:** música y efectos de packs gratuitos con licencia libre; volumen por canal (música, efectos, interfaz).

---
← [[00 Índice del GDD|Índice del GDD]]
