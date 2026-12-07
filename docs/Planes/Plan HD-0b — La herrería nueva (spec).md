---
tags: [plan, spec]
plan: HD-0b
fecha: 2026-12-07
estado: aprobado
---
# Plan HD-0b — La herrería nueva: diseño

## Objetivo
La herrería de la aldea 3D deja de ser una casa más (caja de piedra con tejado rojo) y pasa a ser el edificio que se reconoce de un vistazo, inspirado en la imagen de referencia del usuario: tejado de pizarra azul muy empinado, entramado, una gran chimenea de piedra con la fragua encendida hacia la calle y una tarima con toldo donde Brann trabaja a la vista. Dentro, además de la casa y tienda de Brann, queda **el cuarto del protagonista** (vive con Brann).

## Fuera de alcance
- **Funciones del cuarto** (para un plan posterior): la cama como punto de reaparición y descanso, y el baúl como almacén personal. Ahora son decoración.
- **Empezar la víspera en el cuarto** (el personaje se levanta de su cama): también más adelante, porque cambia el prólogo.
- Otras casas, caminos y el patio de práctica del muñeco: no cambian.

## Diseño
**Sitio:** la misma planta de 10×8 m en (28, 21.5), puerta al sur. La tarima ocupa la franja entre la fachada sur y el camino principal (unos 2,2 m; el camino empieza en z 32,2).

```
                      norte
   ┌───────────────────────┬────────────┐
   │ estante   banco  armas│ TU CUARTO  │  cuerpo alto: pizarra azul
   │                       │ cama  baúl │  muy empinada, buhardillón
   │ Brann: cama, mesa     ╪ (puerta)   │
   ├────────┐              │ estante    │
 ▓▓▓▓      │   [puerta]   └────────────┘
 ▓ C ▓   yunque  cubo  piedra de afilar  ← tarima con toldo
 ▓▓▓▓    ·Brann forjando·   barriles
 ════════════ camino principal ════════════
```

**Exterior**
- **Dos cuerpos:** uno alto con tejado de pizarra azul muy empinado y un buhardillón, y otro más bajo con su propio tejado junto a la chimenea (volúmenes a distintas alturas, como en la referencia).
- **Muros:** zócalo de piedra abajo y entramado de madera arriba.
- **Chimenea grande** de piedra en la esquina suroeste, por fuera de la planta, con la boca de la fragua encendida mirando al sur (brillo y luz como la fragua de ahora) y humo. De ella cuelga un estandarte de tela.
- **Tarima** de madera a lo largo de la fachada sur, con un toldo de tela sobre la zona de trabajo; banderines desde el alero, barriles y cubos.

**Fragua exterior**
- El yunque, el cubo y la piedra de afilar salen a la tarima, junto a la boca de la chimenea.
- Brann trabaja ahí, de cara a la calle, con su animación de trabajo; se gira hacia el jugador que se acerca, como ahora.

**Interior**
- **Parte de Brann** (oeste y centro): banco de trabajo, soporte de armas y estante (la tienda), su cama, mesa y silla.
- **Cuarto del protagonista** (este): separado por un **tabique interior con puerta propia**. Dentro, cama, baúl, mesilla y estante.
- Todo transitable (norma: los edificios tienen interior). Al entrar se ocultan el muro sur y los tejados, como en las demás casas; los tabiques interiores siguen visibles.

**Técnica**
- La herrería tiene su **propio constructor por código** (las demás casas siguen como están).
- **Tabiques interiores con puerta:** nuevos en los datos de los edificios; colisionan, abren su puerta al acercarse alguien y los comprueba `tools/check_zone3d.mjs`.
- **Tarima, toldo, chimenea grande, estandarte y banderines:** descritos en los datos de la zona (`data/zones/aldea.json` y `pieces_3d.json`), no fijos en el código.
- La colisión de la chimenea y de los objetos de la tarima entra en el mapa de colisiones. La tarima se pisa.

## Pruebas
- **Datos:** la herrería tiene su tabique con puerta y el cuarto contiene cama y baúl. La tarima, la chimenea y los objetos de fuera no tapan la puerta ni el camino, y Brann queda en un sitio libre de la tarima.
- **Construcción:** el constructor de la herrería crea los dos cuerpos con sus tejados, la chimenea con la boca encendida, la tarima, el toldo y el estandarte. La puerta del tabique se abre cuando alguien se acerca, y al entrar se ocultan el muro sur y los tejados.
- **Colisión:** se puede ir desde la calle hasta el cuarto (a través de la puerta de la casa y la del tabique), y la chimenea no se atraviesa.
- **Comprobación de la zona:** `check_zone3d` pasa.
- **Visual:** capturas desde la cámara del juego para revisar el aspecto antes de la prueba de juego.

## Decisiones tomadas
- **Por código, no modelo en Blender:** mantiene sin cambios el entrar, la ocultación de muros y la colisión, y es fácil de retocar (elegido por el usuario).
- **Fragua exterior con Brann trabajando a la vista (elegido por el usuario).**
- **Cuarto del protagonista dentro de la herrería (idea del usuario).** Su papel será punto de partida y lugar con función (cama y baúl), pero ahora solo se diseña la zona y las funciones quedan para más adelante.
- **La planta y la puerta se quedan donde están** y la chimenea va en la esquina suroeste, junto al patio de práctica (propuesta aprobada).

---
← [[Planes]]
