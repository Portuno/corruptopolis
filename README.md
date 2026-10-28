# Corruptópolis

Roguelike de memes: doce meses de campaña, tres memes al mes, y a ver si llegas a las urnas sin que te vete tu propia facción.

Es una web estática (HTML + JS sin framework) con cuentas opcionales en Supabase. Se publica en Vercel desde este repositorio.

## Estructura

```
src/
  index.html        el motor del juego (reglas, pantallas, mapa)
  formacion.js      niveles 1–3 guiados (la Formación del MCC)
  galturn.js        Joaquín K. Galturn: retrato, diálogo que se escribe y sus apariciones
  nan.js            voz y textos generados (habla con /api/nan, nunca con NaN directamente)
  packs/            contenido por país + idioma
    index.js        detecta país e idioma y elige paquete (hoy solo hay es-ES)
    es-ES/datos.js  ciudad, distritos, memes, jefes, eventos, titulares…
    es-ES/arte.js   dibujos de los memes
  online.js         cuentas, ranking y guardado en la nube (Supabase)
  privacidad.html   política de privacidad
  favicon.svg, og.png
api/nan/          funciones de Vercel que hablan con NaN (la clave solo vive aquí)
scripts/build.mjs   copia src/ a dist/ y escribe config.js con las variables de entorno
scripts/dev.mjs     servidor local con las mismas rutas /api (lee .env)
supabase/         SQL local (no se publica; está en .gitignore)
vercel.json         build, carpeta de salida y cabeceras
```

Sin Supabase configurado, el juego funciona igual: solo desaparecen el botón de cuenta y el ranking compartido.

## 1. Supabase

1. **SQL Editor → New query**: pega los SQL locales de `supabase/` (no están en el repositorio): primero `001_schema.sql`, luego `002_web.sql` y al final `003_password_auth.sql`. Los tres se pueden repetir sin romper nada. Si vuelves a ejecutar el 001, ejecuta el 003 otra vez al final.
2. **Authentication → Sign In / Providers → Email**: activado, y **desactiva «Confirm email»**. El registro pide usuario, contraseña y un correo opcional, y la cuenta queda creada al momento, sin enlace ni código. El correo solo sirve para poder entrar también con él; no se envía ningún mensaje.
3. **Authentication → Sign In / Providers → Allow anonymous sign-ins**: activado. Así quien juega sin cuenta entra en el ranking como «Anónimo» (se abre una sesión anónima al terminar su primera partida). Si luego se registra o entra, esas partidas pasan a su cuenta y la anónima se borra. Si está desactivado, las partidas sin cuenta esperan en el navegador hasta que se registre, como antes.
4. **Authentication → URL Configuration**
   - **Site URL**: la dirección final (`https://corruptopolis.es`), o de momento la de Vercel (`https://corruptopolis.vercel.app`).
   - **Redirect URLs**: añade
     - `https://corruptopolis.vercel.app/**`
     - `https://*-portunos-projects.vercel.app/**` (vistas previas; cambia el nombre por tu equipo de Vercel)
     - `http://localhost:3000/**`
     - `https://corruptopolis.es/**` cuando tengas el dominio

## 2. Vercel

1. **Add New → Project → Import** este repositorio. Vercel lee `vercel.json`; no hay que tocar Framework ni Build Command.
2. **Environment Variables** (Production y Preview):

   | Variable | Valor |
   |---|---|
   | `SUPABASE_URL` | `https://TU-PROYECTO.supabase.co` (Project Settings → Data API) |
   | `SUPABASE_ANON_KEY` | la clave **pública**: `anon` (`eyJ…`) o `publishable` (`sb_publishable_…`) |
   | `CONTACT_EMAIL` | el correo que sale en la política de privacidad |
   | `SITE_URL` | opcional: `https://corruptopolis.es` cuando tengas el dominio |
   | `NAN_API_KEY` | la clave de NaN, marcada como **Sensitive**. Solo la leen las funciones de `api/` |
   | `NAN_BASE_URL` | `https://api.nan.builders/v1` |
   | `NAN_VOICE` | opcional: voz de kokoro (por defecto `em_alex`; si NaN no la tiene, usa `ef_dora`) |
   | `NAN_TEXT_MODEL` | opcional: modelo de texto (por defecto `deepseek-v4-flash`) |

   Nunca pongas la `service_role` ni la `sb_secret_…`: el build se para si lo detecta.
