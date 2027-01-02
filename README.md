# Trabajo

App móvil (PWA) para organizar el día: la empresa de cada uno (**Grelez** o **Nuiblanche**), **Calendario**, **Personal**, **Gym** y **Francés**.

## Estado
- ✅ Pantalla principal con los 4 botones.
- ✅ Grelez: tareas del día (añadir y tachar en un toque), ideas (y convertir idea → tarea), cartera de clientes con buscador y ficha editable (llamar, WhatsApp, email).
- ✅ Calendario: días deslizables, alta rápida ("18:30 Reunión…" crea evento; sin hora, tarea), subtareas dentro de cada evento y tareas del día de todas las secciones.
- ✅ Gym: plan semanal (4 días de fuerza con tu material, se añade solo al calendario y crea la tarea "Entreno"), registro de fuerza/carrera/rocódromo con sensaciones, y progreso (constancia, mejores series, km, ritmo, grados). Botón para que Claude rehaga el plan según la semana anterior y tu agenda.
- ✅ Francés: sesión diaria de 1 h en 5 bloques (noticias, teoría, gramática, vocabulario, producción escrita), racha, repaso de vocabulario con tarjetas y progreso. Con Claude: sesión nueva cada día con noticias reales y corrección DALF /25 de las redacciones.

## Pendiente al conectar
- Vercel Cron: domingo → plan de gym con Claude; 9:00 → sesión de francés del día.

## Dos modos
- **Local** (por defecto, sin configurar nada): los datos se guardan en el propio móvil. Ideal para probar la interfaz.
- **Nube**: al rellenar las variables de `.env.example`, la app usa Supabase y pide entrar con email y contraseña.
  Con sus claves se activan aparte Claude y Notion (solo Grelez). Google (Calendar y Gmail) necesita además volver a poner su inicio de sesión.

## Cuentas
- Para crear una cuenta hace falta un código de la tabla `invites`, que fija la casa y la empresa. Lo comprueban la función `supabase/functions/alta` y el trigger `accept_invite`.
- Entre las personas de una casa solo se comparten la lista de la compra y los entrenamientos (sin notas ni sensaciones). Lo demás es privado por RLS.
- La primera vez que se entra en un móvil con datos de antes, se ofrece pasarlos a la cuenta (`src/lib/import-local.ts`). Lo del móvil no se borra.

## Arrancar
```bash
npm install
npm run dev        # http://localhost:3000
```

## Activar la nube (más adelante)
1. Crear un proyecto en Supabase y ejecutar `supabase/schema.sql`.
2. Publicar la función `alta` sin verificación de JWT y crear una casa (`households`) con sus códigos (`invites`).
3. Crear una integración de Notion, compartir con ella la base de datos de tareas y poner su id.
4. Clave de la API de Claude.
5. Copiar `.env.example` a `.env.local` (o a las variables de Vercel) y rellenar.

## Estructura
- `src/app/` pantallas (`page.tsx` inicio, `grelez/`, `calendario/`, `gym/`, `frances/`) y rutas API (`api/`).
- `src/components/art/` ilustraciones SVG: portada (`Landscape`), una escena por sección (`Scene`) y miniaturas (`Thumb`).
- `src/lib/illustrate.ts` elige la miniatura de cada tarea, evento o ejercicio por las palabras del título (gana la primera regla que encaje).
- `src/lib/store*.ts` capa de datos (local o Supabase) compartida por todas las secciones.
- `supabase/schema.sql` tablas: `tasks` (común a las 4 secciones, con subtareas), `ideas`, `clients`.
