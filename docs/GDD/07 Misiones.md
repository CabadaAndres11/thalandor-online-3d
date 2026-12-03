---
tags: [gdd]
estado: en curso
actualizado: 2026-12-03
---

# 7. Misiones **[En curso]** (motor implementado en la 0.12.0, Plan 8.2; prólogo en la 0.13.0 y la 0.14.0, Plan 8.3a y Plan 8.3b; el arco 1 en la 8.4–8.5)

- **Tipos:** matar X, recoger objetos que sueltan los monstruos, hablar con alguien o entregarle un objeto, explorar una ubicación, derrotar a un jefe.
- **Cadenas:** se encadenan mediante requisitos (misión previa completada, nivel mínimo, clase).
- **Progreso por personaje.** En grupo, una muerte cuenta para todos los miembros cercanos que tengan la misión activa.
- **Recompensas:** experiencia, oro y, opcionalmente, un objeto a elegir entre varios.
- **Misiones especiales:** prueba de rango de clase (nivel 50) y misiones de cambio de clase ([[04 Personajes y progresión|§4.9]]).

## Motor de misiones (0.12.0) **[Implementado]** ([[D-018 Misiones en el anfitrión con objetivos fijos y marcas]])
- **Misiones como datos** en `data/quests/<id>.json`: pasos en orden; dentro de un paso, objetivos en cualquier orden. Requisitos (misiones previas, nivel, clase, marcas que hacen falta o que lo impiden), `auto` (empieza sola), quién la da y a quién se entrega, diálogos de oferta, progreso y entrega, objetos que entrega al empezar (`give`).
- **Tipos de objetivo:** `talk`, `deliver`, `kill`, `collect`, `reach`, `interact`, `scene`, `choice` y, desde la 0.13.0, `hit` y `hit_secondary` (golpes a un tipo de monstruo, con el ataque básico o el secundario), `dodge` (esquivas) y `class` (tener clase). Cualquier objetivo puede llevar `label`: el texto que muestra el recuadro, con su cuenta. Desde la 0.14.1 lo que se recoge cae al suelo junto al monstruo, como botín personal, y cuenta al recogerlo. Matar, recoger y llegar cuentan para todos los del grupo que estén a 30 m y tengan ese objetivo; hablar, examinar, escenas y decisiones son de cada uno. Un mismo monstruo cuenta para todos los objetivos del paso a la vez.
- **Al terminar un paso o la misión** (`on_done`): marcas de historia, marcas del personaje (`tutorial_done` abre el juego en grupo), una escena, un momento a solas, objetos y la misión siguiente.
- **Recompensas:** `levels` da la experiencia que piden los siguientes niveles (se conserva la que ya llevabas), además de oro, objetos y uno a elegir. Sin sitio en la bolsa, la entrega se rechaza sin perder nada.
- **Objetos de misión** (`slot: "quest"`): van a la bolsa apilados hasta 99, con borde dorado y la etiqueta *Objeto de misión*. No se venden, no se equipan, no se usan ni salen de la bolsa; solo la misión los quita al entregarlos, terminarla o abandonarla.
- **Lo lleva el anfitrión**, como el nivel y la bolsa; las peticiones del cliente (`QUEST_ACTION`) se comprueban: distancia al PNJ o al punto, que el paso lo pida, que la marca la ofrezca el diálogo.
- **Comandos de prueba** del anfitrión: `/mision <id>`, `/mision paso`, `/mision fin`, `/mision borrar <id>`, `/marca <nombre>`, `/marca quitar <nombre>`.
- Una misión puede llevar su propio `moment` (vale desde el primer paso) y su propio `give`, que acepta también objetos normales (pociones).
- La cadena de ejemplo de la 0.12.0 se ha borrado.

