---
tags: [plan, spec]
plan: HD-0
fecha: 2026-12-03
estado: obsoleta (personajes por capas descartados en D-027; rehacer)
---
# Plan HD-0 — Cimientos HD-2D: diseño

## Objetivo
Dejar lista la **base técnica y de arte** del estilo HD-2D ([[D-024 Estilo HD-2D con sprites propios de 24×32]]) para que los tramos HD-1 a HD-6 solo tengan que **producir contenido**:
1. Sprites de personaje **por capas**, generados por código desde datos y animados en el juego.
2. Escenario con **texturas HD y modelos 3D generados por código**.
3. **Cámara, luz y posproceso** HD-2D.
4. **Herramientas de revisión** para que el usuario dirija el arte.
5. El primer contenido: **cuerpos de hombre y mujer** y las **cabezas de las 5 razas**.

Al terminar, el juego sigue viéndose en vóxel. Lo nuevo se ve en el **visor** y en una **zona de pruebas** HD-2D.

## Fuera de alcance
- Clases, equipo, VFX de habilidades, creación de personaje e interfaz (HD-1).
- Zonas reales, monstruos y PNJ (HD-2 a HD-6).
- Quitar el código vóxel: convive hasta que el último tramo lo deje sin uso.
- Eliminar la Arena ([[D-025 Arena eliminada]]): se hace en HD-1, que es cuando deja de hacer falta para probar las clases.

## Diseño

### 1. Sprites por capas (`tools/art2d/` → `assets/sprites/`)
- **Datos, no código:** cada pieza (cuerpo, cabeza, pelo, ojos, ropa…) es un archivo de `data/sprites/` con:
  - mapas de píxeles por dirección (texto, un carácter por color de la paleta),
  - **paleta por zonas** (piel, pelo, tela 1/2, metal, cuero) con 3-4 tonos cada una,
  - el **punto de anclaje** de cada articulación (cabeza, manos, pies).
- **Esqueleto 2D por fotograma:** cada animación (andar 6, ataque 4-5, esquiva, conjuro, daño, muerte, reposo) da la posición de cada articulación por fotograma y dirección. Las piezas se colocan sobre él, así que **una pieza nueva sirve para todas las animaciones**.
- **Brazos en capa aparte**, por delante o por detrás del cuerpo según la dirección, para sujetar armas y lanzar.
- **Contorno oscuro** y sombreado (luz arriba-izquierda) los añade el generador, no se dibujan a mano.
- **Salida:** una hoja PNG por pieza y animación (columnas = fotogramas, filas = 3 direcciones; la cuarta es espejo), con mapas de zonas de paleta para recolorear en el juego.

### 2. Personaje en el juego (`game/sprites/`)
- `SpriteRig`: apila las capas como `Sprite3D` billboard (eje Y) con **sombra proyectada**, en el orden que pida la dirección.
- **Recoloreado por shader:** la paleta de cada zona (piel, pelo, ropa) se aplica en el juego, así que los colores de apariencia no multiplican las hojas.
- **Misma interfaz que el avatar vóxel** (`setup`, `apply_state`, `play_action`…): `PlayerAvatar`, `NpcAvatar` y `MonsterAvatar` eligen vóxel o sprite sin tocar `sim/` ni la red.
- **Destello de daño, translucidez y estados** con el mismo shader.

### 3. Escenario HD (`tools/art2d/materials/`, `tools/art2d/models/`)
- **Texturas HD por código:** albedo + mapa de normales, tileables, unos 256 px por metro, con la paleta de cada material como dato. Primer lote: hierba, tierra, adoquín, piedra, madera, yeso con entramado, tejas, paja, mármol, alfombra.
- **Suelo con mezcla por máscara:** un shader mezcla las texturas de cada tipo de suelo con bordes irregulares (como en el prototipo), en lugar de casillas.
- **Modelos 3D por código:** piezas (casas, muros, muebles, estatuas…) hechas con primitivas y extrusiones en Node, exportadas a glTF, con las texturas HD. Primer lote: los necesarios para la zona de pruebas.
- **Vegetación:** árboles, arbustos y matas como billboards HD con viento suave.
- **Estilo por zona:** cada zona lleva `"style": "hd2d"` o `"voxel"`; `ZoneView` elige cómo dibujarla. Lo no migrado sigue en vóxel.

### 4. Cámara, luz y posproceso
- **Cámara HD-2D:** de frente (sin giro de 45°), inclinación y distancia como en el prototipo, con zoom limitado. **Se quita el modo tercera persona (F9) en todo el juego**, también en las zonas que sigan en vóxel.
- **Relieve:** los desniveles caminables de `relief` se dibujan como **pendientes suaves** de hierba; los acantilados (más de 0,6 m) como **muros de roca o piedra** con textura HD. La simulación no cambia.
- **Ambientes:** los de `data/ambiences/` ganan los parámetros HD-2D (profundidad de campo arriba y abajo, bloom, oclusión ambiental, niebla volumétrica), respetando la calidad Baja/Media/Alta.
- **Oclusión:** lo que tapa al jugador se vuelve translúcido (casas, árboles, muros).

### 5. Revisión del arte
- **Láminas:** `node tools/art2d/sheet.mjs <pieza|animación>` genera una imagen ampliada con cada fotograma **numerado** (fila, columna) para señalar retoques.
- **Visor en el juego:** comando de prueba `/visor` (o escena propia) para ver un personaje animado en las 4 direcciones, cambiar cuerpo, raza, pelo y colores, y probarlo con cada ambiente.

### 6. Primer contenido
- **Cuerpos de hombre y mujer** con todas las animaciones base.
- **Tallas:** todas las razas usan el lienzo de 24×32; el enano ocupa unos 26 px de alto y el ogro llena el lienzo (más ancho, hombros y cabeza grandes). El equipo se ajusta por raza con desplazamientos, no con dibujos aparte.
- **Cabezas de las 5 razas** ([[D-016 Razas solo de aspecto con cabeza propia]]): humano, elfo (orejas), enano (nariz, más bajo), ogro (mandíbula, colmillos, más ancho) y lagarto (hocico, escamas, cola).
- **Pelos y ojos:** los estilos que hoy tiene la creación de personaje, en versión sprite.
- **Ropa interior básica** (camisa y pantalón) para que los cuerpos no salgan desnudos en el visor.
- **Zona de pruebas HD-2D:** un pequeño trozo de aldea con los materiales y modelos del primer lote, para comprobar el conjunto antes del HD-2.

## Pruebas
- **GUT (Claude):** generador de hojas (tamaños, anclajes, que cada pieza encaje en todas las animaciones), `SpriteRig` (orden de capas por dirección, espejo, fotograma por estado), elección vóxel/sprite por zona, mezcla del suelo, ambientes HD-2D por calidad.
- **Prueba de juego (usuario):** revisar las láminas y el visor (cuerpos, razas, pelos, animaciones) y pasear por la zona de pruebas.

## Decisiones tomadas
- Estilo, tamaño, proporciones, contorno, direcciones y fluidez: [[D-024 Estilo HD-2D con sprites propios de 24×32]].
- La interfaz no entra aquí: se rehace entera en HD-1.
- Sin modo tercera persona en todo el juego; relieve con pendientes suaves y muros; todas las razas en el mismo lienzo (2026-12-03).

---
← [[Planes]]
