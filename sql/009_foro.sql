-- Corruptópolis · 009 · el foro dentro del juego: uno mundial y uno por bandera
--
-- Salas: 'mundo' y una por bandera (el id del grupo: 'AR', 'JP', 'b_…'). Leer, cualquiera.
-- Escribir: una cuenta del juego (no anónima) con alias. En la sala de una bandera solo escribe quien juega por ella.
-- Moderación básica, toda en la base:
--   - 500 caracteres, sin enlaces, sin repetir el mismo mensaje, un mensaje cada 15 s y 60 al día;
--   - cada uno borra lo suyo; tres denuncias de cuentas distintas esconden un mensaje hasta que se revise;
--   - silenciar una cuenta (unos días o para siempre) con una fila en foro_silenciados.
-- Requiere schema.sql (profiles) y 008_grupos_banderas.sql (grupos, unirse_a_grupo).
-- Pegar en Supabase → SQL Editor → Run. Se puede volver a ejecutar. El código del foro funciona sin esto
-- (muestra «el foro todavía no está abierto»), así que el orden con el despliegue da igual.

-- 1. MENSAJES
create table if not exists public.foro_mensajes (
  id        bigint generated always as identity primary key,
  sala      text not null check (sala = 'mundo' or sala ~ '^[A-Z]{2}$' or sala ~ '^b_[a-z0-9]{8,24}$'),
  user_id   uuid not null references auth.users(id) on delete cascade,   -- borrar la cuenta borra sus mensajes
  alias     text not null check (char_length(alias) between 1 and 24),   -- el alias al escribir (no cambia si luego lo cambia)
  bandera   text,                                                         -- la bandera del autor al escribir (para mostrarla en «mundo»)
  texto     text not null check (char_length(texto) between 1 and 500),
  creado    timestamptz not null default now(),
  estado    text not null default 'visible' check (estado in ('visible', 'oculto', 'borrado')),
  denuncias int not null default 0
);
create index if not exists foro_sala_idx on public.foro_mensajes (sala, id desc) where estado = 'visible';
create index if not exists foro_autor_idx on public.foro_mensajes (user_id, creado desc);

