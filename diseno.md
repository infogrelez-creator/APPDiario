# Diseño: Trabajo

Paleta elegida por Pedro (23-dic-2026): **Niebla de Belledonne**.

## Idea

En Grenoble la niebla tapa Belledonne por la mañana y se va levantando. Aquí pasa lo mismo con el día: la portada amanece con niebla y **se despeja a medida que Pedro tacha tareas**. Todo lo demás es tranquilo, de color bruma, para que solo hablen los dibujos y lo que hay que hacer ahora.

## Color

| Variable | Hex | Dónde |
|---|---|---|
| `--bg` | `#DCE6EA` | Base. Fondo de todas las pantallas |
| `--card` | `#F5F9FA` | Superficies de trabajo: listas, campos, fichas |
| `--line` | `#C3D1D7` | Líneas entre filas, carriles de barras |
| `--ctl` | `#6B828D` | Borde de casillas sin marcar y de campos |
| `--muted` | `#4A5F69` | Texto secundario |
| `--ink` | `#14222B` | Texto |
| `--slate` | `#27444F` | "Hecho" y "elegido": casillas marcadas, pestaña, día y ficha activos, barras de progreso, panel de cabecera de Gym, Francés y Personal (texto blanco) |
| `--accent` | `#B8460F` | **Llamativo.** Botón principal de cada pantalla (texto blanco), lo próximo del día, "Ahora", "atrasada" |
| `--accent-press` | `#9A390B` | Hover y pulsado del botón principal |
| `--error` | `#A3152F` | Error y respuesta incorrecta |
| `--ok` | `#24664A` | Respuesta correcta |

El llamativo **no** se usa en: títulos, enlaces secundarios, iconos, bordes, casillas, pestañas, barras, paneles ni fondos de sección. Sobre `--bg` solo da 4,2 de contraste: ahí, solo en botones o en texto de 20 px o más en negrita; sobre `--card` da 5,05 y vale para texto. Un botón secundario es `--card` con borde `--ctl` y texto `--ink`.

Las secciones ya no tienen color propio fuerte. Se reconocen por su dibujo y por su cielo, cinco tintes de la misma luminosidad:

| Sección | cielo `--wash` | suelo `--ground` |
|---|---|---|
| Grelez | `#C5DDD2` | `#A3C4B5` |
| Calendario | `#C2D7E6` | `#9DBBD0` |
| Personal | `#EADFC2` | `#D3C199` |
| Gym | `#EDD3C6` | `#D6AF9C` |
| Francés | `#DAD2E8` | `#BCB0D2` |

Las ilustraciones (`Scene.tsx`, `Thumb.tsx`) se conservan tal cual. Solo cambian los cielos y suelos que pone el CSS y el paisaje de la portada.

## Tipografía

**Barlow** (rotulación de carreteras y señales) con **Barlow Semi Condensed** para títulos y horas. Se parece a los postes y a los paneles del teleférico, y aguanta horas y pesos en poco ancho. Sustituye a Gabarito y a la letra del sistema. Pesos: Barlow 400, 500, 600; Semi Condensed 600, 700. Cifras tabulares en horas, contadores, series y temporizador.

| Uso | Móvil | Desde 900 px |
|---|---|---|
| Saludo de la portada | 38/40, SC 700 (por debajo de 380 px, 34/36; por debajo de 340 px, 30/32) | 56/56 |
| Título de sección | 34/36, SC 700 | 40/42 |
| Título de panel (Torso B) | 26/30, SC 700 | igual |
| Nombre en los botones de la portada | 21/24, SC 700 (fila de tres: 18/22) | 24/28 |
| Título de grupo (Agenda, Tareas de hoy) | 19/24, SC 600, sin mayúsculas | igual |
| Texto y filas | 17/24, 400; título de fila 500 | igual |
| Secundario | 14/20, 400 | igual |
| Reloj del temporizador | 80/80, SC 700 | igual |

Los campos, 16 px como mínimo (si no, iOS hace zoom).

## Forma

- Radio 18 en botones de portada, listas y paneles; 10 en botones, campos, pestañas y fichas; círculo solo en casillas y en "volver". Dibujos pequeños: 10.
- Sin sombras. La superficie se separa de la base por color, sin borde. Solo llevan borde los campos, las casillas y los botones secundarios.
- Espacios: 4, 8, 12, 18, 28, 44. Entre grupos, 28; del título del grupo a su lista, 8.
- Sin barrita de color a la izquierda de los eventos ni puntos de color delante de los grupos: ya está el dibujo con su cielo.
- Sin emojis ni símbolos de texto como iconos (✦ ⏱ ⇄ ♫ → ▸ ▾ × ‹ ›). Un solo juego de iconos SVG de trazo 2, extremos redondos, 20 px: volver, siguiente, desplegar, borrar, marcar, añadir.

