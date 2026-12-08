-- Corruptópolis · 008 · grupos (banderas) — versión internacional, fase I1
--
-- La bandera es el Grupo del jugador: un país real (los 250 de Unicode/CLDR) o una bandera diseñada.
-- Cada partida le deja un APORTE a su grupo, y el grupo «recuerda»: su ESTADO es una vista sobre los
-- aportes de los últimos 7 días (sin tareas programadas). Las reglas que convierten ese estado en
-- efectos de juego viven en el motor (fase I3), no aquí.
--
-- Requiere schema.sql (profiles, runs). Pegar en Supabase → SQL Editor → Run. Se puede volver a ejecutar.
-- Fuera de este archivo, a propósito: la Criba de 72 (son opiniones políticas, datos de categoría
-- especial en el RGPD; ver el documento de diseño antes de guardar nada en el servidor).

-- 0. Los 250 códigos válidos (ISO 3166-1 alfa-2 + XK), igual que src/banderas.js
create or replace function public.paises_validos() returns text[]
language sql immutable as $$
  select string_to_array(
    'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' ||
    'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' ||
    'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' ||
    'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT ' ||
    'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' ||
    'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG ' ||
    'UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW', ' ')
$$;

-- 1. GRUPOS: una fila por bandera
create table if not exists public.grupos (
  id        text primary key,                 -- 'AR' para países; 'b_…' para banderas diseñadas
  tipo      text not null check (tipo in ('pais', 'propia')),
  nombre    text check (nombre is null or char_length(nombre) between 2 and 32),   -- solo diseñadas: los países se nombran con Intl en cada idioma
  lema      text check (lema is null or char_length(lema) <= 48),
  diseno    jsonb,                            -- solo diseñadas: la ficha que valida src/banderas.js
  fundador  uuid references auth.users(id) on delete set null,
  estado    text not null default 'activa' check (estado in ('revision', 'activa', 'oculta')),
  creado    timestamptz not null default now(),
  constraint grupo_pais   check (tipo <> 'pais'   or (id = any(public.paises_validos()) and diseno is null and nombre is null)),
  constraint grupo_propia check (tipo <> 'propia' or (id ~ '^b_[a-z0-9]{8,24}$' and diseno is not null and nombre is not null))
);
create index if not exists grupos_fundador_idx on public.grupos (fundador);

-- 2. La bandera de cada perfil (una sola a la vez)
alter table public.profiles add column if not exists grupo text references public.grupos(id);
alter table public.profiles add column if not exists grupo_desde timestamptz;
create index if not exists profiles_grupo_idx on public.profiles (grupo);

-- Cambiar de bandera: como mucho una vez cada 7 días (así nadie salta al grupo que va ganando la liga)
create or replace function public.grupo_enfriamiento() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.grupo is distinct from old.grupo then
    if new.grupo is not null and not exists (select 1 from grupos g where g.id = new.grupo and g.estado = 'activa') then
      raise exception 'grupo_no_disponible';
    end if;
    if old.grupo is not null and old.grupo_desde is not null and old.grupo_desde > now() - interval '7 days' then
      raise exception 'cambio_de_bandera_muy_pronto' using hint = 'Una bandera nueva cada 7 días.';
    end if;
    new.grupo_desde := now();
  end if;
  return new;
end $$;
drop trigger if exists profiles_grupo_enfriamiento on public.profiles;
create trigger profiles_grupo_enfriamiento before update of grupo on public.profiles
  for each row execute function public.grupo_enfriamiento();

