# Corruptópolis

Roguelike de memes: doce meses de campaña, tres memes al mes, y a ver si llegas a las urnas sin que te vete tu propia facción.

Es una web estática (HTML + JS sin framework) con cuentas opcionales en Supabase. Se publica en Vercel desde este repositorio.

## Estructura

```
src/
  index.html        el juego entero
  online.js         cuentas, ranking y guardado en la nube (Supabase)
  privacidad.html   política de privacidad
  favicon.svg, og.png
scripts/build.mjs   copia src/ a dist/ y escribe config.js con las variables de entorno
supabase/
  001_schema.sql    tablas, seguridad (RLS) y rankings
  002_web.sql       columnas extra de los rankings y «borrar mi cuenta»
vercel.json         build, carpeta de salida y cabeceras
```

Sin Supabase configurado, el juego funciona igual: solo desaparecen el botón de cuenta y el ranking compartido.

## 1. Supabase

1. **SQL Editor → New query**: pega `supabase/001_schema.sql` y pulsa **Run**. Después, lo mismo con `supabase/002_web.sql`. Los dos se pueden repetir sin romper nada.
2. **Authentication → Sign In / Providers → Email**: activado. Deja «Confirm email» activado.
3. **Authentication → URL Configuration**
   - **Site URL**: la dirección final (`https://corruptopolis.es`), o de momento la de Vercel (`https://corruptopolis.vercel.app`).
   - **Redirect URLs**: añade
     - `https://corruptopolis.vercel.app/**`
     - `https://*-portunos-projects.vercel.app/**` (vistas previas; cambia el nombre por tu equipo de Vercel)
     - `http://localhost:3000/**`
     - `https://corruptopolis.es/**` cuando tengas el dominio
4. **Authentication → Emails → Templates**: en **Confirm signup** y en **Magic Link**, añade el código para que se pueda entrar escribiéndolo (hace falta en el navegador de Instagram y TikTok):
   ```html
   <h2>Tu código para Corruptópolis</h2>
   <p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
   <p>O pulsa aquí si lo abres en el mismo navegador: <a href="{{ .ConfirmationURL }}">entrar</a></p>
   ```
5. **Correo (SMTP)**: el correo de Supabase de serie solo manda 2 correos por hora. Para lanzar, configura Resend:
   - En [resend.com](https://resend.com) verifica tu dominio y crea una API key.
   - **Authentication → Emails → SMTP Settings**: host `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña = la API key, remitente `hola@tudominio`.
6. **Google (opcional)**: en Google Cloud → APIs & Services → Credentials crea un «OAuth client ID» (Web) con la URI de redirección `https://TU-PROYECTO.supabase.co/auth/v1/callback`. Pega el Client ID y el Secret en **Authentication → Providers → Google**.

## 2. Vercel

1. **Add New → Project → Import** este repositorio. Vercel lee `vercel.json`; no hay que tocar Framework ni Build Command.
2. **Environment Variables** (Production y Preview):

   | Variable | Valor |
   |---|---|
   | `SUPABASE_URL` | `https://TU-PROYECTO.supabase.co` (Project Settings → Data API) |
   | `SUPABASE_ANON_KEY` | la clave **pública**: `anon` (`eyJ…`) o `publishable` (`sb_publishable_…`) |
   | `CONTACT_EMAIL` | el correo que sale en la política de privacidad |
   | `SITE_URL` | opcional: `https://corruptopolis.es` cuando tengas el dominio |

   Nunca pongas la `service_role` ni la `sb_secret_…`: el build se para si lo detecta.
3. **Deploy**. Cada `git push` a `main` vuelve a publicar.
4. Opcional: **Analytics → Enable** (Web Analytics, sin cookies).
5. Dominio: **Settings → Domains → Add** y copia en tu registrador los registros DNS que te indique Vercel. Luego actualiza Site URL y Redirect URLs en Supabase.

## Probar en local

```bash
cp .env.example .env    # rellena las variables
set -a; . ./.env; set +a
npm run dev             # http://localhost:3000
```

## Notas

- El reto del día solo cuenta una vez por cuenta: lo impone la base de datos con un índice único.
- Las partidas jugadas sin cuenta se guardan en el navegador y se suben al ranking al crear la cuenta.
- El progreso (nivel, colección) se mezcla entre dispositivos: se queda el mayor de cada cosa.
- El plan gratuito de Supabase pausa el proyecto tras una semana sin actividad. Con jugadores no pasa; si lo dejas parado, se reactiva desde el panel.
