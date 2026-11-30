---
tags: [plan, spec]
plan: 9
fecha: 2026-11-30
estado: borrador
---
# Plan 9 — La mansión zombie: diseño

## Objetivo
Primera misión secundaria del juego, con su propia zona y sus enemigos, **aparte de la historia principal**. Su objetivo es ayudar a subir del nivel 10 al 15 al principio del bosque y servir más adelante como uno de los requisitos de una clase oculta (plan 10). Tras completarla, la zona queda para farmear: zombies, Heraldos Zombie y la Reina reaparecen.

El plan 9 de la [[14 Hoja de ruta]] queda partido: **9 = La mansión zombie (0.18.0)**, y las siguientes misiones secundarias, cada una con su zona y sus enemigos, serán 9.1, 9.2… Se diseñan de una en una tras probar la anterior.

Va en el mismo plan un **ajuste de la historia**: el «Heraldo» del asalto pasa a ser un acólito sin nombre, y su papel posterior lo ocupa **Vaelthar**, el primer Sacerdote Demonio.

## Fuera de alcance
- El sistema de **títulos** (plan 10) y el **objeto del set de la Reina** (plan 12). La misión deja anotadas esas recompensas para cuando existan.
- La **clase oculta** y el resto de sus requisitos (plan 10). Completar la misión no la da por sí sola.
- Otras misiones secundarias y zonas (9.1 en adelante).
- Las zonas del arco 1 (planes 14–15).

## Diseño

### Zonas
- **Desvío en el bosque:** cerca de la entrada del bosque desde la aldea, un camino secundario lleva al cementerio. Ahí está el **noble herido**. El bosque mantiene su rango de 5–20.
- **Cementerio** (zona nueva, `cementerio`, niveles 10–15, exterior con ambiente nuevo de noche fría y niebla verdosa): lápidas, tumbas abiertas, mausoleos, verjas de hierro, árboles muertos y tierra removida. Tiene **hordas de zombies dispersas** y, al fondo, la fachada de la mansión con su puerta, que guardan **2 Heraldos Zombie**. Sale al bosque por un borde y a la mansión por la puerta.
- **Mansión** (zona nueva, `mansion`, interior como el palacio, ambiente oscuro propio): recibidor con escalera, pasillos y salas abandonadas (muebles rotos, cuadros, telarañas, sangre) y el **gran salón** del fondo, donde está la Reina. Algunos zombies sueltos por las salas.
- Las piezas nuevas (lápidas, verjas, mausoleo, fachada, muros y suelos de la mansión, muebles rotos) salen de los generadores de `tools/art`, como el resto.

### Enemigos (referencias en `docs/Referencias/no_muertos/`)
El rasgo común es el **brillo verde**: ojos, marcas en el pecho y partículas.
- **Zombie** (`zombie`, común): encorvado, piel gris verdosa, harapos marrones, grillete y cadena en una muñeca, ojos y cruz del pecho verdes. Es lento y va en grupos; golpea cuerpo a cuerpo y tiene mucha vida para su nivel.
- **Heraldo Zombie** (`undead_herald`, élite): caballero no muerto con armadura oscura de filos dorados, hombrera grande, costillas y columna al aire, faldón roto y espadón; ojos y núcleo del pecho verdes. Da un espadazo en arco y una carga corta avisada.
- **Reina de los No Muertos** (`undead_queen`, jefa): espectro que flota, verde pálido translúcido, con melena larga que ondea, vestido hecho jirones y un libro de hechizos que flota a su lado, más partículas verdes. Va a distancia: lanza proyectiles verdes desde el libro. Tiene tres fases, como los jefes del culto:
  - 66 %: invoca zombies de forma periódica, con un tope de vivos;
  - 33 %: además, zonas verdes en el suelo, avisadas, que dañan.
  - Su muerte se anuncia en el chat.
- **Reaparición** (la decide Claude y se ajusta en la prueba): zombies cada 60 s, Heraldos cada 3 min y Reina cada 5 min.
- Las estadísticas exactas se ajustan en el plan a los niveles 10–15 con las fórmulas de `balance.json`.

