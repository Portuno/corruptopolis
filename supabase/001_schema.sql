-- Corruptópolis · esquema de base de datos para Supabase (Postgres)
-- Pegar entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada.

-- 1. PERFILES: un alias público por cuenta (lo que se ve en el ranking)
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  alias       text unique check (alias ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_.-]{3,20}$'),
  created_at  timestamptz not null default now()
);

-- 2. PROGRESO: el guardado en la nube (nivel, XP, memes desbloqueados, colección…)
--    Es el mismo objeto que hoy vive en localStorage, guardado como JSON.
create table if not exists public.progress (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- 3. PARTIDAS: una fila por partida terminada (alimenta los rankings)
create table if not exists public.runs (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  seed        text not null check (char_length(seed) <= 16),
  daily_day   int,                       -- número de reto del día, o null si es partida libre
  puntos      int  not null check (puntos between 0 and 50000000),
  total       int  not null check (total  between 0 and 50000000),
  win         boolean not null default false,
  clean       boolean not null default false,
  purpura     boolean not null default false,
  meses       int  not null check (meses between 0 and 12),
  verdict     text check (char_length(verdict) <= 60),
  jefe        text check (char_length(jefe) <= 60),
  cand        text check (char_length(cand) <= 60),
  partido     text check (char_length(partido) <= 80),
  memes       text[] default '{}',
  asesores    text[] default '{}',
  moves       jsonb                      -- registro de jugadas, para validar puntuaciones más adelante
);
create index if not exists runs_puntos_idx on public.runs (puntos desc);
create index if not exists runs_daily_idx  on public.runs (daily_day, puntos desc);
create index if not exists runs_user_idx   on public.runs (user_id, created_at desc);
-- El reto del día se juega una sola vez por cuenta: la base lo impide aunque alguien manipule el navegador.
create unique index if not exists runs_one_daily_per_user on public.runs (user_id, daily_day) where daily_day is not null;

-- 4. INTERÉS: clics en los modos bloqueados (52 semanas, 365 días, ARG, USA)
create table if not exists public.interes (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users(id) on delete set null,
  opcion      text not null check (char_length(opcion) <= 20),
  created_at  timestamptz not null default now()
);

-- 5. SEGURIDAD (Row Level Security): sin esto, cualquiera podría leer o borrar todo
alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.runs     enable row level security;
alter table public.interes  enable row level security;

drop policy if exists "perfiles visibles"         on public.profiles;
drop policy if exists "perfil propio: crear"      on public.profiles;
drop policy if exists "perfil propio: editar"     on public.profiles;
create policy "perfiles visibles"     on public.profiles for select using (true);
create policy "perfil propio: crear"  on public.profiles for insert with check (auth.uid() = id);
create policy "perfil propio: editar" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "progreso propio" on public.progress;
create policy "progreso propio" on public.progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "partidas visibles"     on public.runs;
drop policy if exists "partida propia: crear" on public.runs;
create policy "partidas visibles"     on public.runs for select using (true);
create policy "partida propia: crear" on public.runs for insert with check (auth.uid() = user_id);
-- Nadie puede editar ni borrar partidas desde el navegador (no hay políticas de update/delete).

drop policy if exists "interés: registrar" on public.interes;
create policy "interés: registrar" on public.interes for insert with check (user_id is null or auth.uid() = user_id);

-- 6. RANKINGS listos para leer (mejor partida de cada jugador)
create or replace view public.ranking_universal with (security_invoker = true) as
select distinct on (r.user_id)
  r.user_id, coalesce(p.alias, 'Anónimo') as alias, r.puntos, r.total, r.verdict, r.jefe, r.cand, r.memes, r.created_at
from public.runs r left join public.profiles p on p.id = r.user_id
order by r.user_id, r.puntos desc;

create or replace view public.ranking_diario with (security_invoker = true) as
select r.daily_day, r.user_id, coalesce(p.alias, 'Anónimo') as alias, r.puntos, r.total, r.verdict, r.win, r.created_at
from public.runs r left join public.profiles p on p.id = r.user_id
where r.daily_day is not null;

-- 7. Al registrarse se crea su fila de progreso vacía
create or replace function public.on_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.progress (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.on_new_user();

-- La función del trigger no debe poder llamarse desde la API (/rest/v1/rpc/on_new_user).
-- El trigger sigue funcionando: Postgres no comprueba este permiso al disparar triggers.
revoke execute on function public.on_new_user() from public, anon, authenticated;

-- Auth con usuario y contraseña (y correo opcional, sin confirmación) está en 003_password_auth.sql.
-- Si vuelves a ejecutar este archivo después de la 003, ejecuta la 003 otra vez al final:
-- este archivo deja el trigger de alta en la versión sin usuario.
