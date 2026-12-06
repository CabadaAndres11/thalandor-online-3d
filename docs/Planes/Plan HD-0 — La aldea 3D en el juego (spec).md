---
tags: [plan, spec]
plan: HD-0
fecha: 2026-12-06
estado: aprobada
---
# Plan HD-0 — La aldea 3D en el juego: diseño

## Objetivo
Llevar al **juego de verdad** lo que el prototipo `prototypes/hd2d` ya tiene en 3D:
- la **aldea en la víspera** (plano nuevo, casas con interior, muebles, puertas, farolas, vegetación, colina);
- el **protagonista pelirrojo** con sus animaciones;
- **Brann, Mira y los aldeanos** rigueados;
- la misión **«La víspera» (`prologo_1`)** completa.

**Por qué:** el estilo 3D ya está probado en el prototipo ([[D-028 Todo en 3D con modelos de IA y assets libres]]). Este paso lo convierte en el juego y deja el formato y el código listos para que los tramos siguientes (prólogo, bosque, capital) solo produzcan contenido.

**Al terminar:**
- Título → **Nueva partida** → la aldea en la víspera.
- Se juega `prologo_1` de principio a fin: Mira, recados, práctica con Brann, colina y fiesta.
- Tras la escena de la fiesta aparece **«Continuará»** y se vuelve al título.

## Decisiones del usuario
- **Protagonista fijo:** siempre el pelirrojo, sea cual sea la clase. Más adelante cambiará el **atuendo** según la clase (límites de Meshy), no el personaje.
- **Alcance:** solo es jugable lo que ya está en 3D. El resto del mundo queda **desactivado** hasta su tramo.
- **Partidas guardadas:** las existentes se borran (no hay migración).
- **Creación de personaje:** se elimina.
- **Multijugador:** no se prueba hasta acabar el traspaso. El código de red se mantiene funcionando (los tests lo cubren), pero no se diseña nada nuevo para él.
- **Enfoque A** (elegido): el constructor de la aldea del prototipo pasa a `game/`, la zona `aldea` se reescribe en el formato del prototipo y la simulación saca las colisiones de esos mismos datos.

## Fuera de alcance
- `prologo_2` (asalto), las dos versiones de la aldea, y quitar el lobo y el goblin de muestra: **HD-2**.
- El palacio y la capital: **HD-3**.
- Atuendos por clase, interfaz nueva de héroes y VFX de habilidades: **HD-1**.
- Probar o adaptar el multijugador.
- Borrar el código vóxel que aún usan las zonas desactivadas (monstruos, piezas `.vox`, `ZoneView`). Se borra en el tramo que deje cada parte sin uso; todo está a salvo en la rama `voxel`.

## Enfoques considerados
| | Enfoque | Resultado |
|---|---|---|
| **A** | Traer el constructor del prototipo a `game/`; zona `aldea` en el formato del prototipo; colisiones derivadas de los mismos datos con cuadrícula fina | **Elegido.** Conserva lo que funciona en el prototipo (aspecto) y en el juego (misiones, diálogo, red, tests) |
| B | Convertir el prototipo en el juego y meterle red, misiones y combate | Descartado: el prototipo es un script único con su misión de demo; habría que rehacer lo que el juego ya tiene probado |
| C | Mantener el formato vóxel y dibujar cada pieza con un equivalente 3D | Descartado: pierde el plano nuevo y las casas con interior (las casas vóxel son macizas) |

## Diseño

### 1. Formato de zona 3D (`data/zones/aldea.json`)
- La zona `aldea` pasa a tener el **formato de `prototypes/hd2d/data/village.json`**: `size`, `hills`, `building_types`, `furniture`, `paths`, `areas`, `buildings` (con `door` e `interior`), `pieces`, `torches`, `scatter`.
- Lleva una marca **`"style": "3d"`**. Las zonas sin ella siguen en vóxel (y desactivadas).
- **Se conserva lo que usan las reglas:**
  - `npcs` (id, posición, orientación; ahora con `model`);
  - `quest_points` (los del prototipo: `mira_casa`, `colina`, `plaza`);
  - `entries`, `respawn`, `spawns` (el muñeco de práctica como `training_dummy`), `walkers`, `ambience`, `levels`.
