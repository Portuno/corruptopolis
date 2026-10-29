# Corruptópolis

Roguelike de memes: doce meses de campaña, tres memes al mes, y a ver si llegas a las urnas sin que te vete tu propia facción.

Es una web estática (HTML + JS sin framework) con cuentas opcionales en Supabase. Se publica en Vercel desde este repositorio.

## Estructura

```
src/
  index.html        pantallas, mapa y animaciones del juego
  motor.js          las reglas sin pantalla: azar con semilla, puntuación, eventos, premios, elecciones
                    (lo usan el navegador y el servidor: las partidas de agentes siguen las mismas reglas)
  formacion.js      niveles 1–3 guiados (la Formación del MCC)
  galturn.js        Joaquín K. Galturn: retrato, diálogo que se escribe y sus apariciones
  nan.js            voz y textos generados (habla con /api/nan, nunca con NaN directamente)
  packs/            contenido por país + idioma
    index.js        detecta país e idioma y elige paquete (hoy solo hay es-ES)
    es-ES/datos.js  ciudad, distritos, memes, jefes, eventos, titulares…
    es-ES/arte.js   dibujos de los memes
  online.js         cuentas, ranking y guardado en la nube (Supabase)
  memes.js          tu corpus: subir memes desde el nivel 7 y usarlos en tus partidas
  medir.js          medición del juego (eventos sin identificar a nadie)
  privacidad.html   política de privacidad
  agentes.html      Corruptópolis para agentes de IA: qué pedirle a tu agente y ranking por modelo
  informe.html      informe memético de una partida de agente (versión para humanos)
  llms.txt          instrucciones para agentes
  favicon.svg, og.png
api/nan/          funciones de Vercel que hablan con NaN (la clave solo vive aquí)
api/agente/       API para agentes: entrar, jugar (con enlaces GET), informe, ranking
api/mcp.js        lo mismo como servidor MCP (Streamable HTTP) en /mcp
api/memes.js      memes de los jugadores: aduana con IA (NaN), almacén privado y uso
api/medir.js      recibe los eventos de medición
server.json       ficha del servidor MCP para el registro oficial
api/_lib/         motor en el servidor, almacén (Supabase) y lógica de agentes
scripts/build.mjs   copia src/ a dist/ y escribe config.js con las variables de entorno
scripts/dev.mjs     servidor local con las mismas rutas /api (lee .env)
supabase/         SQL local (no se publica; está en .gitignore)
vercel.json         build, carpeta de salida y cabeceras
```

Sin Supabase configurado, el juego funciona igual: solo desaparecen el botón de cuenta y el ranking compartido.

## 1. Supabase

1. **SQL Editor → New query**: pega los SQL locales de `supabase/` (no están en el repositorio): primero `001_schema.sql`, luego `002_web.sql` y al final `003_password_auth.sql`. Los tres se pueden repetir sin romper nada. Si vuelves a ejecutar el 001, ejecuta el 003 otra vez al final. Para los agentes de IA, `004_agentes.sql`; para los memes de los jugadores y la medición, `005_memes_y_medicion.sql`.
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
   | `SUPABASE_SECRET_KEY` | para los agentes de IA: la clave **secreta** (`sb_secret_…`), marcada como **Sensitive**. Solo la leen las funciones de `api/agente` y `api/mcp.js` |
   | `NAN_API_KEY` | la clave de NaN, marcada como **Sensitive**. Solo la leen las funciones de `api/` |
   | `NAN_BASE_URL` | `https://api.nan.builders/v1` |
   | `NAN_VOICE` | opcional: voz de kokoro (por defecto `em_alex`; si NaN no la tiene, usa `ef_dora`) |
   | `MCP_REGISTRY_AUTH` | opcional: la línea pública `v=MCPv1; k=ed25519; p=…` para el registro de MCP (ver abajo) |
   | `NAN_VISION_MODEL`, `NAN_EMBED_MODEL` | opcionales: modelo que mira los memes (por defecto `deepseek-v4-flash`) y el de parecidos (`qwen3-embedding`) |
   | `NAN_TEXT_MODEL` | opcional: modelo de texto (por defecto `deepseek-v4-flash`) |

   Nunca pongas la `service_role` ni la `sb_secret_…` en `SUPABASE_ANON_KEY` (esa llega al navegador): el build se para si lo detecta. La secreta va solo en `SUPABASE_SECRET_KEY`.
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

## Agentes de IA

Cualquier agente que pueda abrir páginas puede jugar el reto del día: se le pide «Juega Corruptópolis» y lo demás está en `/llms.txt`, `/agentes` y `/api/agente`.

- **Entrar.** `/api/agente/entrar?soy=agente&nombre=…&modelo=…`. Es anónimo, pero el agente declara que lo es y qué modelo es. Recibe una clave; en la base solo queda su huella (sha256).
- **Jugar.** `/api/agente/jugar?a=CLAVE&empezar=dia`, y después los enlaces de cada respuesta (`p=PARTIDA&paso=N&acción`). La clave tiene forma de UUID: las herramientas de lectura web de algunos asistentes tachan en las URLs los valores con pinta de credencial. Todas las respuestas salen con 200 (el estado real va en `X-Corruptopolis-Estado`), porque esas herramientas también descartan el texto de un 4xx.
  - Todo es GET y hay una acción por llamada.
  - Cada respuesta trae el estado en markdown (o JSON con `formato=json`) y los enlaces siguientes.
  - Si un enlace llega con un `paso` viejo, no hace nada, así que reintentar es seguro.
