---
tags: [plan]
plan: HD-B
fecha: 2026-12-06
estado: hecho
---
# Plan HD-B — Personajes 3D por código: implementación

> **Estado (2026-12-06, noche): hecho y probado por el usuario.** Las tareas 1 a 7 se hicieron primero con modelos por código; se rechazaron y ese código se borró. Los personajes son modelos de Meshy (protagonista, Brann, aldeanos genéricos, soldado, cultista) y de Sketchfab (lobo y goblin), rigueados con `tools/blender/rig_character.py` y animados con la Universal Animation Library de Quaternius ([[D-028 Todo en 3D con modelos de IA y assets libres]]). Pendiente para otros pasos: modelos propios de los personajes con nombre y el palacio en 3D.

Spec: [[Plan HD-B — Personajes 3D por código (spec)]]. Todo se hace dentro de `prototypes/hd2d/`, salvo la documentación en `docs/`.

## Tareas
1. **Formato de modelos.** Crear `data/models.json` con dos esqueletos (humanoide y cuadrúpedo) y tres modelos (protagonista, goblin y lobo), cada uno como un árbol de piezas con primitiva, tamaño, material, desplazamiento y articulación. Añadir texturas nuevas en `make_hd.mjs`: cara del protagonista, cara del goblin, vaquero, pelaje gris y piel verde.
2. **Constructor.** Escribir `scripts/rig.gd` (`class_name Rig`), que monta el árbol de `Node3D` y mallas a partir de los datos. Cada articulación es un `Node3D` que gira, así que las piezas hijas lo siguen.
3. **Animaciones en datos.** Crear `data/anims.json` con las poses clave por esqueleto:
   - protagonista: idle, andar, tajo y golpe;
   - goblin: idle, andar, daga y golpe;
   - lobo: idle, trote, mordisco y golpe.
   En `rig.gd`, interpolar entre poses (cuaternión por articulación, con suavizado), permitir bucles y mezclar la parte superior (ataque) sobre la inferior (andar).
4. **Comprobación de datos.** Escribir `tools/check_models.mjs` para validar padres y articulaciones, que las animaciones usen articulaciones existentes y que los tiempos vayan en orden.
5. **Protagonista jugable.** En `main.gd`, el jugador pasa a ser un `Rig`:
   - se gira hacia donde camina;
   - anda con su animación;
   - el clic lanza el tajo y Espacio esquiva;
   - lleva la sombra circular.
   `actor.gd` se queda para los PNJ en sprite.
6. **Muestras en la aldea.** Un lobo en el prado y un goblin junto al camino norte, que deambulan, atacan al aire de vez en cuando y reaccionan al golpe del jugador (animación de golpe y retroceso).
7. **Capturas y láminas.** Añadir a `shot.gd` un modo de láminas con cada modelo de frente, de lado y en mitad de cada animación, sobre fondo neutro, y las vistas de la aldea con el protagonista 3D.
8. **Documentación y cierre.** Actualizar el README del prototipo y `Planes.md`, y hacer un commit por grupo lógico.

## Verificación
- Pasa `node tools/check_models.mjs`.
- La escena carga sin errores en `--headless`.
- Reviso las láminas una a una antes de enseñarlas.
- El usuario juega y valora el estilo.