- **Posiciones en metros con decimales** (`[31.4, 23.35]`), no en celdas. `CollisionMap` y `ZoneLayout` pasan los campos de celda (`spawn_cell`, `respawn_cell`, PNJ, puntos, `walkers`) a la resolución de la zona.
- **Vegetación fija en los datos** *(decisión de diseño)*. Árboles, arbustos y rocas se generan una vez con el generador del prototipo y se guardan en el JSON, porque la simulación necesita las mismas posiciones en el anfitrión y en los clientes. Pueden quedar algo distintos de como están ahora en el prototipo.
- **Variantes** *(decisión de diseño)*:
  - La **base del archivo pasa a ser la víspera**. La aldea quemada (tiendas, tumbas, heridos, Verrin) y la variante `asalto` se quitan y se rehacen en HD-2.
  - `prologo_1` sigue con `moment: {aldea, vispera}`, y la variante `vispera` queda vacía. Así la clave de instancia (`aldea~vispera#p1`) y sus tests no cambian.
- **Definiciones compartidas** (`building_types`, `furniture`, modelos de piezas como la hoguera o las vallas) van a un archivo aparte, `data/zones/pieces_3d.json`, para que el bosque y la capital las reutilicen.
- El validador del prototipo (`check_village.mjs`) pasa a `tools/` y se ejecuta sobre las zonas 3D (solapes de edificios, muebles, PNJ y obstáculos).

### 2. Colisiones (`sim/`)
- `CollisionMap` gana una **resolución** (celdas por metro): 1 en zonas vóxel, **4 (25 cm)** en zonas 3D.
- `Movement` y el buscador de caminos trabajan en celdas de esa resolución, sin cambiar su lógica.
- La disposición 3D (`ZoneLayout` o una clase hermana) **rasteriza** desde los datos:
  - paredes de edificios con su hueco de puerta;
  - muebles (con el giro de 90/270 que intercambia ancho y fondo);
  - piezas, farolas, troncos de árbol, agua y el borde de la colina si hace falta.
- **Las puertas no bloquean:** son solo visuales y se abren al acercarse (como en el prototipo).
- **Alturas:** la simulación sigue sin `y`, como ahora. La vista pone a los personajes sobre el suelo con la función de altura de la colina del prototipo (`0.5 + 0.5·cos`), que pasa a la disposición 3D y sustituye al `relief` vóxel en estas zonas.

### 3. Vista de la zona (`game/`)
- El código de construcción del prototipo (`main.gd`: terreno, caminos, edificios, interiores, muebles, puertas, farolas, vegetación, colina) se separa en una clase **`VillageBuilder`** (o `ZoneView3D`) en `game/`.
- `GameSession` elige el constructor según `style`: 3D → `VillageBuilder`; vóxel → `ZoneView`.
- Se conserva del prototipo:
  - el **corte de tejados y paredes** al entrar en un edificio;
  - las **puertas** que se abren;
  - la luz y el ambiente de atardecer.
- Los assets (`art/models`, `art/props`, texturas) pasan de `prototypes/hd2d/` a `assets/3d/` en el proyecto principal.

### 4. Personajes
- **`PlayerAvatar`** usa el modelo del héroe (`HeroModel` traído del prototipo) en lugar de `HumanRig`. Mantiene su interfaz: `apply_state`, `play_action`, barra de vida, nombre.
  - Reposo, trote, combo de espada de 3 golpes, esquiva y golpe recibido salen de las animaciones ya horneadas.
  - Las animaciones que aún no existen (conjuro, muerte) usan la más cercana disponible y quedan apuntadas para HD-1.
  - **La simulación decide el golpe;** el avatar solo encadena el combo cuando le llegan ataques básicos seguidos.
  - **El paso adelante de cada golpe** (0,3 m) lo mueve la simulación como parte del ataque básico, con colisiones, para que se sienta como en el prototipo *(decisión de diseño)*.
  - **La clase por defecto (`villager`)** se ve con la espada y el combo hasta HD-1.
