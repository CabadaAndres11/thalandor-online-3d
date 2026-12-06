---
tags: [plan, spec]
plan: HD-B
fecha: 2026-12-06
estado: aprobada
---
# Plan HD-B — Personajes 3D por código: diseño

## Objetivo
Probar en el prototipo `prototypes/hd2d` los personajes 3D low-poly hechos por código ([[D-028 Todo en 3D con modelos de IA y assets libres]]): el protagonista, un lobo y un goblin, animados con poses clave en datos y jugables en la aldea de HD-A.

**Sin tocar el juego principal:** se trabaja solo en el prototipo y en la rama `claude/hd2d-muestra`.

## Fuera de alcance
- Llevar el estilo al juego principal, que irá en otro plan.
- El resto de PNJ y enemigos. Los aldeanos de la aldea pasan a usar el mismo cuerpo, con colores y pelo distintos, solo si sale barato.
- El combate real: el lobo y el goblin deambulan, atacan al aire y reaccionan al golpe, pero sin IA de combate.

## Diseño

### Modelos como datos
- `data/models.json` define cada modelo como un árbol de piezas. Cada pieza tiene su primitiva (caja, cilindro, esfera, cápsula o prisma), tamaño, material (textura generada o color), posición respecto a su padre y articulación.
- **Protagonista:** de 4 a 5 cabezas de alto, con unos 1,6 m en total. Lleva su ropa fija: pelo rojo en punta (prismas), chaqueta roja abierta, camiseta blanca, vaqueros y zapatillas blancas. La cara es una textura generada con ojos y boca.
- **Esqueleto humanoide:** cadera, torso, cabeza, brazo y antebrazo, mano, muslo, pierna y pie. El goblin usa el mismo esqueleto con otras medidas: más bajo, cabeza grande con orejas puntiagudas, piel verde, taparrabos y daga.
- **Esqueleto cuadrúpedo (lobo):** cuerpo, cuello, cabeza con hocico y orejas, cuatro patas de dos tramos y cola de dos tramos.

### Animación
- `data/anims.json`: para cada esqueleto y animación, una lista de poses clave con su tiempo (los ángulos de cada articulación), si hace bucle y la curva de suavizado.
- Animaciones de la muestra:
  - Protagonista: idle (respiración), andar y tajo cruzado.
  - Goblin: idle, andar y ataque con daga.
  - Lobo: idle, trote y mordisco.
  - Todos: recibir golpe.
- Un script de animación (`rig.gd`) interpola entre poses y mezcla la parte superior del cuerpo (ataque) con la inferior (andar).

### En la aldea
- El jugador controla al protagonista 3D, que se gira hacia donde camina. Clic ataca y Espacio esquiva, como ahora.
- Un lobo deambula por el prado de los jabalíes y un goblin junto al camino norte, solo como muestra.
- Los PNJ de la misión siguen siendo sprites hasta que se decida otra cosa.

## Pruebas
- **Datos:** un script (`tools/check_models.mjs`) valida que cada pieza tenga padre, que cada animación use articulaciones que existen y que los tiempos vayan en orden.
- **Capturas:** se toman con `shot.gd` en varias poses, con láminas de cada modelo de frente, de lado y en mitad de cada animación.
- **Prueba de juego:** la hace el usuario.

## Decisiones tomadas
- Low-poly con primitivas, de 4 a 5 cabezas y con poses clave en datos.
- Se hace primero en el prototipo, con el protagonista, un lobo y un goblin.

---
← [[Planes]]