-- Unirse a una bandera. Un país se crea solo la primera vez que alguien juega por él; una bandera
-- diseñada tiene que existir y estar activa (la publica el servidor después de la aduana).
create or replace function public.unirse_a_grupo(p_grupo text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g   text := trim(coalesce(p_grupo, ''));
begin
  if uid is null then raise exception 'sin_sesion'; end if;
  if g ~* '^[a-z]{2}$' then
    g := upper(g);
    if not (g = any(paises_validos())) then raise exception 'pais_desconocido'; end if;
    insert into grupos (id, tipo) values (g, 'pais') on conflict (id) do nothing;
  else
    g := lower(g);
    if not exists (select 1 from grupos where id = g and estado = 'activa') then raise exception 'grupo_inexistente'; end if;
  end if;
  insert into profiles (id, grupo, grupo_desde) values (uid, g, now())
  on conflict (id) do update set grupo = excluded.grupo;          -- el trigger aplica los 7 días
  return g;
end $$;
revoke execute on function public.unirse_a_grupo(text) from public, anon;
grant execute on function public.unirse_a_grupo(text) to authenticated;   -- también las cuentas anónimas de Supabase

-- 3. APORTES: lo que cada partida le deja a su grupo
create table if not exists public.grupo_aportes (
  id        bigint generated always as identity primary key,
  grupo     text not null references public.grupos(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  run_id    bigint references public.runs(id) on delete set null,
  creado    timestamptz not null default now(),
  reto      int,                                  -- número del reto del día, o null si fue partida libre
  win       boolean not null default false,
  puntos    int not null default 0 check (puntos between 0 and 50000000),
  familias  int[] not null check (cardinality(familias) = 6 and 0 <= all(familias) and 40 >= all(familias)),   -- memes jugados por familia: Rostros, Anfibios, Fósiles, Armazones, Verbo, Señal
  distritos int[] not null check (cardinality(distritos) = 6 and 0 <= all(distritos) and 40 >= all(distritos)), -- por distrito: Puerto, Cabildo, Iglesia, Polideportivo, Universidad, Marina
  modos     int[] not null check (cardinality(modos) = 4 and 0 <= all(modos) and 40 >= all(modos)),             -- Golpe, Eco, Ejército, Bulo
  odio      int[] not null check (cardinality(odio) = 6 and 0 <= all(odio) and 12 >= all(odio)),                 -- odio final por distrito
  memes     text[] not null default '{}' check (cardinality(memes) <= 40)
);
create index if not exists aportes_grupo_idx on public.grupo_aportes (grupo, creado desc);
create index if not exists aportes_reto_idx  on public.grupo_aportes (reto, grupo) where reto is not null;
-- Un aporte por reto del día y cuenta, como en runs
create unique index if not exists aportes_un_reto_por_cuenta on public.grupo_aportes (user_id, reto) where reto is not null;

-- 4. SEGURIDAD
alter table public.grupos        enable row level security;
alter table public.grupo_aportes enable row level security;

drop policy if exists "grupos visibles" on public.grupos;
create policy "grupos visibles" on public.grupos for select using (estado = 'activa' or fundador = auth.uid());
-- Sin políticas de insert/update: los países los crea unirse_a_grupo y las banderas diseñadas, el servidor.

drop policy if exists "aportes visibles" on public.grupo_aportes;
drop policy if exists "aporte propio: crear" on public.grupo_aportes;
create policy "aportes visibles" on public.grupo_aportes for select using (true);
create policy "aporte propio: crear" on public.grupo_aportes for insert
  with check (auth.uid() = user_id and grupo = (select p.grupo from public.profiles p where p.id = auth.uid()));
-- Nadie edita ni borra aportes desde el navegador.

-- 5. EL ESTADO DE CADA BANDERA (la nación que recuerda): los últimos 7 días
create or replace view public.grupo_estado with (security_invoker = true) as
select a.grupo,
  count(*)::int                                   as partidas,
  count(*) filter (where a.win)::int              as victorias,
  count(distinct a.user_id)::int                  as mcc,
  array[sum(a.familias[1]), sum(a.familias[2]), sum(a.familias[3]), sum(a.familias[4]), sum(a.familias[5]), sum(a.familias[6])]::int[]       as familias,
  array[sum(a.distritos[1]), sum(a.distritos[2]), sum(a.distritos[3]), sum(a.distritos[4]), sum(a.distritos[5]), sum(a.distritos[6])]::int[] as distritos,
  array[sum(a.modos[1]), sum(a.modos[2]), sum(a.modos[3]), sum(a.modos[4])]::int[]                                                           as modos,
  -- odio medio por distrito, en décimas (37 = 3,7)
  array[round(avg(a.odio[1]) * 10), round(avg(a.odio[2]) * 10), round(avg(a.odio[3]) * 10), round(avg(a.odio[4]) * 10), round(avg(a.odio[5]) * 10), round(avg(a.odio[6]) * 10)]::int[] as odio_medio,
  max(a.creado)                                   as ultimo
from public.grupo_aportes a
where a.creado > now() - interval '7 days'
group by a.grupo;

-- Los memes que más se repiten en cada bandera esta semana (el «desgaste»: base para que el meme gastado rinda menos)
create or replace view public.grupo_memes_top with (security_invoker = true) as
select grupo, meme, usos, puesto from (
  select a.grupo, m.meme, count(*)::int as usos,
         row_number() over (partition by a.grupo order by count(*) desc, m.meme) as puesto
  from public.grupo_aportes a cross join lateral unnest(a.memes) as m(meme)
  where a.creado > now() - interval '7 days'
  group by a.grupo, m.meme
) t where puesto <= 6;

-- 6. LA LIGA DE BANDERAS: el reto del día (la misma ciudad para todos), por grupo.
-- Cuenta la mediana (no la suma: así no gana la bandera con más gente) y solo aparecen los grupos con 3 MCC o más.
create or replace view public.liga_banderas with (security_invoker = true) as
select a.reto, a.grupo, g.tipo, g.nombre,
  count(distinct a.user_id)::int                                   as mcc,
  count(*) filter (where a.win)::int                               as victorias,
  round(percentile_cont(0.5) within group (order by a.puntos))::int as mediana
from public.grupo_aportes a join public.grupos g on g.id = a.grupo
where a.reto is not null
group by a.reto, a.grupo, g.tipo, g.nombre
having count(distinct a.user_id) >= 3;