## El prólogo (0.13.0) **[Implementado]** (Plan 8.3a, [[D-019 Prólogo como tutorial y clase en el asalto]])
- Es el **tutorial**: cada paso enseña algo con una frase en el recuadro bajo el minimapa (*Muévete con WASD hasta Mira*, *Golpes al muñeco 3/10*).
- **La víspera** (`prologo_1`, empieza sola al crear el personaje, a solas en `aldea/vispera`): llegar a Mira y hablar con ella, los tres recados de Brann (al panadero, al cazador y a la anciana), el muñeco de práctica (10 golpes y 3 esquivas; desde la 0.14.1 sin clic derecho, porque el aldeano no lo tiene; Brann da 2 pociones), la colina al atardecer y la fiesta con el cuerno.
- **El asalto** (`prologo_2`, a solas en `aldea/asalto`; desde la 0.15.0 las peleas y el secuestro pasan en la escena y los enemigos aparecen al elegir clase, con la marca `despertar`): seguir a Mira, la plaza y el secuestro, perseguir a Mira y **elegir la clase** cuando despierta el poder (la ventana sale sola y no se cierra sin elegir), el alba, 4 sabuesos y **el acólito del asalto**, que huye al 10 %, y Brann caído en la puerta. Al terminar: 2 niveles, la marca `tutorial_done` y la vuelta a la aldea en ruinas.
- **Llegan tarde** (`prologo_3`, en el mundo compartido): ayudar a los supervivientes, la llegada de Verrin, el rastro en el bosque (campamento, máscara, huellas de carro y el río), la anciana llama al héroe *Thal An Dor* (marca `apodo`) y Verrin habla de la capital. 1 nivel y la marca `prologo_3_hecho`. La **máscara del culto** se queda en la bolsa para la 8.3b.
- **La capital** (`prologo_4`, 0.14.0, Plan 8.3b): en el mundo compartido, tras *Llegan tarde*. La caravana del Camino de Sumerhold y la emboscada (4 bandidos, 2 arqueros y el cabecilla), la llegada a Sumerhold, la audiencia con el rey, Oriel y lord Maren, la máscara para Oriel y el encargo del rey, que pone la marca `cripta_abierta` y abre la reja de la cripta. 1 nivel, 100 de oro y la marca `prologo_hecho`.
- Si el acólito del asalto huye antes de su paso, vuelve a su sitio; los sabuesos del alba reaparecen y la defensa tiene 8 cultistas para los 6 que pide: ninguna misión se queda sin enemigos.

## Misiones secundarias **[En curso]**
- **Color propio:** las misiones secundarias (las que no son de historia) llevan sus marcas en **azul celeste**: el «!» y el «?» de los PNJ, el brillo de sus puntos, la estrella del mapa (con su entrada en la leyenda) y el nombre en el rastreador y el diario. La historia sigue en dorado.
- **La mansión zombie** (`mansion_zombie`, 0.18.0, nivel 10): la da Lord Aldric Velmont, herido junto al desvío del bosque, que **muere al darla** (`dies_with`: para quien la tiene o la terminó queda tumbado en un charco de sangre, sin cartel ni diálogo). Pasos: llegar al cementerio; matar 20 zombies y examinar 3 tumbas (los puntos de misión pueden llevar un `text` que se lee al examinarlos); matar a los 2 Heraldos Zombie, que no reaparecen mientras alguien que ya los venció no haya entrado en la mansión (`hold`); entrar en la mansión (escena `mansion_reina`) y vencer a la Reina. Se completa al momento: un nivel y 300 de oro. Quedan anotados un título y un objeto del set de la Reina (planes 10 y 12); es uno de los requisitos de una clase oculta.
- **La aldea goblin** (`aldea_goblin`, plan 9.2, nivel 16): la da el sargento Edric Halden, de la guardia del camino, junto a un carro volcado en el este del bosque, y **se le entrega a él**. La aldea es un claro amurallado dentro del propio bosque (empalizada, chozas, plataformas de vigía, jaulas, tótems, botín robado y el trono de chatarra). Pasos: llegar a la puerta; matar 15 goblins, 2 trasgos de cada clase (guerrero, arquero, chamán) y 3 ogros; examinar 3 montones de botín; escena con el Rey Goblin y combate; escena de su muerte; volver con el sargento. El Rey solo aparece mientras alguien está en su paso o ya terminó la misión (`requires` con `quest` y `steps` en un punto de aparición). Recompensa: un nivel y 500 de oro; quedan anotados el título «Azote de los goblins» y un objeto del set del Rey.
- **Hilo de araña** (`hilo_de_arana`, plan 9.3, nivel 6): la da Ilsa la tejedora, en su taller de la capital (una de las casas, con telar, rueca y rollos de tela), y se le entrega a ella. Un solo paso: matar 12 arañas y 2 arañas gigantes, sin jefe; valen las del nido nuevo junto al camino, cerca de la capital (telarañas entre troncos, sábanas de tela en el suelo, huevos, capullos con víctimas y un nido en embudo), o las del bosque. Recompensa: un nivel y 150 de oro.


