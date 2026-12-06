---
tags: [gdd]
estado: diseñado
actualizado: 2026-12-06
---

# 14. Hoja de ruta **[En curso]** (revisada el 2026-12-03, tras la 0.18.0)

Cada plan se diseña (spec), se planifica, se implementa con tests, se prueba y se publica antes de pasar al siguiente.

## Hechos
| Plan | Contenido | Versión |
|---|---|---|
| 1 | **Fundaciones y red:** proyecto Godot, cámara isométrica, red host-autoritativa, grupo por código, chat y exportación | 0.1.x |
| 2 | **Personajes vóxel:** creación y selección, modelo por piezas, apariencia, guardado | 0.2.0 |
| 3 | **Combate y las 5 clases** (3.1 y 3.2: vóxel propio, bestiario del prólogo, Brann) | 0.3.0–0.5.0 |
| 4 | **Progresión:** experiencia sin tope, atributos, talentos, mejoras del nivel 50 | 0.6.x |
| 5 | **Objetos:** botín, inventario, equipo visible por clase y tramo, mercader, durabilidad, pociones | 0.7.0 |
| 6 | **Renovación gráfica:** vóxel 2×, iluminación, ambientes, equipo, monstruos y ropa que sigue al cuerpo | 0.8.0–0.9.7 |
| 7 | **Identidad y creación de personaje:** cinco razas, apariencia ampliada, pantalla de inicio con el altar del Sol Negro y menús de piedra y oro | 0.10.0 |
| 8 (prólogo) | **Mundo y misiones, el prólogo:** zonas como datos, misiones, diálogos y escenas, el prólogo como tutorial, camino y capital, relieve, cuerpos de hombre y mujer, árbol de talentos en anillos y la primera bajada a la cripta | 0.11.x–0.17.0 |

## Pendientes

### Renovación 3D (prioritaria)
El juego pasa de vóxel a **3D**, con personajes generados por IA (Meshy) y rigueados en Blender con animaciones y vegetación de Quaternius ([[D-028 Todo en 3D con modelos de IA y assets libres]], que sustituye al HD-2D de [[D-024 Estilo HD-2D con sprites propios de 24×32|D-024]]). Los tramos mantienen el prefijo HD. Se adapta **por tramos**: cada tramo deja su contenido entero en el estilo nuevo y se publica jugable. La Arena se elimina ([[D-025 Arena eliminada]]).

| Tramo | Contenido |
|---|---|
| HD-0 · Cimientos | Protagonista fijo en 3D (modelo de Meshy con esqueleto y animaciones básicas); texturas HD y modelos 3D por código, cámara y posproceso, visor y láminas de revisión. **[Implementado]** (plan HD-0): la aldea 3D del prototipo ya está en el juego, con el protagonista, Brann, aldeanos y el muñeco rigueados, la víspera y `prologo_1` jugables, partida única y «Continuará» al final ([[D-030 Protagonista único, partida única y mundo por tramos|D-030]]). |
| HD-1 · Héroes e interfaz | Resto de animaciones del protagonista (ataques por arma, conjuros, esquiva, daño, muerte) y los VFX de las habilidades; pantalla de inicio; Brann y el muñeco; **toda la interfaz** (HUD, menús, inventario, diálogos con retratos, mapa). Sin creación de personaje ([[D-030 Protagonista único, partida única y mundo por tramos|D-030]]); el equipo visible queda en duda ([[15 Decisiones abiertas]]) |
| HD-2 · Prólogo | Aldea (sus tres momentos) y bosque; aldeanos, culto, sabuesos, jabalíes y lobos; escenas del prólogo |
| HD-3 · Capital | Camino, capital, palacio y cripta; ciudadanos, rey y corte, caravana, bandidos y arañas |
| HD-4 · Secundarias | Cementerio, mansión y aldea goblin; zombis, ratas, heraldo y reina no muertos, goblins, rey goblin, ogro, trasgos, limo y cocodrilo |
| HD-5 · Esporas I | Valdecampana, túneles, Bosque de los Susurros, Bastión de Vhalor y la Colonia (misiones 1–6); hongos del arco y sus jefes |
| HD-6 · Esporas II | Hijos del Micelio, Mycathra y el Palacio de la Reina (misiones 7–10); Mariscal definitivo y Reina Micelia |

### Después de la renovación
La demo es el **prólogo y el arco 1** completos, con las zonas que hagan falta, y acaba **hacia el nivel 60** ([[D-017 Mundo por zonas, hordas y demo del prólogo y arco 1|D-017]]). El orden define primero **qué hay en el mundo** (enemigos, misiones, secretos, oficios) y después **los objetos**, que se diseñan sabiendo para qué clases son, de dónde salen y con qué materiales se hacen.

| Plan | Contenido | Por qué en este orden |
|---|---|---|
| 9 | **Misiones secundarias y bestiario ampliado:** una misión secundaria por plan, cada una con su zona nueva y sus enemigos, fuera de la historia principal. 9 = **La mansión zombie** (0.18.0); siguen 9.1, 9.2… tras la prueba de cada una | Saber qué enemigos hay dice qué objetos y materiales pueden soltar |
| 10 | **Secretos:** clases ocultas con sus condiciones; **habilidades ocultas** que se desbloquean con condiciones ocultas o misiones y que la mayoría de clases pueden equiparse; **ventana de títulos**, que se ganan con misiones e hitos y dan estadísticas o efectos únicos | Usan el mismo motor de condiciones e hitos; fija cuántas clases hay antes de diseñar objetos |
| 11 | **Oficios:** herrero, peletero y demás; los enemigos sueltan **materiales**; recolección, recetas y fabricación | Fija los materiales disponibles antes de definir los objetos |
| 12 | **Sistema de objetos nuevo:** sin tiers; puede haber **sets**, pero no hace falta llevar las piezas juntas y cada una se consigue en un momento distinto de la historia (p. ej. el set de la Reina de los No Muertos); muchos objetos independientes, cada uno con sus estadísticas y, a partir de cierto nivel, **pasivas o habilidades propias**; **objetos únicos** con dónde y cómo conseguirlos; objetos fabricables; objetos como recompensa de misión | El núcleo del juego tras los oficios: conseguir los mejores objetos. Se diseña con enemigos, clases y materiales ya conocidos |
| 13 | **Mazmorra rehecha** (aspecto y funcionamiento) y **cofres con recompensas** | Reparte el botín nuevo |
| 14 | **Arco 1, primera mitad** (misiones 6–10): afueras de la capital y sus zonas | Con todos los sistemas listos |
| 15 | **Arco 1, final** (misiones 11–14): alcantarillas y submundo, las bajadas a la cripta y la salida rumbo al volcán | Cierra la historia de la demo |
| 16 | **Audio y marcos de grupo:** música y efectos (la interfaz se rehace en HD-1) | Pulido con todos los sistemas presentes |
| 17 | **Contenido y equilibrio de la demo:** colocar los objetos únicos y secretos, ajustar la progresión hasta el nivel 60 | Llena y equilibra todo lo anterior |

Notas:
- Los ajustes de kit del Venenero y del mago (D-021) se hicieron en el Plan 8.3h (0.17.1).
- La prueba de red entre casas se superó con WebRTC ([[D-020 WebRTC como red definitiva]]).

---
← [[00 Índice del GDD|Índice del GDD]]
