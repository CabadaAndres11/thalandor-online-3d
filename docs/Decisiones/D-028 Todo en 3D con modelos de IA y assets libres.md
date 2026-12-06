---
tags: [decision]
id: D-028
fecha: 2026-12-06
estado: aceptada (revisada el 2026-12-06)
actualizado: 2026-12-06
---
# D-028 · Todo en 3D con modelos de IA y assets libres

> Antes se llamaba «Todo en 3D low-poly generado por código». Ese método se probó y se abandonó (ver «Historial»).

## Contexto
En la aldea HD-2D del prototipo (plan HD-A), las casas, los muebles y el decorado se hicieron en 3D por código y convencieron. Los personajes en sprite no encajaban con ellos y dependían de generar imágenes con IA ([[D-027 Protagonista fijo con animaciones generadas por IA]]). Después, los personajes hechos por código tampoco llegaron al nivel de la referencia (figura estilizada tipo anime).

## Decisión
- **Todo el juego en 3D:** escenarios, edificios, objetos, vegetación, personajes y enemigos. No quedan sprites salvo efectos (chispas, halos de luz), las ventanas y la interfaz.
- **Personajes y enemigos con IA de imagen a 3D:** el usuario genera cada uno en **Meshy** (https://www.meshy.ai/workspace/image-to-3d, plan gratis) a partir de su imagen de referencia y descarga el GLB **texturizado**. Claude lo termina en Blender con `tools/blender/rig_character.py`, que tiene un perfil por personaje:
  - escala (el protagonista mide 1,6 m) y reducción a 12.000 triángulos;
  - esqueleto con los nombres de la Universal Animation Library y altura de los huesos proporcional a la del modelo;
  - pesos calculados sobre una copia en vóxeles y pasados a la malla, para que la ropa por capas no se rompa;
  - las animaciones de su perfil y el arma o herramienta en la mano.
- **Animaciones de librería:** las **Universal Animation Library 1 y 2** de Quaternius (CC0), adaptadas a cada esqueleto igualando la dirección de los huesos. Se corrigen por script:
  - la postura: espalda recta en reposo y el tronco hacia delante al andar y correr;
  - el arma, apartada de la cabeza;
  - la cadera, adelantada sobre los pies.
- **Monstruos y animales de packs:** primero se buscan modelos gratuitos de estilo parecido en Sketchfab (CC0 o CC BY con créditos en `art/models/CREDITS.txt`), para guardar la cuota de Meshy. Si traen animaciones se usan (`tools/blender/prep_animated.py`). Si son humanoides en T-pose, `tools/blender/prepose.py` les baja los brazos y conserva sus pesos para `rig_character.py`.
- **Vegetación y rocas:** modelos del **Stylized Nature MegaKit** de Quaternius (CC0). Las tumbas se modelan por script (`tools/blender/make_tombs.py`).
- **Edificios y objetos:** siguen hechos por código, con texturas HD por código, hasta que convenga sustituirlos.
- **Proporciones estilizadas:** de 4 a 5 cabezas, con la cabeza grande y expresiva.
- **Rendimiento:**
  - los árboles proyectan la sombra de una copa simple, no la de cada hoja;
  - el césped son trozos de MultiMesh, sin sombras;
  - la vegetación se oculta a partir de 40–45 m.
- **Visibilidad:**
  - los árboles y arbustos que tapan al jugador se vuelven translúcidos;
  - el héroe se ve en silueta detrás de cualquier obstáculo;
  - las casas se cortan al entrar.
- **Orden:** primero en el prototipo (`prototypes/hd2d`); cuando el estilo convenza, se lleva al juego principal sustituyendo el arte vóxel.

## Por qué
La calidad de Meshy y las animaciones de Quaternius superan con mucho lo que se conseguía por código, con presupuesto 0: Meshy en su plan gratis y Quaternius con licencia CC0. El repositorio es privado, así que no hace falta que los assets se puedan redistribuir. Rigging y animación siguen siendo un script repetible, de modo que añadir un personaje es generar su modelo y escribir su perfil.

## Alternativas consideradas
- **Personajes por código** (primitivas, malla fundida con campos de distancia, cuerpo con el modificador Skin de Blender): demasiado toscos (ver «Historial»).
- **Animación propia con poses clave en datos, o cinemática inversa a mano:** las poses salían rígidas y la cinemática inversa rompía los brazos.
- **Sprites de IA** ([[D-027 Protagonista fijo con animaciones generadas por IA]]): chocan con el mundo 3D y dependen de cuotas de generación.
- **Otras IA de imagen a 3D:**
  - TRELLIS: mala calidad.
  - Hunyuan3D: su licencia excluye la UE.
  - Tripo: el plan gratis no deja exportar.
- **Vóxel:** no casa con las superficies lisas y texturizadas de la aldea.

## Historial
- **2026-12-06, mañana:** se decide todo por código.
  - Primero, personajes como piezas de primitivas, que se veían como «un conjunto de círculos».
  - Luego, una malla única fundida con campos de distancia y piel (`make_meshes.mjs`).
  - Después, un cuerpo en Blender por script (`tools/blender/hero.py`).
  - Ninguno llegó a la referencia.
- **2026-12-06, tarde:**
  - Personajes con Meshy.
  - Rigging propio: el primer intento de cinemática inversa en la mano izquierda rompió el brazo, y se pasó a las librerías de Quaternius.
  - Protagonista y Brann rigueados; árboles, arbustos, rocas y césped del pack de naturaleza.
  - Lobo («Magic Wolf») y goblin («Goblin Backstabber-male») de Sketchfab con licencia CC BY.
- **Código anterior** (`make_models.mjs`, `make_meshes.mjs`, `rig.gd`, `tools/blender/hero.py` y `paint_hero.py`): borrado el 2026-12-06; queda en el historial de git.

## Afecta a
- [[D-010 Arte propio hecho por código]]: deja de aplicarse al 3D. Se usan assets CC0 de Quaternius y modelos de Meshy.
- [[D-027 Protagonista fijo con animaciones generadas por IA]]: se sustituye la parte del arte de personajes. Se mantienen el protagonista fijo y la ropa fija.
- [[D-024 Estilo HD-2D con sprites propios de 24×32]]: queda sustituida.
- [[11 Arte y audio]], [[14 Hoja de ruta]] y [[15 Decisiones abiertas]].

---
← [[Índice de decisiones]]