### Misión «La mansión zombie» (`mansion_zombie`, secundaria)
1. **El encargo:** al hablar con el noble herido del desvío del bosque, cuenta que han tomado su mansión y que un ejército de zombies se prepara para asaltar la capital, y que no hay tiempo de avisar al ejército. Su diálogo termina con quejidos de dolor, sin escena. Después queda **tumbado en un charco de sangre** y ya no se puede hablar con él. Es por jugador: cada uno ve al noble vivo hasta que recibe la misión.
2. **El cementerio:** matar zombies (20, cifra a ajustar) y examinar tumbas abiertas (3), cada una con un texto corto que deja ver que alguien está levantando a los muertos.
3. **La puerta:** matar a los 2 Heraldos Zombie. Mientras alguien del mundo tenga la misión en el paso 3 o 4, los Heraldos muertos no reaparecen. Así no cortan el paso a quien ya los venció. Cuando nadie la tiene, reaparecen con su tiempo normal.
4. **La Reina:** al entrar en la mansión con la misión en este paso, empieza una escena en la que la Reina invoca zombies en el gran salón. Al terminar, se lucha contra ella.
5. **Fin:** la misión se completa **al instante** al vencer a la Reina, sin entregarla a nadie.

**Recompensas:**
- un **nivel entero** (la experiencia que falte para el siguiente);
- **oro**;
- **un título** (anotado; se da cuando exista el sistema, plan 10);
- **un objeto del set de la Reina** (anotado; se da cuando exista, plan 12).

La misión queda registrada como completada, igual que las demás. Así la clase oculta podrá pedirla como requisito.

### Historia: el acólito del asalto y Vaelthar
- El monstruo `heraldo` pasa a llamarse `acolito_asalto` en escenas, misiones, zonas, código y tests. Su texto ya es «Acólito».
- En el Guion, el GDD y D-019, «el Heraldo» del asalto pasa a ser un acólito sin nombre, el enemigo principal del asalto.
- La escena de Mira al cerrar el arco 1 y el ritual del volcán del arco 2 pasan a **Vaelthar**.

### Documentación
- La hoja de ruta, con el plan 9 partido como arriba y la línea del plan 12 corregida: **los objetos pueden formar sets**, pero no hace falta llevarlos juntos ni se consiguen a la misma altura de la historia.
- Los apartados [[06 Mundo]], [[05 Combate]] y [[07 Misiones]].
- En [[15 Decisiones abiertas]]: la clase oculta que pide «La mansión zombie», con más requisitos por definir.
- Una decisión nueva: el acólito sin nombre y Vaelthar.

## Pruebas
- **Datos:** las zonas nuevas cargan, sus salidas llevan a donde deben, los 3 monstruos son válidos y la misión es válida.
- **Integración:** la misión se recorre entera. El noble queda muerto e inhablable tras darla; la escena salta al entrar en la mansión en el paso 4; al matar a la Reina la misión se completa sin entregarla, da un nivel y da oro.
- **Reglas:** las fases de la Reina (invocación con tope y zonas de daño) y la reaparición de cada tipo.
- **Renombrado:** `prologo_2` y sus escenas siguen funcionando con `acolito_asalto`.
- **Prueba de juego:** la hace el usuario (escala de la zona, dificultad de las hordas y de la jefa, y ambiente).

## Decisiones tomadas
- Dos zonas, cementerio exterior y mansión interior, conectadas por la puerta. Se descartaron la mansión como casa accesible (ese sistema es para casas pequeñas y la luz sería la del exterior) y la mansión instanciada (la Reina debe reaparecer en el mundo para farmearla).
- Niveles 10–15, con la misión al principio del bosque.
- «Zombie», con esa grafía, en todo.
- La muerte del noble va sin animación.
- Las misiones secundarias van de una en una, con su prueba de juego entre medias.
- Los sets están permitidos, sin obligación de llevarlos juntos.
- El papel del Heraldo pasa a Vaelthar.

---
← [[Planes]]
