---
tags: [plan, indice]
actualizado: 2026-12-07
---

# Planes de desarrollo

Cada plan de la [[14 Hoja de ruta]] tiene su **spec** (diseño acordado) y su **plan de implementación**. Los escribe Claude al empezar cada plan; tú los revisas antes de que empiece a programar. El plan en curso va en esta carpeta; al publicarse, sus notas se borran (quedan en el historial de git).

| Plan | Estado |
|---|---|
| 1 · Fundaciones y red | Hecho (0.1.2). La prueba entre casas funcionó con WebRTC ([[D-020 WebRTC como red definitiva]]) |
| 2 · Personajes vóxel | Hecho (0.2.0) |
| 3 · Combate y clases | Hecho (0.4.0; la primera parte salió en la 0.3.0) |
| 3.1 · Ajustes tras la 0.4.0 | Hecho (0.4.1) |
| 3.2 · Vóxel propio, bestiario del prólogo y clase con Brann | Hecho (0.5.0) |
| 4 · Progresión | Hecho (0.6.0, publicada; la 0.6.1 añade los jefes del culto) |
| 5 · Objetos | Hecho (0.7.0) |
| 6.1 · Iluminación, ambientes y opciones | Hecho (0.8.0, publicada en la 0.9.7) |
| 6.2 · Humanoide y piezas (vóxel 2×) | Hecho (0.9.0, publicada en la 0.9.7) |
| 6.3 · Equipo (vóxel 2×) | Hecho (0.9.0, publicada en la 0.9.7) |
| 6.3.1 · Correcciones de la prueba 0.9.0 | Hecho (0.9.1, publicada en la 0.9.7) |
| 6.3.2 · Correcciones de la prueba 0.9.1 | Hecho (0.9.2, publicada en la 0.9.7) |
| 6.3.3 · Filos y cabezas de armas | Hecho (0.9.3, publicada en la 0.9.7) |
| 6.4.1 · Enemigos humanoides (vóxel 2×) | Hecho (0.9.4, publicada en la 0.9.7) |
| 6.4.2 · Bestias a alta resolución | Hecho (0.9.5, publicada en la 0.9.7) |
| 6.4.3 · Ropa que sigue al cuerpo | Hecho (0.9.6, publicada en la 0.9.7) |
| 6.4.4 · Correcciones de la prueba 0.9.6 | Hecho (0.9.7, publicada en la 0.9.7) |
| 7 · Identidad y creación de personaje | Hecho (0.10.0, publicada) |
| 8 · Mundo y misiones (prólogo) | Hecho (0.11.0–0.17.0) |
| 8.1 · Zonas y mundo | Hecho (0.11.0, publicada en la 0.11.3) |
| 8.1.1 · Correcciones de la prueba 0.11.0 | Hecho (0.11.1, publicada en la 0.11.3) |
| 8.1.2 · Pantallas de carga y nombres del mundo | Hecho (0.11.2, publicada en la 0.11.3) |
| 8.1.3 · Herrería y suelo | Hecho (0.11.3, publicada en la 0.11.3) |
| 8.2 · Misiones, diálogos y escenas | Hecho (0.12.0, sin publicar) |
| 8.3a · Prólogo en la aldea | Hecho (0.13.0, publicada) |
| 8.3b · Camino y capital | Hecho (0.14.0, sin publicar) |
| 8.3c · Correcciones de la prueba 0.14.0 | Hecho (0.14.1, sin publicar) |
| 8.3d · Relieve, aldea nueva y correcciones | Hecho (0.15.0, sin publicar) |
| 8.3e · Cuerpos de hombre y mujer | Publicado (0.17.0) |
| 8.3g · Árbol de talentos en anillos | Publicado (0.17.0) |
| 8.3h · Kit elemental del mago y Venenero | Publicado (0.17.1) |
| 9 · La mansión zombie (primera misión secundaria) | Hecho (0.18.0) |
| 9.2 · La aldea goblin (segunda misión secundaria) | Hecho (0.18.0) |
| 9.3 · Bestiario y «Hilo de araña» (slime, cocodrilo, arañas; taller de Ilsa y nido del camino) | Hecho (0.18.0) |
| 9.4 · El Reino Bajo la Espora: Valle y Túneles (misiones 1–2 del arco) | Hecho (0.18.0) |
| 9.5 · El Reino Bajo la Espora: Bosque de los Susurros y Bastión de Vhalor (misiones 3–4) | Hecho (0.18.0) |
| 9.6 · El Reino Bajo la Espora: la Colonia y los Hijos del Micelio (misiones 5–7) | Hecho (0.18.0) |
| 9.7 · El Reino Bajo la Espora: Mycathra (misiones 8–10) | Hecho (0.18.0) |
| HD-0 · La aldea 3D en el juego | En curso: implementado, pendiente de revisión final y prueba de juego ([[Plan HD-0 — La aldea 3D en el juego (spec)|spec]], [[Plan HD-0 — La aldea 3D en el juego (plan)|plan]]) |
| HD-0b · La herrería nueva | Spec aprobada y plan escrito (2026-12-07), pendiente de revisión ([[Plan HD-0b — La herrería nueva (spec)|spec]], [[Plan HD-0b — La herrería nueva (plan)|plan]]) |
| HD-A · Aldea HD-2D (en el prototipo) | Hecho y probado (2026-12-06), sin publicar: aldea con interiores, vegetación y relieve de Quaternius, muebles y puertas 3D, farolas repartidas. [[Plan HD-A — Aldea HD-2D (spec)|spec]] y [[Plan HD-A — Aldea HD-2D (plan)|plan]] |
| HD-B · Personajes 3D por código (en el prototipo) | Hecho y probado (2026-12-06), sin publicar, reorientado ([[D-028 Todo en 3D con modelos de IA y assets libres|D-028]]): modelos de Meshy y Sketchfab rigueados con `rig_character.py` y animaciones de Quaternius (protagonista, Brann, aldeanos genéricos, soldado, cultista, lobo y goblin). Borrados los personajes por código. [[Plan HD-B — Personajes 3D por código (spec)|spec]] y [[Plan HD-B — Personajes 3D por código (plan)|plan]] |
| HD-1 · Héroes e interfaz | Pendiente |
| HD-2 · Prólogo | Pendiente. Incluye: quitar de la aldea los enemigos que no son de ahí (lobo y goblin de muestra) y preparar sus dos versiones; el palacio pasa a 3D en el paso de la capital (HD-3) |
| HD-3 · Capital | Pendiente |
| HD-4 · Secundarias | Pendiente |
| HD-5 · Esporas I | Pendiente |
| HD-6 · Esporas II | Pendiente |
| 10 · Secretos: clases, habilidades ocultas y títulos | Pendiente |
| 11 · Oficios y materiales | Pendiente |
| 12 · Sistema de objetos nuevo | Pendiente |
| 13 · Mazmorra rehecha y cofres | Pendiente |
| 14 · Arco 1, primera mitad | Pendiente |
| 15 · Arco 1, final | Pendiente |
| 16 · Audio y marcos de grupo | Pendiente |
| 17 · Contenido y equilibrio de la demo | Pendiente |
---
← [[00 Inicio|Inicio]]