## Composición

Columna de 600 px como máximo en las pantallas interiores, márgenes de 18.

**Portada, móvil** (corregida el 23-dic tras la crítica): manda lo que hay que hacer. Las secciones van después y caben casi enteras en la primera pantalla de 844 px.
```
┌──────────────────────────┐
│ Jueves, 24 de diciembre  │
│ Buenos días, Pedro       │  paisaje de 248 px
│ 1 de 8 tareas hechas     │
│ ≈≈≈≈≈≈≈ niebla ≈≈≈≈≈≈≈≈  │  baja en el momento de tachar
├──────────────────────────┤
│ 11:30 [d] Reunión  Lo próximo
│  ○    [d] Llamar a Marta │  se tacha aquí mismo
│  ○    [d] Enviar factura │  1 cita + 3 tareas
│  ○    [d] Presentación   │
│ Ver las 10 de hoy        │  despliega el resto
├────────────┬─────────────┤
│ Grelez     │ Calendario  │  dibujo + nombre + cuenta
├───────┬────┴───┬─────────┤
│Persona│  Gym   │ Francés │
└───────┴────────┴─────────┘
```
**Portada, desde 900 px:** paisaje a todo el ancho (320 px), contenido de 1080 px en dos columnas iguales: a la izquierda la lista de hoy entera; a la derecha las cinco secciones.

**Fila de tarea:** una sola pieza (`TaskRow`) en toda la app. Primera columna de 44 px (casilla u hora), dibujo, título, flecha. Todos los dibujos caen en la misma vertical. Sin aspa de borrar: al tocar el título se despliegan "Pasar a mañana" (Grelez, Calendario y Personal; sin hacer y con fecha de hoy o anterior; al aplazar se borra la prioridad), "Abrir Gym" o "Abrir Francés" y "Borrar". Borrar nunca está a un toque: las aspas de ideas, objetivos, entrenos y citas piden un segundo toque (que no cuenta en los primeros 400 ms). En la portada, por debajo de 900 px, los títulos se cortan a dos líneas hasta desplegar la fila, y las atrasadas van primero entre las tareas.

**Cuentas:** cada número cuenta una sola cosa. Calendario cuenta citas; las demás secciones, tareas sin hacer.

**Gráficas de progreso:** sin carril de fondo (un carril lleno parece un 100 %). Las columnas nacen de una línea de base. Si todos los valores son 0, no se pintan ni el título ni la tarjeta.

**Interiores:** cabecera con su cielo y dibujo, título en tinta; pestañas; una sola acción en `--accent`. En Gym hoy es "Registrar entreno de hoy"; en Francés "Empezar con…" / "Seguir con…", "Hecho" o "Corregir con Claude"; en Grelez, Calendario y Personal el botón de añadir. "Priorizar con Claude" y el temporizador son secundarios. Con el temporizador en marcha, su acción pasa a ser la principal.

**Gym, Menú:** tres fichas bajo las pestañas (Comidas, Compra, Calorías), para que cada una quepa sin mucho scroll. Comidas enseña un solo día: se cambia en la tira de siete, y cada fila se despliega para editarla. Compra: la fila de tarea, sin hora. Calorías: panel con el total y el objetivo, y debajo lo anotado por comida; las cifras de la foto se pueden corregir antes de añadirlas. Cada alimento lleva su dibujo (`foodArt` en `src/lib/food.ts`, dibujos en `src/components/art/food.tsx`).

**Fallos (Grelez):** arriba, una tarjeta con dos preguntas, "¿Qué ha fallado?" y "¿Por qué?" (la segunda se puede dejar para después: la fila avisa con "Falta el porqué"). Debajo, "Por arreglar" y "Arreglados". El porqué se lee en la fila sin tocar nada, porque para eso se apunta; al tocarla salen "Editar" y "Borrar". Dibujo por defecto: `fault`.

**Agenda (Calendario):** se pasa con el dedo como una agenda de papel, para que casi nada dependa de bajar por la pantalla. Tira de 21 días y "Otro día"; campo de apuntar (al escribir, elige entre el día y "Sin fecha"); una página por día con citas, tareas y su nota (cinco filas y "Ver las N de este día"); "Sin fecha", de tres en tres; "Notas", en tarjetas de 216 × 180. Las atrasadas solo salen en la página de hoy. Una tarea pasa de tener día a no tenerlo con "Quitar fecha", y al revés con "Pasar a hoy" y "Poner día".

