---
tags: [plan, spec]
plan: HD-A
fecha: 2026-12-06
estado: aprobada
---
# Plan HD-A — Aldea HD-2D: diseño

## Objetivo
Rediseñar la **Aldea de Aelhest** para el estilo HD-2D en el prototipo `prototypes/hd2d`, en su variante «víspera»:
- seguir el plano nuevo, compacto y con edificios con interior;
- jugar la misión «La víspera» completa sobre ese plano;
- mover al protagonista fijo con las animaciones que ya tenemos.

**Sin tocar el juego vóxel:** el trabajo vive solo en `prototypes/hd2d` (que el proyecto principal ignora) y en la rama `claude/hd2d-muestra`. `main` y todo lo de fuera del prototipo quedan intactos, para poder volver atrás si se descarta el cambio de estilo.

## Fuera de alcance
- El juego principal: `sim/`, `data/` de la raíz, escenas y arte vóxel.
- Las variantes «asalto» y «ruinas» de la aldea, que irán en otro plan.
- Animaciones y enemigos nuevos ([[D-027 Protagonista fijo con animaciones generadas por IA]]; el método está pendiente).
- Otras zonas: bosque, capital y el resto.

## Diseño

### Plano
Es el de `docs/Referencia/Aldea HD-2D plano v1.svg`: 80 × 60 m con el norte arriba, a razón de 1 m por cada 10 unidades del SVG.
- **Calles:** la calle mayor va de oeste a este y cruza la **plaza central** (hoguera y mesas de fiesta). De la plaza sale el camino norte, que es la salida al Bosque de Eldarra. Un camino baja al sur hasta el **puente** sobre el río.
- **Norte:** la **forja de Brann**, con su **patio y el muñeco** al oeste y la **colina** detrás, con tumbas y mirador y un sendero desde el camino norte. También la **casa de Mira** y la del **cazador Garet**, junto al **prado de los jabalíes**.
- **Sur:** la **casa de Edda**, la **panadería de Tobías** y la **iglesia blanca** pequeña con campanario.
- **Vecinos:** dos casas, una al oeste y otra al este de la calle mayor.
- **Suroeste:** el **rancho**, con el establo y el cercado juntos y las vacas.
- **Hueco libre:** queda reservado el sitio del campamento de Verrin, para la variante «ruinas».

### Datos
- El plano pasa a `prototypes/hd2d/data/village.json`: suelo por zonas (calle, plaza, hierba, prado, agua), edificios, decorado, puntos de PNJ, entradas y rutas.
- Cada edificio lleva tipo, posición, tamaño, orientación de la puerta y mobiliario interior.
- Añadir una casa o un mueble solo requiere tocar datos, no `main.gd`.

### Edificios por código con interior
- Cada edificio se monta con piezas por código: suelo de madera o piedra, cuatro paredes con hueco de puerta y ventanas, y un tejado separado. Las texturas HD también salen de código (`make_hd.mjs`).
- **Tipos:** forja (piedra, con fragua y yunque), casa pequeña, casa de entramado, panadería (horno), casa del cazador (troncos, pieles), establo e iglesia (paredes blancas, campanario, bancos y altar).
- **Mobiliario interior:** cama, mesa, sillas, estantería, chimenea u horno, barriles y alfombra, según el tipo. Cada mueble es un decorado de datos con su colisión.
- **Entrar sin cambiar de escena:** al pisar el interior de un edificio, su **tejado y su pared sur** (la que tapa la cámara) se desvanecen en unos 0,2 s y se ve el interior. Al salir vuelven. Las paredes interiores tienen colisión; solo se cruza por la puerta.
- Se mantiene la regla actual: las casas que tapan al jugador desde fuera se vuelven translúcidas.

### Protagonista
- Usa las láminas montadas de `docs/Referencia/Muestra animaciones/IA frente idle walk.aseprite`, exportadas a `prototypes/hd2d/art/`: idle de frente (4 fotogramas de 220 ms) y walk de frente (8 de 150 ms).
- Mientras no haya vistas de lado y de espalda, se usa la de frente en todas las direcciones. Se sustituyen al tenerlas.
- Escala: el fotograma de 96 px de alto equivale a unos 1,8 m en el mundo.

### Misión «La víspera»
- La misión es la misma, con los mismos pasos y diálogos de `data/demo.json`; solo cambian las posiciones: se empieza dentro de la forja, Mira está en su casa o en la plaza, los recados van al panadero, al cazador y a Edda, el muñeco está en el patio, la colina queda tras la forja y la fiesta es en la plaza.

## Pruebas
- **Datos:** un script de comprobación (`tools/check_village.mjs`) valida que ningún edificio se solape, que todas las puertas den a suelo transitable y que haya camino de la forja a cada objetivo de la misión.
- **Capturas automáticas:** con `tools/shot.gd` se sacan vistas fijas de la plaza, la forja, el interior de una casa con el corte y la iglesia, para revisarlas en láminas.
- **Prueba de juego:** la hace el usuario, jugando «La víspera» de principio a fin.

## Decisiones tomadas
- Se rediseña la aldea para HD-2D, sin conservar el trazado vóxel.
- Forma: calle mayor que pasa por una plaza central.
- Tamaño compacto: 9 edificios en unos 80 × 60 m.
- El plano es `Aldea HD-2D plano v1.svg`, aprobado con estos ajustes: el establo junto al cercado, el patio al lado de la forja, la colina tras la forja y una iglesia blanca pequeña.
- Edificios hechos por código, todos con interior.
- Se entra sin cambiar de escena: el tejado y la pared delantera se desvanecen.
- Todo se trabaja en el prototipo aislado, sin tocar el juego vóxel.

---
← [[Planes]]
