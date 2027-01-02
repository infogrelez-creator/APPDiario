-- Esquema de la app Trabajo. Todas las tablas son por usuario (RLS); entre las personas de una
-- misma casa solo se comparten la lista de la compra y los entrenamientos (ver "CASA" al final).

-- Tareas compartidas por las 4 secciones (Grelez, Calendario, Gym, Francés).
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  area text not null default 'grelez' check (area in ('grelez','calendario','gym','frances','personal')),
  due_date date default current_date,
  done boolean not null default false,
  done_at timestamptz,
  priority int,                 -- orden sugerido por Claude (1 = primero)
  priority_reason text,
  parent_id uuid references public.tasks on delete cascade,  -- subtareas
  event_id text,                -- evento de Google Calendar vinculado
  notion_page_id text,          -- página de Notion vinculada
  created_at timestamptz not null default now()
);
create index if not exists tasks_user_date on public.tasks (user_id, due_date);

create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  company text,
  activity text,        -- a qué se dedica
  phone text,
  email text,
  met_where text,
  met_when date,
  notes text,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Token de Google (refresh) guardado solo en servidor para Calendar y Gmail.
create table if not exists public.google_tokens (
  user_id uuid primary key references auth.users on delete cascade,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);

alter table public.tasks enable row level security;
alter table public.ideas enable row level security;
alter table public.clients enable row level security;
alter table public.google_tokens enable row level security;  -- sin políticas: solo service role

create policy "own tasks" on public.tasks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own ideas" on public.ideas for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own clients" on public.clients for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Tiempo real: cambios en una sección se ven al instante en las demás.
alter publication supabase_realtime add table public.tasks;

-- GYM
create table if not exists public.gym_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  type text not null check (type in ('fuerza','carrera','rocodromo')),
  title text,
  exercises jsonb not null default '[]'::jsonb,  -- [{name, sets:[{reps,kg}]}]
  run jsonb,                                      -- {km, min}
  climbs jsonb not null default '[]'::jsonb,      -- [{grade, sent}]
  feeling int,
  notes text,
  created_at timestamptz not null default now()
);
create table if not exists public.gym_plans (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null,
  plan jsonb not null,
  primary key (user_id, week_start)
);
alter table public.gym_workouts enable row level security;
alter table public.gym_plans enable row level security;
create policy "own workouts" on public.gym_workouts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own plans" on public.gym_plans for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- GYM · MENÚ: platos previstos, lista de la compra y calorías
create table if not exists public.food_dishes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  meal text not null check (meal in ('desayuno','comida','merienda','cena')),
  title text not null,
  ingredients text[] not null default '{}',
  kcal int,
  unique (user_id, date, meal)
);
create table if not exists public.food_shopping (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.food_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  meal text not null check (meal in ('desayuno','comida','merienda','cena')),
  name text not null,
  grams numeric,                -- null = calorías puestas a mano
  kcal int not null,
  protein numeric,
  source text not null default 'manual' check (source in ('manual','foto','menu')),
  created_at timestamptz not null default now()
);
create index if not exists food_log_user_date on public.food_log (user_id, date);
create table if not exists public.food_goal (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  kcal int
);
alter table public.food_dishes enable row level security;
alter table public.food_shopping enable row level security;
alter table public.food_log enable row level security;
alter table public.food_goal enable row level security;
create policy "own dishes" on public.food_dishes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- La lista de la compra es común a la casa: ver "CASA" al final.
create policy "own food log" on public.food_log for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own food goal" on public.food_goal for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- FRANCÉS
create table if not exists public.fr_sessions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  content jsonb not null,             -- noticias, teoría, ejercicios, vocabulario, tarea escrita
  done text[] not null default '{}',  -- bloques completados
  answers jsonb not null default '{}'::jsonb,
  minutes int not null default 0,
  primary key (user_id, date)
);
create table if not exists public.fr_writings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  task text not null,
  text text not null,
  correction jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.fr_vocab (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  word text not null,
  translation text not null,
  example text,
  known boolean not null default false,
  added timestamptz not null default now(),
  unique (user_id, word)
);
alter table public.fr_sessions enable row level security;
alter table public.fr_writings enable row level security;
alter table public.fr_vocab enable row level security;
create policy "own fr sessions" on public.fr_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own fr writings" on public.fr_writings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own fr vocab" on public.fr_vocab for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- PERSONAL: objetivos semanales
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null,
  title text not null,
  target int not null default 1,
  progress int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.goals enable row level security;
create policy "own goals" on public.goals for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- CALENDARIO: notas de la agenda (con fecha, la nota de ese día; sin fecha, una nota suelta)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null,
  date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notes_user_date on public.notes (user_id, date);
alter table public.notes enable row level security;
create policy "own notes" on public.notes for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- PERSONAL: gastos e ingresos
create table if not exists public.movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null default current_date,
  kind text not null check (kind in ('gasto','ingreso')),
  cents int not null check (cents > 0),  -- importe en céntimos de euro
  category text not null,                -- clave de CATEGORIES en src/lib/finance.ts
  note text,
  created_at timestamptz not null default now()
);
create index if not exists movements_user_date on public.movements (user_id, date);
alter table public.movements enable row level security;
create policy "own movements" on public.movements for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- GRELEZ: skills para Claude, desde la idea hasta las instrucciones
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  use_when text not null default '',
  instructions text not null default '',
  idea text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.skills enable row level security;
