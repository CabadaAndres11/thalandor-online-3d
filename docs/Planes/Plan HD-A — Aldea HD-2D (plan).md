---
tags: [plan]
plan: HD-A
fecha: 2026-12-06
estado: en curso
---
# Plan HD-A — Aldea HD-2D: implementación

Spec: [[Plan HD-A — Aldea HD-2D (spec)]]. Todo dentro de `prototypes/hd2d/`; no se toca nada fuera de esa carpeta, salvo `docs/`.

## Tareas

1. **Datos del plano nuevo.** Reescribir `data/village.json` según `Aldea HD-2D plano v1.svg`, en metros (80 × 60) y con margen de hierba alrededor:
   - `size`, calles (`paths`) y zonas (`areas`: plaza, prado, agua, cercado);
   - `buildings` con `type`, `at`, `size`, `door` (lado) e `interior` (muebles);
   - decorado (`pieces`), puntos de PNJ y entradas, y rutas de paseantes.
   Se guarda la versión anterior como `data/village_v0.json` para poder volver.
2. **Comprobación de datos.** Escribir `tools/check_village.mjs`, que se ejecuta con `node` y comprueba tres cosas:
   - que ningún edificio se solape ni se salga del mapa;
   - que cada puerta dé a suelo libre;
   - que haya camino en la rejilla de 0,5 m desde el inicio en la forja hasta cada objetivo de la misión.
   El script debe pasar antes de seguir.
3. **Edificios con interior.** En `main.gd`, sustituir `_house` por `_building(def)`:
   - suelo, cuatro paredes con hueco de puerta (y ventanas), tejado aparte y colisiones por pared, no por caja;
   - tipos en una tabla de datos: forja, casa pequeña, entramado, panadería, cazador, establo e iglesia (blanca, con campanario).
4. **Mobiliario.** Añadir `_furniture(item, building)` con cama, mesa, sillas, estantería, chimenea, horno, fragua, yunque, barriles, alfombra, bancos y altar. Cada mueble es una caja o un sprite HD con su colisión. Las texturas nuevas salen de `tools/make_hd.mjs`: madera de suelo, yeso blanco y piedra de fragua.
5. **Corte al entrar.** En `_process`, si el jugador está dentro del rectángulo interior de un edificio, el tejado y la pared sur bajan a alfa 0 en 0,2 s; al salir, vuelven. Esta regla convive con la de translucidez de las casas que tapan al jugador.
6. **Protagonista.** Exportar desde `IA frente idle walk.aseprite` dos tiras PNG a `art/`, `hero_idle.png` y `hero_walk.png`. En `actor.gd` se reproducen con sus duraciones (220 ms y 150 ms), usando la vista de frente en todas las direcciones. El protagonista mide unos 1,8 m en el mundo.
7. **Misión recolocada.** En `data/demo.json`, cambiar solo las posiciones y los PNJ de cada paso; los textos se quedan igual. Se empieza dentro de la forja.
8. **Capturas y láminas.** Ampliar `tools/shot.gd` con varias vistas (plaza, forja por dentro, iglesia, rancho, colina) y generarlas en `capturas/`. Montar una lámina numerada para revisarla.
9. **Documentación y cierre.**
   - En el README del prototipo, la aldea nueva y cómo abrirla.
   - En `Planes.md`, el estado del plan.
   - Un commit por tarea o grupo lógico, en la rama `claude/hd2d-muestra`.

## Verificación
- Se pasa `node tools/check_village.mjs` en cada cambio de datos.
- La escena carga sin errores en modo `--headless`, comprobado con `shot.gd`.
- Reviso las capturas una a una antes de enseñarlas.
- El usuario juega «La víspera» completa.
