---
tags: [decision]
id: D-030
fecha: 2026-12-06
estado: aceptada
actualizado: 2026-12-06
---
# D-030 · Protagonista único, partida única y mundo por tramos

## Contexto
El plan HD-0 lleva al juego la aldea 3D del prototipo. Con un protagonista fijo ([[D-027 Protagonista fijo con animaciones generadas por IA|D-027]]) y todo en 3D ([[D-028 Todo en 3D con modelos de IA y assets libres|D-028]]), la creación de personaje, los guardados vóxel y el mundo vóxel ya no encajan.

## Decisión
- **Protagonista único:** siempre el pelirrojo; no hay creación de personaje.
- **Partida única:** la pantalla de inicio tiene *Nueva partida*, *Continuar* (si hay partida) y *Unirse a un grupo*. Nueva partida borra la partida que hubiera (pregunta antes). Los guardados anteriores (versión menor que 9) se borran sin migrar. Desde el 2026-12-31 el 3D usa su propia carpeta y no toca los personajes de la beta vóxel ([[10 Guardado]]).
- **Mundo por tramos:** solo se juega lo que ya está en 3D. En HD-0, la aldea en la víspera y la misión `prologo_1` (`data/quests/active.json`). Al terminarla sale «Continuará…» y se vuelve al título; *Continuar* deja al jugador en la plaza de la víspera, libre para pasear.
- El resto de zonas y misiones siguen en los datos, desactivadas, y vuelven cuando su tramo las pase a 3D (sus tests quedan como pendientes «HD-2»).
- El multijugador no se prueba hasta que el mundo esté entero en 3D.

## Por qué
Cada tramo se publica jugable y entero en el estilo nuevo; mezclar zonas vóxel y 3D, o mantener la creación de personaje para un protagonista fijo, costaría trabajo que luego se tira.

## Alternativas consideradas
- **Migrar los guardados vóxel:** el progreso no tiene sentido en un mundo que se rehace desde el principio.
- **Dejar jugable el mundo vóxel tras la aldea:** saltos de estilo y de escala de colisión entre zonas.

## Afecta a
- [[10 Guardado]], [[09 Interfaz]] (pantalla de inicio), [[07 Misiones]] (misiones activas), [[14 Hoja de ruta]] y [[15 Decisiones abiertas]].

---
← [[Índice de decisiones]]