create policy "own skills" on public.skills for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- GRELEZ: registro de fallos y su porqué
create table if not exists public.faults (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null,
  why text,
  fixed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.faults enable row level security;
create policy "own faults" on public.faults for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- CALENDARIO: citas de la agenda
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  date date not null,
  "start" text,   -- HH:MM; null = todo el día
  "end" text,
  area text check (area in ('grelez','calendario','gym','frances','personal')),
  created_at timestamptz not null default now()
);
create index if not exists events_user_date on public.events (user_id, date);
alter table public.events enable row level security;
create policy "own events" on public.events for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- NUIBLANCHE: prendas y pedidos (marca de ropa)
create table if not exists public.garments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  stage text not null default 'idea' check (stage in ('idea','patron','muestra','produccion','venta')),
  stock jsonb not null default '{}'::jsonb,  -- {"S": 3, "M": 0}
  price_cents int check (price_cents >= 0),
  cost_cents int check (cost_cents >= 0),
  notes text,
  created_at timestamptz not null default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  customer text not null,
  items text not null,
  cents int check (cents >= 0),
  due_date date,
  delivered boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.garments enable row level security;
alter table public.orders enable row level security;
create policy "own garments" on public.garments for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own orders" on public.orders for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- CASA: quién es cada uno, con qué empresa, y qué se comparte
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create table if not exists public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  household_id uuid not null references public.households on delete cascade,
  name text not null check (length(name) between 1 and 40),
  business text not null check (business in ('grelez','nuiblanche')),
  sections text[] not null default '{grelez,calendario,personal,gym,frances}',
  gym_about text not null default ''   -- nivel, material y objetivo, para el entrenador
);
-- Sin invitación no se puede crear una cuenta. Cada código vale para una persona.
create table if not exists public.invites (
  code text primary key,
  household_id uuid not null references public.households on delete cascade,
  business text not null check (business in ('grelez','nuiblanche')),
  used_by uuid references auth.users on delete set null,
  used_at timestamptz
);
alter table public.households enable row level security;  -- sin políticas: nadie las lee desde la app
alter table public.invites enable row level security;
alter table public.profiles enable row level security;
create policy "see own profile" on public.profiles for select using (user_id = auth.uid());
create policy "edit own profile" on public.profiles for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Al crear una cuenta se gasta la invitación; si no vale, la cuenta no llega a crearse.
create or replace function public.accept_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare inv public.invites;
begin
  update public.invites set used_by = new.id, used_at = now()
    where code = new.raw_user_meta_data->>'code' and used_at is null returning * into inv;
  if not found then raise exception 'invitación no válida'; end if;
  insert into public.profiles (user_id, household_id, name, business, sections)
  values (new.id, inv.household_id, new.raw_user_meta_data->>'name', inv.business,
    case when inv.business = 'grelez' then '{grelez,calendario,personal,gym,frances}'::text[]
         else '{grelez,calendario,personal,gym}'::text[] end);
  return new;
end $$;
revoke execute on function public.accept_invite() from public, anon, authenticated;
drop trigger if exists on_account_created on auth.users;
create trigger on_account_created after insert on auth.users for each row execute function public.accept_invite();

-- Las otras personas de mi casa.
create or replace function public.housemates() returns table (user_id uuid, name text)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.name from public.profiles p
  join public.profiles me on me.household_id = p.household_id
  where me.user_id = auth.uid() and p.user_id <> auth.uid()
$$;
-- Entrenamientos y planes de las otras personas de mi casa, sin sus notas ni sus sensaciones.
create or replace function public.housemates_gym(p_from date, p_to date) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', m.user_id, 'name', m.name,
    'plan', (select g.plan from public.gym_plans g where g.user_id = m.user_id and g.week_start = p_from),
    'workouts', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'date', w.date, 'type', w.type, 'title', w.title,
        'exercises', w.exercises, 'run', w.run, 'climbs', w.climbs) order by w.date desc, w.created_at desc)
      from public.gym_workouts w where w.user_id = m.user_id and w.date between p_from and p_to), '[]'::jsonb)
  ) order by m.name), '[]'::jsonb)
  from public.housemates() m
$$;
revoke execute on function public.housemates(), public.housemates_gym(date, date) from public, anon;

create policy "household shopping" on public.food_shopping for all
  using (user_id = auth.uid() or user_id in (select h.user_id from public.housemates() h))
  with check (user_id = auth.uid() or user_id in (select h.user_id from public.housemates() h));
alter publication supabase_realtime add table public.food_shopping, public.events;

-- Permisos: la app entra siempre con una cuenta; sin sesión no se ve nada.
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
revoke all on public.households, public.invites, public.google_tokens, public.profiles from authenticated;
grant select on public.profiles to authenticated;
-- La casa y la empresa las fija la invitación: no se pueden cambiar desde la app.
grant update (name, sections, gym_about) on public.profiles to authenticated;
-- Nadie puede pasar un apunte de la compra a nombre de otro.
revoke update on public.food_shopping from authenticated;
grant update (name, done) on public.food_shopping to authenticated;
grant execute on function public.housemates(), public.housemates_gym(date, date) to authenticated;
