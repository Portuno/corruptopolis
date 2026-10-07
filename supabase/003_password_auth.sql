-- Corruptópolis · migración 003 (Auth con usuario y contraseña)
-- Ejecutar DESPUÉS de 001 y 002, en Supabase → SQL Editor → Run. Se puede repetir sin romper nada.
--
-- El registro no confirma el correo: la cuenta queda abierta al momento.
-- En Authentication → Providers → Email deja el proveedor activado y DESACTIVA «Confirm email».
-- Así Supabase no intenta mandar un correo al crear la cuenta.
-- El correo del formulario es opcional y solo sirve para entrar; no es el correo interno de la cuenta.

-- 1. Correos de acceso, aparte del perfil público (el alias se ve en el ranking; el correo no).
create table if not exists public.account_emails (
  email    text primary key check (email = lower(email) and char_length(email) between 3 and 320),
  user_id  uuid not null unique references auth.users(id) on delete cascade
);
alter table public.account_emails enable row level security;
revoke all on public.account_emails from public, anon, authenticated;

-- El mismo usuario no puede existir en otro mayúsculas/minúsculas.
create unique index if not exists profiles_alias_lower_idx on public.profiles (lower(alias));

-- El usuario se elige al registrarse y no se cambia desde el juego.
drop policy if exists "perfil propio: editar" on public.profiles;

-- 2. Las cuentas creadas por el juego usan un correo interno @cuenta.invalid.
--    Esas quedan confirmadas aunque el panel pida confirmar el correo.
--    Un correo real (Google, o alguien llamando a la API) sigue las reglas del panel.
create or replace function public.autoconfirm_internal_signup() returns trigger
language plpgsql security definer set search_path = auth, public as $$
begin
  if new.email like '%@cuenta.invalid' and new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;
  return new;
end $$;
drop trigger if exists autoconfirm_internal_signup on auth.users;
create trigger autoconfirm_internal_signup before insert on auth.users
  for each row execute function public.autoconfirm_internal_signup();
revoke execute on function public.autoconfirm_internal_signup() from public, anon, authenticated;

-- 3. Al registrarse: progreso, usuario público y correo opcional.
create or replace function public.on_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uname text;
  mail text;
begin
  insert into public.progress (user_id) values (new.id) on conflict do nothing;

  uname := trim(coalesce(new.raw_user_meta_data->>'username', ''));
  if uname ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_.-]{3,20}$' then
    begin
      insert into public.profiles (id, alias) values (new.id, uname);
    exception
      when unique_violation then
        raise exception 'username_taken';
      when check_violation then
        raise exception 'username_invalid';
    end;
  end if;

  mail := lower(trim(coalesce(new.raw_user_meta_data->>'contact_email', '')));
  if mail <> '' then
    if mail !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or mail like '%@cuenta.invalid' then
      raise exception 'email_invalid';
    end if;
    begin
      insert into public.account_emails (email, user_id) values (mail, new.id);
    exception
      when unique_violation then
        raise exception 'email_taken';
    end;
  end if;

  return new;
end $$;
revoke execute on function public.on_new_user() from public, anon, authenticated;

-- 4. Antes de registrar: ¿el usuario o el correo ya están cogidos?
create or replace function public.signup_available(p_username text, p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uname text := lower(trim(coalesce(p_username, '')));
  mail text := lower(trim(coalesce(p_email, '')));
begin
  if uname !~ '^[a-z0-9áéíóúüñ_.-]{3,20}$' then
    return 'bad_username';
  end if;
  if exists (select 1 from public.profiles where lower(alias) = uname) then
    return 'username';
  end if;
  if mail <> '' then
    if mail !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or mail like '%@cuenta.invalid' then
      return 'bad_email';
    end if;
    if exists (select 1 from public.account_emails where email = mail) then
      return 'email';
    end if;
  end if;
  return 'ok';
end $$;
revoke execute on function public.signup_available(text, text) from public;
grant execute on function public.signup_available(text, text) to anon, authenticated;

-- 5. Entrar: el identificador (usuario o correo) se traduce al correo interno de Supabase.
--    Si no hay cuenta, devuelve un correo que no existe, para responder igual que con una contraseña mal puesta.
create or replace function public.resolve_login(ident text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare
  key text := lower(trim(coalesce(ident, '')));
  result text;
begin
  if key = '' or char_length(key) > 320 then
    return 'nobody@cuenta.invalid';
  end if;
  if position('@' in key) > 0 then
    select u.email into result
    from public.account_emails ae
    join auth.users u on u.id = ae.user_id
    where ae.email = key;
    if result is null then
      select u.email into result
      from auth.users u
      where lower(u.email) = key
        and coalesce(u.email, '') not like '%@cuenta.invalid';
    end if;
  else
    select u.email into result
    from public.profiles p
    join auth.users u on u.id = p.id
    where lower(p.alias) = key;
  end if;
  return coalesce(result, 'nobody@cuenta.invalid');
end $$;
revoke execute on function public.resolve_login(text) from public;
grant execute on function public.resolve_login(text) to anon, authenticated;
