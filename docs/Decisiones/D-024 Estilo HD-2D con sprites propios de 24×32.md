---
tags: [decision]
id: D-024
fecha: 2026-12-03
estado: sustituida en parte por D-026 y D-027 (personajes); el escenario sigue vigente
---
# D-024 · Estilo HD-2D con sprites propios de 24×32

## Contexto
El estilo vóxel convence cada vez menos. Se probó una demo HD-2D de la aldea y la misión «La víspera» (`prototypes/hd2d`) y gustó.

## Decisión
- El juego pasa de vóxel 3D a **HD-2D**: personajes, monstruos y objetos sueltos como **sprites pixel art** sobre un mundo 3D con texturas pixel art, luz dinámica y postproceso (bloom, profundidad de campo, niebla, oclusión).
- Los personajes miden **24×32 px**, con proporciones estilizadas (unas 3 cabezas), brazos propios, contorno oscuro y equipo por capas.
- **Escenario con texturas HD generadas por código** (albedo + mapa de normales), no pixel art: suelos, paredes, tejados y alfombras con relieve, brillo y luz real. Los objetos grandes (estatuas, muebles, trono) serán modelos 3D con esas texturas; los sprites quedan para personajes, monstruos y efectos.
- Referencia visual: Dragon Quest I-II y III HD-2D (colores saturados, maqueta con desenfoque, braseros y luz cálida en interiores).
- **Todo el arte es propio y se hace por código** (sigue [[D-010 Arte propio hecho por código]]): Claude lo genera a partir de datos y el usuario lo dirige y corrige con láminas de revisión y un visor.
- Personajes y monstruos en **4 direcciones** (una en espejo) y **animación media**: andar de 6 fotogramas, ataques de 4-5.
- La migración se hace **por tramos de contenido** (HD-0 a HD-6 en la [[14 Hoja de ruta]]): cada tramo adapta entero su mundo, personajes, monstruos, VFX y escenas, y se publica jugable. Lo aún no adaptado sigue en vóxel mientras tanto.
- La **interfaz** se rehace **entera de una vez en el tramo HD-1**, porque es común a todo el juego.
- Este plan tiene **prioridad** sobre los pendientes 10–17.

## Por qué
Más personalidad y mejor iluminación y VFX con el mismo motor. Las reglas (`sim/`), la red, las misiones y los datos no cambian. Hacer los sprites nosotros garantiza un estilo único y ajustable.

## Alternativas consideradas
- Seguir con vóxel y retocarlo.
- 3D low-poly o realista (pocos assets gratuitos coherentes y mucho modelado).
- Sprites de terceros (LPC): rápidos, pero estilo ajeno y licencia CC-BY-SA.
- 16×24 px (poco detalle para el equipo) o 32×48 px (cuatro veces más trabajo).

## Afecta a
- [[D-001 Motor Godot 4 y estilo vóxel 3D]] (el estilo vóxel queda sustituido; el motor se mantiene)
- [[D-002 Cámara isométrica]] (la cámara pasa a ser casi fija)
- [[D-015 Vóxel 2× y renovación gráfica en cuatro partes]]
- [[11 Arte y audio]]
- [[14 Hoja de ruta]]

---
← [[Índice de decisiones]]