**Skills (Grelez):** arriba, una tarjeta para contar la idea, dictando o escribiendo; "Crear skill" la guarda y abre su ficha. En la ficha manda un solo paso, "Redactarla con Claude" y, cuando ya hay instrucciones, "Usarla en Claude". Se guarda sola, sin botón. Mientras escucha, "Parar" va en `--slate`. Dibujo: `skill`.

**Empresa de cada cuenta:** la misma sección se llama Grelez o Nuiblanche según la cuenta, con su propio dibujo (`Scene`) y sus apartados (`TABS` en `src/app/grelez/page.tsx`). Con más de cinco pestañas, se pasan con el dedo y la última asoma cortada.

**Prendas (Nuiblanche):** agrupadas por fase (idea, patrón, muestra, en producción, a la venta). Al tocar una se abre su ficha: fase, unidades por talla, precio, coste y lo que se gana.

**Pedidos (Nuiblanche):** arriba, para quién es, qué lleva, importe y fecha. Debajo, por entregar (primero lo que corre más prisa) y entregados.

**Lo compartido:** la lista de la compra dice con quién se comparte y quién apuntó cada cosa. En Gym, la última pestaña lleva el nombre de la otra persona y solo se puede mirar.

**Carruseles:** pieza única (`Carousel`). Asoma el siguiente elemento, y el título lleva flechas en tinta, que solo aparecen si hay más de lo que se ve. Las páginas de día ocupan todo el ancho y el alto se ajusta a la que se ve.

**Papel rayado:** donde se escriben notas, `--card` con rayas `--line` cada 28 px, sin borde: las rayas hacen de campo. Se guarda solo, sin botón.

**Finanzas (Personal):** se apunta contestando a tres preguntas en la misma tarjeta (gasto o ingreso, cantidad y día, categoría); tocar la categoría guarda y ofrece "Deshacer". Debajo, el mes: lo que queda, en qué se va y los movimientos por día. Los ingresos van en `--ok` y con "+"; los gastos en tinta y con "−", porque gastar no es un error. "Siguiente" es la única acción en `--accent`.

## El gesto: la niebla

Sobre el paisaje de la portada, tres bancos de niebla planos (ondas, sin degradado, color `--bg` con opacidades 1, 0.75 y 0.55 (la de delante es opaca para que no se transparenten las casas)), detrás de los textos y delante de montañas y casas.

- `niebla = tareas de hoy sin hacer / tareas de hoy` (solo tareas de primer nivel). Con 1 tapa casi todas las montañas y deja ver las cumbres; con 0 no hay niebla. Entre medias, baja en proporción.
- Al tachar en la portada baja al momento; al volver de otra sección, se desplaza desde su altura anterior (guardada en `sessionStorage`) en 900 ms. Con `prefers-reduced-motion`, salta directa.
- Sin tareas hoy: paisaje despejado y sin contador. Todas hechas: "Tareas hechas. Día despejado."
- El teleférico y el sol quedan siempre por encima de la niebla: es lo que pasa de verdad al subir.
- La información está también en el texto; el dibujo es `aria-hidden`.

Cielo del paisaje: día `#BFD5DF` plano; tarde `#E3C9B8`; noche `#14222B` con texto claro. Montañas en azules grises de la misma familia que la base. La niebla de noche es `#3A5561`.

## Textos

- Contador: "3 de 10 tareas hechas" (singular: "0 de 1 tarea hecha"). Terminado: "Tareas hechas. Día despejado."
- Etiqueta de la primera cita: "Lo próximo". Si ya ha empezado: "Ahora".
- Botones de portada: "3 pendientes", "1 pendiente", "Al día". Calendario: "3 citas", "1 cita", "Sin citas"; "Sin más citas" si las hubo hoy y ya han pasado.
- "Priorizar con Claude", "Rehacer el plan con Claude", "Preparar esta semana con Claude", "Corregir con Claude", "Temporizador EMOM / AMRAP", "Sin pesas hoy: cambiar por CrossFit con peso corporal", "Pasar a tarea".
- Nada de lo demás cambia.

## Remates

- Icono de la app: una agenda de anillas sobre `--slate`, con pestañas de los cielos de las secciones y una tarea marcada en `--accent`. A 192, 512, apple-icon y favicon (a 16 y 32, versión simple: anillas y una marca).
- Nombre de la app: **Trabajo** (Pedro, 2-ene-2027).
- `theme_color` y `background_color`: `#DCE6EA`. Color de selección: `--slate` con texto blanco.
- Borrar de `public/` los SVG de plantilla sin uso.

## Qué falta

Nada de Pedro para esta parte. Las noticias de Francés son de ejemplo hasta conectar Claude, y la app ya lo dice.
