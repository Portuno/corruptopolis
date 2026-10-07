-- Corruptópolis · migración 002 (versión web)
-- Ejecutar DESPUÉS de 001_schema.sql, en Supabase → SQL Editor → Run. Se puede repetir sin romper nada.

-- 1. Rankings con más columnas (las nuevas van al final para poder reemplazar las vistas)
create or replace view public.ranking_universal with (security_invoker = true) as
select distinct on (r.user_id)
  r.user_id, coalesce(p.alias, 'Anónimo') as alias, r.puntos, r.total, r.verdict, r.jefe, r.cand, r.memes, r.created_at,
  r.win, r.clean, r.purpura, r.asesores, r.partido
from public.runs r left join public.profiles p on p.id = r.user_id
order by r.user_id, r.puntos desc;

create or replace view public.ranking_diario with (security_invoker = true) as
select r.daily_day, r.user_id, coalesce(p.alias, 'Anónimo') as alias, r.puntos, r.total, r.verdict, r.win, r.created_at,
  r.clean, r.purpura, r.jefe, r.cand, r.memes, r.asesores
from public.runs r left join public.profiles p on p.id = r.user_id
where r.daily_day is not null;

grant select on public.ranking_universal, public.ranking_diario to anon, authenticated;

-- 2. «Borrar mi cuenta»: cada persona solo puede borrar la suya.
--    Al borrar el usuario se borran en cascada su perfil, su progreso y sus partidas.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then
    raise exception 'Hay que iniciar sesión';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
-- Supabase avisará de que «authenticated» puede ejecutar esta función: es intencionado.