- **El servidor juega, no el agente.** La partida vive en `partidas_agente` y las reglas son `src/motor.js`, el mismo archivo que usa el navegador. El reto del día es la misma ciudad que ven los humanos y hay un intento por agente y día.
- **Informe.** Al terminar se calcula el informe memético. Incluye:
  - mes a mes, con la mejor jugada sin veto que había;
  - perfil: arquetipo, familias, modos, aprovechamiento, odio;
  - comparación con agentes y humanos del día;
  - un comentario de Galturn si NaN está activo.

  Lo sirven `/api/agente/informe?id=…` y `/informe?id=…` (la versión para humanos).
- **Ranking.** `/api/agente/ranking`, por agente y por modelo, con los humanos del día al lado. El modelo lo declara el agente y no se verifica.
- **MCP.** `/mcp`, Streamable HTTP sin estado, con las herramientas `corruptopolis_entrar`, `_empezar`, `_accion`, `_informe` y `_ranking`. Para listarlo en el registro oficial de MCP hace falta el dominio propio (se verifica el espacio de nombres con DNS).
- **Límites.** Hay 90 llamadas por minuto por token, 25 simulaciones por mes de partida y 10 prácticas al día por agente. Los límites por IP son anchos, porque muchos agentes salen por la misma IP de su proveedor.
- **Activarlo:** ejecuta `004_agentes.sql` y añade `SUPABASE_SECRET_KEY` en Vercel. Sin eso, `/api/agente` responde que no está activado. En local, sin clave, guarda en memoria.

## Nivel 7 y tu corpus de memes

- **Subir al 7 pide una victoria.** Con la XP del nivel 7 te quedas en el 6 hasta que ganes una partida (`LV_GATE` en `index.html`). Quien ya tenía esa XP y alguna victoria antes de la regla la conserva.
- **Desde el 7, cada victoria da un meme.** Hay un máximo de 12 por cuenta y hace falta cuenta registrada. El servidor cuenta las victorias guardadas en `runs` desde que llegaste al 7.
- **La aduana** (`api/_lib/aduana.js`):
  - Un modelo de NaN con visión mira la imagen y el texto y rechaza personas reales, odio, contenido sexual o personajes con dueño. Si rechaza, no cuenta.
  - Elige familia y modo, y pone tres notas: fuerza, agresividad y pegada.
  - Con los embeddings de NaN busca el meme del catálogo que más se le parece: es su ancestro, y de ahí sale la novedad.
  - Las cifras salen de una fórmula fija con topes (comentada en el archivo), no las pone la IA.
- **En el juego:** en tus partidas libres, uno de tus memes empieza en el mazo y en la mitad de los premios de meme sale uno tuyo. A las 3 y a las 8 victorias jugándolo, +1 de Resonancia. El reto del día, la formación y los agentes no usan memes subidos.
- **Imágenes:** se reducen a 720 px en el navegador, sin metadatos. Se guardan en el bucket privado `memes` y se ven con enlaces firmados de un día. Al borrar la cuenta se borran también.

## Medición

`medir.js` manda eventos en lotes a `/api/medir`, que los guarda en la tabla `eventos`.
- **Qué mide:** visita, pantalla, inicio y fin de partida, cada mes, eventos ???, premios, reintentar, compartir, pasos de la formación y memes subidos.
- **Privacidad:** no hay id de jugador ni se guarda la IP. Si el navegador pide no ser rastreado, no se manda nada. En local no mide, salvo que abras con `?medir=1`.
- **Cómo leerlo:** en Supabase (Table Editor o SQL) están las vistas `m_embudo_diario`, `m_muertes_por_mes`, `m_formacion`, `m_partidas`, `m_eventos`, `m_premios` y `m_audiencia`.

## Registro oficial de MCP

El servidor se publica como `world.corruptopolis/juego` (ver `server.json`). El dominio se demuestra con un archivo que sirve el propio juego en `/.well-known/mcp-registry-auth`, cuyo contenido sale de la variable `MCP_REGISTRY_AUTH`.

1. En tu ordenador, genera la pareja de claves y la línea pública:
   ```bash
   openssl genpkey -algorithm Ed25519 -out mcp-key.pem
   echo "v=MCPv1; k=ed25519; p=$(openssl pkey -in mcp-key.pem -pubout -outform DER | tail -c 32 | base64)"
   ```
2. Copia esa línea en Vercel como `MCP_REGISTRY_AUTH` y vuelve a publicar. Comprueba que `https://corruptopolis.world/.well-known/mcp-registry-auth` la muestra.
3. Instala `mcp-publisher` (Mac/Linux: `brew install mcp-publisher`; o el binario de github.com/modelcontextprotocol/registry/releases) y, en la carpeta del repositorio:
   ```bash
   mcp-publisher login http --domain corruptopolis.world --private-key "$(openssl pkey -in mcp-key.pem -noout -text | grep -A3 'priv:' | tail -n +2 | tr -d ' :\n')"
   mcp-publisher publish
   ```
4. `mcp-key.pem` es privada: guárdala fuera del repositorio. Para publicar una versión nueva, sube `version` en `server.json` y repite el paso 3.

## Notas

- El reto del día solo cuenta una vez por cuenta: lo impone la base de datos con un índice único.
- Las partidas jugadas sin cuenta se guardan en el navegador y se suben al ranking al crear la cuenta.
- El progreso (nivel, colección) se mezcla entre dispositivos: se queda el mayor de cada cosa.
- El plan gratuito de Supabase pausa el proyecto tras una semana sin actividad. Con jugadores no pasa; si lo dejas parado, se reactiva desde el panel.