## Arco «El Reino Bajo la Espora» **[En curso]** ([[D-023 Arco de la Espora en zonas propias]])
- Historia secundaria de 10 misiones lineales (ninguna opcional), independiente del Culto del Sol Negro, entera dentro del acto 1. Sus misiones llevan `"arc": "espora"` y su propio color **morado** en marcas, mapa (con leyenda), rastreador y diario.
- **M1 «La aldea que no duerme»** (`espora_1`, nivel 5): Teodor, en el borde sur del Bosque, pide buscar a su hermana Lise. En la aldea de Valdecampana: llegar a la aldea, examinar casa, rastros y pozo, matar 10 setillas y 3 esporeros, acercarse al campanario (escena) y vencer al **Campanero Hueco** (escena de su muerte). Se entrega a Lise. Un nivel y 150 de oro.
- **M2 «Bajo las raíces»** (`espora_2`, nivel 8): Lise → los Túneles: entrar, liberar 3 cautivos de sus capullos, matar 6 guerreros y 3 chamanes micónidos, llegar al campamento. Se entrega a **Ser Kaela Vorn**, comandante de la Resistencia. Un nivel y 250 de oro.
- **M3 «El bosque que susurra»** (`espora_3`, nivel 14): Ser Kaela → el Bosque de los Susurros (se sale por el fondo de los túneles): entrar, matar 8 setillas, 4 esporeros y 4 guerreros micónidos, examinar estatua, foco y campamento en las ruinas del este, llegar al puesto de la Resistencia, llegar a la colonia del oeste (escena) y vencer a la **Madre Zarza** (escena de su muerte). Se entrega a la **teniente Edda Rook**, en el puesto. Un nivel y 400 de oro.
- **M4 «El bastión caído»** (`espora_4`, nivel 20): Edda → el Bastión de Vhalor: entrar en el patio, liberar 3 prisioneros de los calabozos y matar 6 guerreros y 3 chamanes, recuperar armas, víveres y medicinas, encender los 4 braseros de las defensas, acercarse a la torre (escena) y vencer al **Capitán Agárico** (escena de su muerte). Se entrega al **sargento Brom Hale**, en la puerta. Un nivel y 600 de oro. Desde entonces el Bastión es un puesto de la Resistencia: sus hordas y monstruos llevan `until` con la misión y dejan de aparecer para quien la terminó (si todos los presentes la terminaron).
- **M5 «El corazón de la colonia»** (`espora_5`, nivel 28): **Maese Orven**, en el Bastión → la Colonia (por la brecha de la muralla este): entrar, abrir paso (8 guerreros, 2 chamanes, 4 esporeros), examinar 3 conductos y extraer un fragmento del **Corazón de Micelio**. Sin jefe. 800 de oro.
- **M6 «El Mariscal Esporón»** (`espora_6`, nivel 32): llegar al puesto de mando del linde norte de la Colonia, acabar con su guardia (escena), vencer al **Mariscal Esporón** (Aldren, antiguo campeón de Vhalor) y escena en la que el micelio se lo lleva bajo tierra (vuelve en la M9). 1000 de oro.
- **M7 «Los Hijos del Micelio»** (`espora_7`, nivel 38): el Territorio de los Hijos, al este de la Colonia: hablar con **Ysolde**, examinar huertos, estanque y casas, defender el asentamiento de una colonia salvaje y recibir la semilla-llave de Mycathra. Sin jefe. 1200 de oro.
- **M8 «La ciudad de los mil hongos»** (`espora_8`, nivel 44, Ysolde → Kaela): cruzar con la semilla-llave la grieta del sur del Territorio de los Hijos y bajar a **Mycathra**, la capital subterránea (torres-hongo huecas que se pueden recorrer, habitantes fúngicos no hostiles); examinar el mercado, el criadero y el archivo de esporas; acabar con la guardia de la puerta del palacio y vencer al **Guardián de las Mil Raíces**, que la abre. 1400 de oro.
- **M9 «La última marcha»** (`espora_9`, nivel 48, Kaela → Kaela): la ofensiva final de la Resistencia; entrar en el **Palacio de la Reina**, limpiar la avenida de la guardia de la corte y, en el salón, vencer al **Mariscal Esporón en su forma definitiva**, que esta vez muere. 1600 de oro.
- **M10 «La Reina de la Espora Eterna»** (`espora_10`, nivel 52, Kaela → Kaela): en la sala del trono, la **Reina Micelia** expone su propósito y combate; después hay que desactivar el **núcleo** bajo el trono. La red deja de expandirse, pero el micelio sigue: las zonas del arco quedan abiertas con sus enemigos. 2400 de oro.
- Todas las da y recoge Orven; un nivel cada una.
- Pendiente: M8–10 (Mycathra, 44–60, plan 9.7).

