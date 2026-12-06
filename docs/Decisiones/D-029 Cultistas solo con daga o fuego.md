---
tags: [decision]
id: D-029
fecha: 2026-12-06
estado: aceptada
actualizado: 2026-12-06
---
# D-029 · Cultistas solo con daga o fuego

## Contexto
En el bestiario del prólogo había tres tipos de cultista raso: el cultista con daga, el arquero del culto (a distancia, con arco) y los jefes. Con el paso al 3D, el cultista tiene un único modelo de Meshy y hay que decidir qué animaciones lleva.

## Decisión
- Los cultistas solo pelean de dos maneras:
  - **Cultista** (`cultist`): cuerpo a cuerpo, con daga.
  - **Piromante del culto** (`cult_pyromancer`, antes `cult_archer`): mago de fuego a distancia. Se aleja si te acercas a menos de 5 m y lanza *Saeta de fuego* (`cult_fire_bolt`, daño mágico de fuego) con la animación de lanzar hechizo.
- **No hay cultistas arqueros.** Nhazar invoca piromantes en la fase 3, y las zonas que tenían arqueros del culto ahora tienen piromantes.
- **Modelo 3D:** un solo modelo con dos conjuntos de animaciones:
  - daga: atacar, golpe, muerte;
  - fuego: preparar el hechizo, mantenerlo y lanzarlo, con las manos vacías.

## Por qué
Encaja mejor con un culto de fuego y simplifica el arte: un modelo y dos juegos de animaciones de la librería, sin arco ni flechas.

## Alternativas consideradas
- **Mantener al arquero:** obliga a un arco, a animaciones de tiro y a flechas solo para este enemigo.

## Afecta a
- [[05 Combate]] (bestiario del prólogo y fase 3 de Nhazar).
- [[11 Arte y audio]] (modelo del cultista).
- [[D-028 Todo en 3D con modelos de IA y assets libres]].

---
← [[Índice de decisiones]]