3. **Deploy**. Cada `git push` a `main` vuelve a publicar. El email del commit tiene que ser el de la cuenta de GitHub (`67520107+Portuno@users.noreply.github.com`); si no, Vercel bloquea el despliegue.
4. Opcional: **Analytics → Enable** (Web Analytics, sin cookies).
5. Dominio: **Settings → Domains → Add** y copia en tu registrador los registros DNS que te indique Vercel. Luego actualiza Site URL y Redirect URLs en Supabase.

## Probar en local

```bash
cp .env.example .env    # rellena las variables (NAN_API_KEY incluida; .env no se sube)
npm run dev             # http://localhost:3000, con /api/nan como en Vercel
```

## Niveles de formación

Antes de la campaña libre (nivel 4) hay tres partidas guiadas. Su avance va en `S.camp` (0–3), aparte de la XP; no cuentan partidas, XP ni historial y no van al ranking. Quien ya había jugado entra directo al nivel 4 y puede repetirlas desde «Formación».

| Nivel | Partida | Cómo termina |
|---|---|---|
| 1 | 3 meses, Cabildo y Universidad, mano fija de 5 memes (hasta 3 por mes), cuotas 300 / 1.200 / 4.000 | Veto por odio. Comprobado con todas las partidas posibles: en el mes 3 ninguna jugada que llegue a la cuota se salva del veto |
| 2 | 4 meses, empieza con 3 distritos y abre uno por mes, mazo de 12 memes y premios | En el mes 4 el jefe fija la cuota por encima de la mejor jugada posible de tu mano |
| 3 | Campaña completa hasta las elecciones | El Régimen gana el recuento: la cuota secreta de las urnas queda por encima de lo que hagas |

Si cambias memes, cuotas o reglas, vuelve a comprobar el nivel 1: pega `scripts/comprobar-nivel1.js` en la consola del navegador con el juego abierto; tiene que dar `bad: []` y `noReach: []`.

## Joaquín K. Galturn y NaN

Galturn guía los niveles 1–3 (retrato 2D, texto que se escribe solo y voz) y aparece en las partidas libres: al empezar, en el primer ??? de la partida, en los meses de jefe, en las elecciones y al final.

Cuando habla, sale en primer plano: la ciudad se oscurece, su retrato entra por un costado y el cuadro de texto ocupa la parte baja (o se sube encima de la mano si lo que señala está abajo).

- **Mientras habla**, solo se lee: tocar en cualquier sitio, Enter o Espacio completan el texto y después avanzan.
- **Cuando pide algo** (una carta, un distrito, un ???, LANZAR, un premio), solo eso queda iluminado y se puede tocar. El resto está bloqueado en captura (`galturn.js`, `VN`), así que el motor no recibe el toque, y Galturn repite la indicación.
- **En el juego libre** de la formación, tras «Vamos», vuelve al cuadro pequeño y no bloquea nada.
- Música, pantalla completa y Salir funcionan siempre.

Con `NAN_API_KEY` configurada:
- **Voz:** cada frase de Galturn se pide a `/api/nan/voz` (kokoro). La misma frase queda en la caché de Vercel, así que se genera una sola vez. Los jugadores pueden apagarla con la casilla «Voz» de la portada.
- **Textos:** el comentario final de cada partida libre y el titular de la portada entre meses se piden a `/api/nan/texto`. Las instrucciones al modelo están cerradas en el servidor; el navegador solo manda datos de la partida.
- **Límites:** por visitante, unas 40 frases de voz y 12 textos por minuto.

Sin clave, o si NaN no responde a tiempo, el juego sigue igual: sin voz y con los textos escritos a mano.

## Notas

- El reto del día solo cuenta una vez por cuenta: lo impone la base de datos con un índice único.
- Las partidas jugadas sin cuenta se guardan en el navegador y se suben al ranking al crear la cuenta.
- El progreso (nivel, colección) se mezcla entre dispositivos: se queda el mayor de cada cosa.
- El plan gratuito de Supabase pausa el proyecto tras una semana sin actividad. Con jugadores no pasa; si lo dejas parado, se reactiva desde el panel.