-- 2. DENUNCIAS (una por cuenta y mensaje) y SILENCIADOS
create table if not exists public.foro_denuncias (
  mensaje   bigint not null references public.foro_mensajes(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  motivo    text check (motivo is null or char_length(motivo) <= 40),
  creado    timestamptz not null default now(),
  primary key (mensaje, user_id)
);
create table if not exists public.foro_silenciados (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  hasta     timestamptz,                       -- null: para siempre
  motivo    text,
  creado    timestamptz not null default now()
);

-- 3. SEGURIDAD: se lee lo visible; todo lo demás pasa por las funciones de abajo
alter table public.foro_mensajes    enable row level security;
alter table public.foro_denuncias   enable row level security;
alter table public.foro_silenciados enable row level security;
drop policy if exists "foro visible" on public.foro_mensajes;
create policy "foro visible" on public.foro_mensajes for select using (estado = 'visible');
revoke insert, update, delete on public.foro_mensajes from anon, authenticated;
revoke all on public.foro_denuncias, public.foro_silenciados from anon, authenticated;

-- 4. ESCRIBIR. p_bandera: la bandera que el jugador tiene elegida en el juego. Si su cuenta todavía no tiene
-- bandera, se une a esa (como en 008); si tiene otra, intenta cambiarla (008 permite una nueva cada 7 días).
create or replace function public.foro_publicar(p_sala text, p_texto text, p_bandera text default null)
returns table (id bigint, creado timestamptz, sala text, bandera text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  uid  uuid := auth.uid();
  al   text;
  g    text;
  s    text := trim(coalesce(p_sala, ''));
  t    text := regexp_replace(trim(coalesce(p_texto, '')), E'\\n{3,}', E'\n\n', 'g');
  ult  record;
begin
  if uid is null then raise exception 'foro_sin_sesion'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'foro_solo_cuentas'; end if;
  select p.alias, p.grupo into al, g from profiles p where p.id = uid;
  if al is null or al = '' then raise exception 'foro_sin_alias'; end if;
  if exists (select 1 from foro_silenciados f where f.user_id = uid and (f.hasta is null or f.hasta > now())) then
    raise exception 'foro_silenciado';
  end if;
  -- la bandera de la cuenta sigue a la del juego (si se puede)
  if p_bandera is not null and trim(p_bandera) <> '' and g is distinct from (case when trim(p_bandera) ~* '^[a-z]{2}$' then upper(trim(p_bandera)) else lower(trim(p_bandera)) end) then
    begin perform unirse_a_grupo(p_bandera); exception when others then null; end;
    select p.grupo into g from profiles p where p.id = uid;
  end if;
  if lower(s) = 'mundo' then s := 'mundo';
  elsif s ~* '^[a-z]{2}$' then s := upper(s);
  else s := lower(s); end if;
  if s <> 'mundo' and s is distinct from g then raise exception 'foro_otra_bandera'; end if;
  if t = '' then raise exception 'foro_vacio'; end if;
  if char_length(t) > 500 then raise exception 'foro_largo'; end if;
  if t ~* '(https?://|www\.|\m[a-z0-9-]+\.(com|net|org|io|ly|gg|me|xyz|ru|cn|tk|info|biz|link|click|site|online|top)\M)' then raise exception 'foro_enlaces'; end if;
  select m.texto, m.creado into ult from foro_mensajes m where m.user_id = uid order by m.id desc limit 1;
  if found then
    if ult.creado > now() - interval '15 seconds' then raise exception 'foro_rapido'; end if;
    if ult.texto = t and ult.creado > now() - interval '10 minutes' then raise exception 'foro_repetido'; end if;
  end if;
  if (select count(*) from foro_mensajes m where m.user_id = uid and m.creado > now() - interval '1 day') >= 60 then
    raise exception 'foro_cupo';
  end if;
  return query
    insert into foro_mensajes as m (sala, user_id, alias, bandera, texto)
    values (s, uid, left(al, 24), g, t)
    returning m.id, m.creado, m.sala, m.bandera;
end $$;

-- Borrar lo propio
create or replace function public.foro_borrar(p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'foro_sin_sesion'; end if;
  update foro_mensajes set estado = 'borrado' where id = p_id and user_id = auth.uid() and estado <> 'borrado';
  return found;
end $$;

-- Denunciar (cuentas del juego, no la propia); con 3 denuncias distintas el mensaje se esconde
create or replace function public.foro_denunciar(p_id bigint, p_motivo text default null) returns int
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then raise exception 'foro_sin_sesion'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'foro_solo_cuentas'; end if;
  if not exists (select 1 from foro_mensajes where id = p_id and estado = 'visible') then raise exception 'foro_no_existe'; end if;
  if exists (select 1 from foro_mensajes where id = p_id and user_id = uid) then raise exception 'foro_propio'; end if;
  insert into foro_denuncias (mensaje, user_id, motivo) values (p_id, uid, left(p_motivo, 40)) on conflict do nothing;
  select count(*) into n from foro_denuncias where mensaje = p_id;
  update foro_mensajes set denuncias = n, estado = case when n >= 3 then 'oculto' else estado end where id = p_id;
  return n;
end $$;

revoke execute on function public.foro_publicar(text, text, text) from public, anon;
revoke execute on function public.foro_borrar(bigint) from public, anon;
revoke execute on function public.foro_denunciar(bigint, text) from public, anon;
grant execute on function public.foro_publicar(text, text, text) to authenticated;
grant execute on function public.foro_borrar(bigint) to authenticated;
grant execute on function public.foro_denunciar(bigint, text) to authenticated;

-- 5. TIEMPO REAL: los mensajes nuevos llegan sin recargar (Supabase Realtime respeta la política de lectura)
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'foro_mensajes') then
    alter publication supabase_realtime add table public.foro_mensajes;
  end if;
end $$;

-- 6. PARA MODERAR (solo el panel de Supabase: no se expone al juego)
create or replace view public.foro_revision with (security_invoker = true) as
select m.id, m.sala, m.alias, m.bandera, m.texto, m.estado, m.denuncias, m.creado, m.user_id,
  (select string_agg(coalesce(d.motivo, '—'), ', ') from public.foro_denuncias d where d.mensaje = m.id) as motivos
from public.foro_mensajes m
where m.denuncias > 0 or m.estado = 'oculto'
order by m.estado = 'oculto' desc, m.denuncias desc, m.id desc;
revoke all on public.foro_revision from anon, authenticated;

-- Recetas (copiar, cambiar el número o el alias y ejecutar):
--   Ver lo denunciado:               select * from foro_revision;
--   Devolver un mensaje escondido:   update foro_mensajes set estado = 'visible' where id = 123;
--   Esconder un mensaje:             update foro_mensajes set estado = 'oculto' where id = 123;
--   Silenciar 7 días a un alias:     insert into foro_silenciados (user_id, hasta, motivo)
--                                      select id, now() + interval '7 days', 'insultos' from profiles where alias = 'ALIAS'
--                                      on conflict (user_id) do update set hasta = excluded.hasta, motivo = excluded.motivo;
--   Silenciar para siempre:          igual, con hasta = null.
--   Quitar el silencio:              delete from foro_silenciados where user_id = (select id from profiles where alias = 'ALIAS');