- **`NpcAvatar`** usa `NpcModel` (trabajar, hablar, mirar al héroe al acercarse, asentir) con el `model` del PNJ. Conserva marcas de misión, nombre y aviso de hablar.
- **El muñeco de práctica** es un `MonsterAvatar` con modelo 3D (el del prototipo).
- **Escenas** (`cutscene_actor`): los actores usan los mismos modelos 3D.

### 5. Misión y escenas
- `prologo_1` no cambia de pasos.
- Las escenas del prólogo que se juegan aquí (`prologo_colina`, `prologo_fiesta`) se **recolocan** en el plano nuevo: actores y cámara.
- **`prologo_alarma` no se reproduce:** al terminar `prologo_1` se muestra **«Continuará»** y se vuelve al título. Es temporal y lo quita HD-2.
- **Misiones activas** *(decisión de diseño)*: una lista en los datos dice qué misiones existen en esta versión; en HD-0 es solo `prologo_1`.
  - `prologo_2` y las demás no arrancan.
  - La validación de misiones y escenas solo revisa las activas, porque las otras apuntan a puntos y variantes que ya no están.
- **Partida terminada** *(decisión de diseño)*: Continuar con `prologo_1` acabada te deja en la plaza de la víspera, paseando, con un aviso de «Continuará».
- **Diálogos:** si alguno nombra lugares que ya no existen en el plano nuevo, se ajusta el texto.

### 6. Inicio de partida y guardado
- **Se eliminan** la creación de personaje, la selección de personaje y su importar y exportar.
- **Título:**
  - **Nueva partida** crea al protagonista (clase por defecto, apariencia fija) y entra en la aldea.
  - **Continuar** aparece si hay partida.
  - Unirse a un grupo se mantiene en el menú.
- **Una sola partida**, que se guarda como ahora (`CharacterStore` con un único personaje).
- **Las partidas antiguas se borran de verdad** al arrancar: se sube la versión de guardado y se eliminan los archivos anteriores, también los que `retire_old` había apartado en `OLD_DIR`.

### 7. Mundo desactivado
- Las salidas de la aldea hacia otras zonas quedan **cerradas** (sin marcador).
- La Arena y los accesos de prueba no aparecen en el menú.
- **Los datos de las demás zonas no se tocan.** Sus tests de datos siguen pasando.
- **Se marcan como pendientes hasta su tramo:**
  - los tests de flujo que recorren otras zonas;
  - los de `prologo_2` y `prologo_3`.

### 8. Prototipo
- Tras el traspaso, `prototypes/hd2d` se queda solo como **banco de pruebas de arte** (`rig_character.py`, `shot.gd`, el palacio hasta HD-3).
- Su aldea y su misión de demo se borran: la aldea vive en el juego.

## Tests (GUT)
- **Colisiones:**
  - rasterizado a 25 cm (pared, hueco de puerta, mueble girado);
  - `Movement` sin atravesar paredes finas a cualquier velocidad, incluida la esquiva.
- **Datos:** la zona `aldea` carga, valida y tiene los PNJ y puntos que pide `prologo_1`.
- **Flujo:** `prologo_1` completo en simulación (el test de prólogo existente, adaptado) termina en «Continuará».
- **Vista:**
  - la aldea se construye sin errores;
  - el avatar del héroe reproduce el combo y la esquiva según el estado.
- **Inicio:** Nueva partida → aldea; las partidas antiguas se retiran.

## Lo que decide quien lo construya
- Nombres de clases y archivos nuevos, y cómo se reparte el `main.gd` del prototipo.
- Si las colisiones 3D viven en `ZoneLayout` o en una clase aparte.
- Cómo se mapean animaciones que faltan.
- El orden de las tareas y cómo se migran los tests afectados.
