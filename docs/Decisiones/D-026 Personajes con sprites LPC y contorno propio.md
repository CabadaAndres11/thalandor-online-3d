---
tags: [decision]
id: D-026
fecha: 2026-12-03
estado: sustituida por D-027
---
# D-026 · Personajes con sprites LPC y contorno propio

## Contexto
[[D-024 Estilo HD-2D con sprites propios de 24×32]] pedía dibujar todos los personajes por código. Las pruebas (24×32, 36×59, bases de IA a 64×96 y 48×72) no llegaron al nivel de detalle de la referencia (Dragon Quest III HD-2D), y cada animación nueva multiplica el trabajo por cuerpos, piezas y direcciones.

## Decisión
- Los personajes salen del **Universal LPC Spritesheet Character Generator** (Liberated Pixel Cup): piezas por capas (cuerpo, cabeza, ojos, pelo, ropa, armadura, armas) en fotogramas de **64×64**, figura de unos 32×48 px, **4 direcciones**.
- Animaciones de serie: andar, correr, reposo, reposo de combate, espadazo, estocada (lanza o bastón), lanzar hechizo, disparo, recibir daño, saltar, sentarse, emoción y trepar. **Las clases y habilidades usan esas animaciones**; no se dibujan animaciones nuevas salvo necesidad clara.
- **Contorno propio**: 1 px negro (#0E0A14) alrededor de la silueta y bordes oscuros unificados a ese negro, aplicado **en el juego** (shader sobre el personaje ya montado). Las hojas de LPC no se modifican.
- Piezas nuevas (armaduras, prendas): se derivan de piezas LPC existentes (recolor, recorte, combinación) a mano en Aseprite.
- Copia de trabajo del pack fuera del repositorio (`D:/Thalandor3D-assets/lpc`); al juego solo se copian las piezas usadas, con sus **créditos** (del `CREDITS.csv` de LPC) en un archivo del proyecto.
- Licencia: CC-BY-SA 3.0 / GPL 3.0 (según pieza): atribución obligatoria y derivados con la misma licencia. Compatible con el repositorio público.

## Por qué
Da de partida el detalle y, sobre todo, las animaciones en 4 direcciones de miles de piezas compatibles entre sí, gratis. El contorno acerca el aspecto a la referencia sin perder nada del original.

## Alternativas consideradas
- Sprites propios por código (D-024): poco detalle y animaciones muy caras.
- Bases generadas con IA: la herramienta gratuita es limitada y cada pieza nueva exigiría otra generación.
- Mana Seed (página gratuita): estilo más cercano, pero muy pocas piezas y animaciones.

## Afecta a
- [[D-024 Estilo HD-2D con sprites propios de 24×32]] (sustituye la parte de los personajes; el escenario HD-2D se mantiene)
- [[D-010 Arte propio hecho por código]]
- [[11 Arte y audio]]

---
← [[Índice de decisiones]]
