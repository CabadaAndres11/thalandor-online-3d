---
tags: [plan, spec]
plan: 9.2
fecha: 2026-11-30
estado: aprobada
---
# Plan 9.2 — La aldea goblin: diseño

## Objetivo
Segunda misión secundaria: unos goblins saquean los carros del camino a la capital desde una aldea fortificada en el este del bosque. Un sargento de la guardia encarga limpiarla y matar al Rey Goblin. La aldea llena una parte del bosque que hoy está vacía.

## Fuera de alcance
- El título y el objeto del set del Rey (se dan con los planes 10 y 12, como en la mansión).
- La clase oculta.
- Zonas nuevas: todo ocurre dentro de `bosque`.

## Diseño

### Historia
- **Motivo:** desde hace semanas, los carros que van del bosque a la capital por el camino aparecen volcados y vacíos. Los goblins se llevan la mercancía a una aldea amurallada escondida en el bosque.
- **Quien la da:** el **sargento Edric Halden** (nombre propuesto), de la guardia del camino. Está en el bosque, junto a la salida al camino, cerca de un carro volcado. Ha perdido hombres en las emboscadas.
- **Entrega:** al sargento, que sigue vivo. A diferencia de la mansión, la misión no se cierra sola.

### Misión «La aldea goblin»
- **Niveles:** 16–20; se puede coger desde el nivel 16.
- **Pasos:**
  1. Llegar a la aldea goblin (punto en la puerta de la empalizada).
  2. Limpiarla: matar 15 goblins, 2 trasgos de cada clase (6 en total) y 3 ogros.
  3. Examinar el botín robado: 3 montones con cajas selladas por los mercaderes, cada uno con un texto corto.
  4. Diálogo con el Rey Goblin en su trono (escena), y después el combate.
  5. Escena de la muerte del Rey.
  6. Volver con el sargento y entregarla.
- **Recompensas:** un nivel completo, 500 de oro, el título «Azote de los goblins» (pendiente del plan 10) y un objeto del set del Rey Goblin (pendiente del plan 12).

### Aldea (en `bosque`, al este, junto a la salida al camino)
- Un claro de unas 40×32 casillas rodeado por una empalizada de troncos afilados, con una puerta.
- **Dentro:**
  - chozas de pieles y huesos, algunas sobre pilotes;
  - plataformas de vigía donde se ponen los arqueros;
  - hogueras, jaulas, tótems con calaveras;
  - montones de mercancía robada (cajas, barriles, ruedas de carro, un carro roto);
  - en el centro, el trono del Rey hecho de chatarra.
- **Fuera:** un sendero desde el camino del bosque hasta la puerta, y el carro volcado junto al sargento.

### Enemigos (cuerpos propios, como el zombie y el heraldo)
| Enemigo | Aspecto (referencias en `Referencias/goblins`) | Papel |
|---|---|---|
| Goblin | Bajito y encorvado, cabeza cuadrada y grande, orejas largas, verde lima, brazos y manos enormes, mochila de botín; pico, cuchillo o garrote | Cuerpo a cuerpo rápido, en grupos grandes |
| Trasgo guerrero | Alto y erguido, verde, casco con cuernos, hombreras de piel | Cuerpo a cuerpo |
| Trasgo arquero | Casco de acero, cota de escamas, arco | A distancia, desde las plataformas |
| Trasgo chamán | Torso desnudo con collar de calavera, bastón | Lanza una maldición venenosa que debilita (los monstruos aún no pueden curar: queda pendiente) |
| Ogro | Doble de alto que un humano, amarillo mostaza, ojos naranjas, correas cruzadas, hombrera de piedra con plumas, espinilleras de piedra, garrote | Élite: golpe en área y carga |
| Rey Goblin (jefe) | Cabeza y piel del goblin, más alto que el ogro y muy obeso; corona de chatarra, capa de piel de oso, collares de oro y cubiertos, maza hecha con un ancla | Golpes en área, un pisotón que aturde, una carga con la barriga; desde la fase 2 llama goblins (como mucho 6 vivos) |

### Reaparición
- **Durante la misión:** los enemigos de la aldea reaparecen con normalidad. El Rey no aparece hasta que alguien está en el paso 4, igual que los heraldos con `hold`.
- **Después de la misión:** reaparición normal; el Rey reaparece a los 5 minutos (`boss_respawn_s`).

### Interfaz
- El sargento lleva «!» y «?» en azul celeste, también en el mapa y el minimapa.

## Pruebas
- **Datos:** los enemigos, las habilidades y los textos existen; la aldea es alcanzable y está dentro del bosque.
- **Misión completa** en `tests/slow`: aceptar, limpiar la aldea, examinar el botín, las dos escenas del Rey, entregar y recibir las recompensas.
- **El Rey:** sus fases y las invocaciones con un máximo de 6 goblins vivos.
- **Arte:** capturas de cada enemigo y de la aldea, revisadas contigo.

## Decisiones tomadas
- **Motivo:** saqueos en el camino.
- **Lugar:** dentro del bosque, al este, junto a la salida al camino.
- **Jefe:** el Rey Goblin, enorme y obeso, con ogros como guardaespaldas.
- **Quien la da:** un sargento de la guardia del camino; se le entrega a él.
- **Niveles:** 16–20.
- **Recompensas:** el mismo patrón que la mansión.

---
← [[Planes]]