## Diálogos (0.12.0) **[Implementado]**
- `data/dialogues/<id>.json`: nodos de líneas y opciones solo donde importan. Una opción puede pedir o impedir marcas, desaparecer tras usarse, poner marcas o lanzar una acción (aceptar, entregar, comerciar, entrenar o una escena). Al volver a un nodo ya visto se salta a sus opciones.
- **Qué dice cada PNJ** a cada jugador: primero la entrega, luego un objetivo con él, luego una misión que ofrecer, el progreso, sus propias entradas `talk` y, si no hay nada, lo de siempre (tienda, menú de Brann o un saludo).
- Los textos usan `{nombre}` y `{apodo}` (*Thal An Dor* desde la marca `apodo`).
- Brann ya no enseña clases ni reinicia (0.13.0): la acción de entrenar se ha quitado.

## Escenas (0.12.0) **[Implementado]**
- `data/cutscenes/<id>.json`: actores (PNJ, monstruos, el propio jugador o un aspecto suelto) y pistas en paralelo con pasos de cámara, mover, pose, línea, espera, fundido, ambiente, mostrar, ocultar, temblor y efectos. `stage` es la zona del jugador, `player` (las casillas cuentan desde donde está el jugador, 0.13.0) o una zona y variante aparte, para las escenas [ANIMACIÓN]. Poses `kneel`, `point` y `lie`; efectos `fire`, `smoke` y `flash`; una línea de `""` es narración y un monstruo habla con su nombre. Los PNJ colocados que salen como actores se esconden mientras dura.
- Mientras la ve, el jugador está **a salvo** (estado `in_scene`, 120 s como mucho): no se mueve, los monstruos no lo eligen ni le dañan. Una escena espera a que acabe el combate.

## Momentos a solas (0.12.0) **[Implementado]**
- Un paso con `moment` manda al jugador a **su propia copia** de una variante de zona (`aldea~asalto#p<id>`); nadie más entra y se cierra cuando se queda vacía. Si sale dentro, vuelve a ella; si muere, reaparece dentro. Con `moment: null` vuelve a la zona compartida.

---
← [[00 Índice del GDD|Índice del GDD]]
