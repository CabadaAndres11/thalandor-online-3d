---
tags: [decision]
id: D-027
fecha: 2026-12-04
estado: sustituida en el arte por D-028 (modelo 3D); sigue vigente el protagonista fijo
---
# D-027 · Protagonista fijo con animaciones generadas por IA

## Contexto
[[D-026 Personajes con sprites LPC y contorno propio]] no convenció: LPC se ve plano frente a la referencia (Dragon Quest III HD-2D). Se replanteó el arte de personajes desde cero y se probaron cuatro caminos para animar: recortar y rotar piezas de una base de IA, un muñeco toon en Blender, extremidades dibujadas por código sobre el modelo, y láminas de animación generadas por IA. Solo la última dio el resultado buscado.

## Decisión
- **Protagonista fijo:** un único héroe para toda la historia. Es pelirrojo con el pelo en punta y lleva chaqueta roja abierta, camiseta blanca, vaqueros y zapatillas blancas. Modelo: `docs/Referencia/Protagonista modelo (IA, sin fondo).webp`.
- **Ropa fija:** el equipo **no cambia su aspecto**; no hay piezas por capas ni equipo visible.
- **Tamaño:** fotograma de **64×96**, con la figura de unos 90 px de alto. Base limpia en 4 vistas: `docs/Referencia/Protagonista base 96px.aseprite`.
- **Vistas:** frente, espalda y un lateral; el otro lateral es el mismo **volteado**.
- **Animaciones:** las genera el usuario con IA, gratis, como láminas de 8 fotogramas por fila sobre el modelo. Claude las monta en Aseprite:
  1. Pasa cada fotograma a su rejilla de píxeles a 96 px de alto, usando la transparencia de la imagen.
  2. Limpia el contorno (1 px #0E0A14, sin píxeles sueltos ni rayas del borde).
  3. Comprueba que no baile, quita los fotogramas que sobran y fija las partes que la IA mueve sin querer, como los pies en el idle.
  4. Ajusta los tiempos.
- **Validadas:** idle de frente (4 fotogramas de 220 ms) y walk de frente (8 fotogramas de 150 ms), en `docs/Referencia/Muestra animaciones/IA frente idle walk.aseprite` (fuente: `Protagonista idle y walk de frente (IA).webp`).
- **Juego completo previsto:** idle, andar, correr, ataques por familia de arma, conjuros, esquiva, usar objeto, recibir daño, morir y emoción, en las tres vistas.
- **Enemigos:** las bestias pueden salir de los packs LPC descargados en `D:/Thalandor3D-assets/oga` (lobo, jabalí, araña, gólem, minotauro, animales). Los humanoides (goblins, zombis, limos, sectarios) quedan pendientes: los busca el usuario, y los sectarios probablemente se modifiquen a mano.
- **Licencias:** el repositorio pasa a **privado**, así que valen assets con licencia no redistribuible.

## Por qué
Las láminas de IA dan el detalle y la fluidez de la referencia, cosa que no consiguieron ni el dibujo por código ni Blender. Con ropa fija, cada animación se hace una sola vez, sin multiplicar el trabajo por piezas de equipo.

## Alternativas consideradas
- **LPC:** se ve plano y no encaja con la referencia.
- **Blender (muñeco toon renderizado a 64×96):** queda borroso y la cara no se lee de lado.
- **Extremidades dibujadas por código sobre el modelo:** pierden el detalle de la ropa y el movimiento queda rígido, incluso con giro de tronco y estela en el ataque. Se descartó tras varias rondas.
- **agent-sprite-forge:** necesita vídeo por IA de pago, así que rompe el presupuesto 0.
- **SpriteCast** (2026-12-04): la IA que redibuja es la API de OpenAI, de pago; la vía gratis es manual con ChatGPT y queda peor.
- **Webs de sprites por IA** (PixelLab, PixelBox, Generor…): todas tienen cuotas que no dan para el juego completo.
- **SDXL + ControlNet + IP-Adapter en Google Colab** (2026-12-04): sin límite de usos, pero dio un error tras otro (RAM, versiones de librerías) y se abandonó antes de generar nada. El notebook está en `tools/colab/`.

## Afecta a
- [[D-024 Estilo HD-2D con sprites propios de 24×32]]: sustituye la parte de los personajes; el escenario HD-2D se mantiene.
- [[D-026 Personajes con sprites LPC y contorno propio]]: queda sustituida.
- [[D-016 Razas solo de aspecto con cabeza propia]] y la creación de personaje: quedan en duda (ver [[15 Decisiones abiertas]]).
- [[11 Arte y audio]], [[14 Hoja de ruta]] (tramos HD-0 y HD-1).

---
← [[Índice de decisiones]]
