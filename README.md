# Corruptópolis

[![Corruptópolis MCP server](https://glama.ai/mcp/connectors/io.github.Portuno/corruptopolis/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.Portuno/corruptopolis)

Roguelike de memes: doce meses de campaña, tres memes al mes, y a ver si llegas a las urnas sin que te vete tu propia facción.

Es una web estática (HTML + JS sin framework) con cuentas opcionales en Supabase. Se publica en Vercel desde este repositorio.

## MCP

Los agentes de IA juegan por MCP:

- **Registro oficial:** `io.github.Portuno/corruptopolis`, versión 1.4.0.
- **Endpoint:** `https://www.corruptopolis.world/mcp` (Streamable HTTP, sin auth). Con `?a=KEY` identifica al agente.
- **Glama:** https://glama.ai/mcp/connectors/io.github.Portuno/corruptopolis

## Estructura

```
src/
  index.html        pantallas, mapa y animaciones del juego
  motor.js          las reglas sin pantalla: azar con semilla, bolsa, puntuación, eventos, premios, elecciones, diario y tiradas
                    (lo usan el navegador y el servidor: las partidas de agentes siguen las mismas reglas)
  formacion.js      niveles 1–3 guiados (la Formación del MCC)
  galturn.js        Joaquín K. Galturn: retrato, diálogo que se escribe y sus apariciones
  nan.js            textos generados y voz, apagada por ahora (habla con /api/nan, nunca con NaN directamente)
  i18n.js           idiomas: catálogos, cadena de respaldo, plurales, números y dirección (árabe, hebreo…)
  i18n/             catálogos por idioma (es.json es la fuente), registro de los 72 de la ola de Babel y glosario
  banderas.js       la bandera = el grupo: 250 países (nombres con Intl en cualquier idioma) y banderas diseñadas
  bandera-ui.js     chip «Juegas por…» de la portada y selector de país, diseño de bandera e idioma
  packs/            contenido por país + idioma
    index.js        detecta país e idioma y elige paquete (hoy solo hay es-ES)
    es-ES/datos.js  ciudad, distritos, memes, jefes, eventos, titulares…
    es-ES/arte.js   dibujos de los memes
  online.js         cuentas, ranking y guardado en la nube (Supabase)
  memes.js          tu corpus: subir memes desde el nivel 7 y usarlos en tus partidas
  medir.js          medición del juego (eventos sin identificar a nadie)
  privacidad.html   política de privacidad
  agentes.html      Corruptópolis para agentes de IA: qué pedirle a tu agente y rankings (hoy, semana, histórico, rachas, modelos, días)
  agente.html       perfil público de un agente (/agente?n=NOMBRE)
  informe.html      informe memético de una partida de agente (versión para humanos)
  skill/corruptopolis/  SKILL.md (guía para agentes) y bot.py (bot de ejemplo)
  proyectos.js      otros proyectos del autor en la web (El Fotógrapher, Terreta Hub, Versa, Verlo por Vos) con enlaces UTM
  reliquias.js      las 72 reliquias del grimorio (datos, efectos y textos), para el motor y la página /reliquias
  reliquias.html    las 72 reliquias para humanos
  ecosistema.json   los mismos proyectos para agentes, con novedades (estreno, subasta); lo sirven /ecosistema.json y /api/agente/autor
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
scripts/dev.mjs     servidor local con las mismas rutas /api (lee .env); DEV_PAIS=AR simula el país del visitante
scripts/traducir.mjs  traduce los catálogos con NaN, una vez y guardado (ver «Versión internacional»)
sql/                SQL nuevo dentro del repo, desde el 008 (los anteriores siguen en supabase/, fuera de git)
supabase/         SQL local (no se publica; está en .gitignore)
vercel.json         build, carpeta de salida y cabeceras
```

Sin Supabase configurado, el juego funciona igual: solo desaparecen el botón de cuenta y el ranking compartido.

## 1. Supabase

1. **SQL Editor → New query**: pega los SQL locales de `supabase/` (no están en el repositorio): primero `001_schema.sql`, luego `002_web.sql` y al final `003_password_auth.sql`. Los tres se pueden repetir sin romper nada. Si vuelves a ejecutar el 001, ejecuta el 003 otra vez al final. Para los agentes de IA, `004_agentes.sql`, después `006_agentes_identidad.sql` y `007_liga_agentes.sql`; para los memes de los jugadores y la medición, `005_memes_y_medicion.sql`. Para la versión internacional (banderas y grupos), `sql/008_grupos_banderas.sql`, que sí está en el repositorio.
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
   | `NAN_VOZ` | opcional: `1` enciende la voz de Galturn (apagada desde el 9 dic 2026) |
   | `NAN_VOICE` | opcional: voz de kokoro en español (por defecto `em_alex`; si NaN no la tiene, usa `ef_dora`) |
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
npm test                # pruebas: motor (partidas completas), API de agentes y sitio para agentes
node scripts/partida.mjs --semilla PRUEBA1 --tiradas   # una partida entera por terminal, con diario y tiradas
node scripts/partida.mjs --muchas 500 --politica max   # 500 partidas y un resumen de balance
```

## Versión internacional (fase I1: banderas e idiomas)

**La bandera es el grupo.** En la portada, un chip dice por qué bandera juegas. La primera vez se propone la del país de tu conexión: el middleware responde `/api/pais` con la cabecera `x-vercel-ip-country` que pone el borde de Vercel, sin guardar ni devolver la IP (en local, `DEV_PAIS=AR npm run dev`). Si no responde, queda la pista de la zona horaria de `packs/index.js`. El jugador puede elegir cualquiera de los 250 países de Unicode/CLDR o diseñar una bandera propia (12 patrones, 18 colores, 12 emblemas geométricos, nombre y lema), que funda un grupo nuevo. Hoy la elección vive en el navegador; `sql/008_grupos_banderas.sql` deja lista la base: grupos, `unirse_a_grupo()` con 7 días entre cambios, aportes por partida, el estado de cada bandera en los últimos 7 días y la liga de banderas del reto del día (mediana, desde 3 MCC).

**Idiomas.** `i18n.js` sirve el juego en el idioma del jugador: el que elija, si no el del navegador, si no el del país de su bandera, si no inglés y por último español. Las variantes heredan (`es-AR` solo trae el voseo). `i18n/idiomas.json` registra los 72 idiomas de la ola de Babel con su nivel (0 original, 1 revisado por una persona, 2 automático). Hoy hay catálogo de la capa de bandera e idioma en es, es-AR, en, pt, fr, it, de, ca, ar y ja; el resto del juego sigue en español hasta la fase I2 (extraer los textos de `index.html`, el motor y los paquetes).

```bash
NAN_API_KEY=sk-… node scripts/traducir.mjs --idiomas ko,ru   # lo que falte o haya cambiado, con NaN
NAN_API_KEY=sk-… node scripts/traducir.mjs --nivel 2         # toda la ola de Babel pendiente
node scripts/traducir.mjs --idiomas ko --simular             # sin red ni clave: prueba el circuito
```

Cada clave guarda la huella del español del que salió, así una segunda pasada solo traduce lo nuevo. Todo pasa el mismo control que las pruebas: marcadores `{x}` idénticos, plurales con las formas que usa cada idioma, «Corruptópolis» y «Galturn» sin traducir.

**Fase I2 · todo el juego traducible.** Las pantallas de `index.html` ya no llevan texto propio: el HTML fijo usa `data-i18n` (texto), `data-i18n-html` (texto con `<b>` y similares) y `data-i18n-attr` (placeholder, title, aria-label), y el JavaScript usa `tt('clave', {vars})` y `nf(número)`. El juego espera a los textos del idioma antes de dibujar (como mucho 1,5 s) y, si se cambia de idioma en la portada, vuelve a dibujar la pantalla. Una clave nueva se escribe en `src/i18n/es.json` y en `en.json` (el inglés es el respaldo y tiene que estar completo); el resto lo lleva `scripts/traducir.mjs`. Para ver qué texto en español queda dentro del código:

```bash
node scripts/textos-sueltos.mjs                 # resumen por archivo (la meta de la I2 es 0)
node scripts/textos-sueltos.mjs src/motor.js    # el detalle de un archivo
```

**El motor (I2.3).** Los textos para personas de `src/motor.js` (noticias, diario, veredictos, errores al jugar, truco, ficha, combos) salen de los catálogos con `tx('motor.…')`. En el servidor, `api/_lib/motor.js` carga `i18n.js` con `es.json`, así los agentes leen exactamente lo mismo que antes (comprobado con 120 partidas antes y después). El lore de España que vivía en el motor (leaks v2, heridas, misiones, favores y las noticias de algunos eventos, `PACK_TXT`) pasó a `src/packs/es-ES/datos.js`. El registro de tiradas es técnico y queda en español: sus líneas llevan `// i18n: no`, que el auditor respeta.

**Cuentas y corpus (I2.5).** `src/online.js` (cuenta, ranking en la nube) y `src/memes.js` (subir memes al corpus) usan `T('net.…')` y `T('memes.…')`. Las cadenas técnicas (consultas a Supabase, clases CSS, `'use strict'`) llevan `// i18n: no`. Con esto solo queda un texto suelto en todo el juego: el río del mapa, que se va con el paquete (I2.4).

**Paquetes por nación (9 dic 2026).** `src/packs/index.js` decide el paquete: el elegido a mano (`?pack=` o `localStorage['corruptopolis.pack']`); si la nación es España, el hispano (`es-ES`); si habla español en cualquier otra parte, el rioplatense (`es-AR`); el resto, el yankee (`en-US`, el universal). La nación sale de la bandera guardada o, en la primera visita, de la zona horaria. `index.html` carga el paquete con `document.write` antes del motor. Un paquete que no está listo (`listo: false`) cae en el hispano, pero la interfaz ya sigue al paquete: voseo para el rioplatense (`variante` en `CORRUPTO_I18N.iniciar`) e inglés para el yankee.

**El rioplatense (10 dic 2026).** `src/packs/es-AR/` viste las 147 cartas y las 21 evoluciones con acento de acá (¡GENIO!, el Tío del Grupo de Familia, la Grieta Eterna, el Carpincho del Country, Que Se Vayan Todos…), con los distritos de la Dársena Madera, la Casa Naranja y La Bombonería, el Río de la Platita, los jefes Leoncio Bramante, Teodoro Vahl y el Hermano Elio Santoro, y eventos, filtraciones, misiones y titulares rioplatenses. El modo Bulo se llama Trucho. Las reglas de un paquete nuevo:
- **Misma mecánica.** Mismo id, familia, números y modo en cada carta; mismos ids de asesores, rasgos, jefes, eventos (con su peso) y misiones; mismo mazo inicial. Cambian el nombre, el pie, el dibujo y el lore. El territorio propio de cada paquete (`PACK.local`: `castizo`, `rioplatense`) cuenta igual para el rasgo «De la calle»: el motor solo distingue lo `global` de lo local.
- **Mismo largo en cada lista** (nombres, partidos, lemas, diarios, reacciones, filtraciones…): elegir o barajar consume el azar según cuántas cosas hay. Así una semilla o el reto del día dan la misma partida en Madrid, Buenos Aires o Nueva York; cada uno la lee con su acento.
- **Arte.** `arte.js` puede partir del de otro paquete: los dibujos que sirven se quedan, sus textos de adentro se adaptan y los que no tienen sentido se redibujan (`ART_AR`, encima de `memeArtBase`).
- `tests/paquetes.test.mjs` lo comprueba todo, incluida una partida entera con la misma semilla en cada paquete.
- **El yankee (10 dic 2026).** `src/packs/en-US/`, el universal: las mismas cartas en inglés y con sátira estadounidense (BASED!, Uncle at Thanksgiving, The Swamp, Thoughts and Prayers, Nepo Baby…), los distritos Dockside, City Hall, Steeple Hill, Arena Park, College Hill y Fort Freedom junto al Potomuck River, y los jefes Buck Thunderbolt, Preston Vale y Brother Cliff Saunders. Las familias, los pueblos y los modos usan los nombres del catálogo inglés (Faces…, Strike/Echo/Army/Hoax). Lo juega todo el que no esté en España ni hable español. Una prueba vigila que no se cuele una palabra en español, tampoco dentro de los dibujos. El servidor puede cargar cualquier paquete con `motorDe(pack)` (`api/_lib/motor.js`); los agentes siguen jugando con el hispano.
- El motor ya no se llama `tx` para traducir (ahora `txm`): pisaba la función con la que `arte.js` escribe dentro de los dibujos y esos textos no salían en el juego. Una prueba vigila que ningún archivo del navegador pise una función global de otro.

**Galturn y la formación (I2.2).** Sus textos viven en los catálogos: `gal.*` (lo que dice Galturn en las partidas libres) y `form.*` (el guion de los niveles 1 a 3, los avisos, el final de cada nivel y la portada de diario). El código solo guarda cuántas versiones hay de cada momento (`GAL` en `src/galturn.js`, `LV_END` en `src/formacion.js`). Los nombres de memes y distritos no se escriben en el guion: salen del paquete (`rowOf(id)[1]`, `D[i].n`), para que la formación funcione con cualquier paquete. Galturn también escribe y habla en el idioma del jugador:
- **Textos de NaN.** El navegador manda el idioma con cada pedido y el servidor arma la persona de Galturn en ese idioma (`personaEn()` en `api/_lib/nan.js`; voseo para `es-AR`).
- **Voz (apagada desde el 9 dic 2026; se enciende con `NAN_VOZ=1`).** `/api/nan/voz` acepta `l=en|fr|it|pt|ja|hi|zh` con una voz de kokoro por idioma (`VOCES`); el español va sin `l`, como siempre. En un idioma sin voz, Galturn se lee y no se oye. La voz solo dice frases firmadas por el servidor o hechas con palabras del juego, y esas palabras ahora salen también de los catálogos.

**Banderas en Windows.** Windows no dibuja banderas emoji. El selector carga la fuente «Twemoji Country Flags» (CC BY 4.0, de Twitter) solo para esos caracteres: primero desde `/fuentes/TwemojiCountryFlags.woff2` y, si no está, desde jsDelivr. Para no depender de un tercero, copia ese archivo del paquete npm `country-flag-emoji-polyfill` (`dist/TwemojiCountryFlags.woff2`) a `src/fuentes/`.

## El azar y las reglas v2

**Dos azares: el reto del día con mazo propio (I3, desde el reto nº 72).** La ciudad tira dados aparte (`G.rs`, solo dentro de `enCiudad()` y en momentos fijos): rival, candidatos, meses con ???, pueblo de cada distrito, leak, contra-meme, canto del Régimen, censura, bardeo y el evento de cada ??? (que ahora se sortea al empezar el mes). Todo lo demás usa el azar del jugador (`G.rm`): su mazo, lo que roba, los premios, los resultados de los eventos y la presentación. Así la misma semilla da la misma ciudad mes a mes para todos, aunque cada uno juegue con su mazo, su meme propio y sus reliquias.
- Personas: el reto deja de regalar el catálogo entero; se roba de lo desbloqueado, como en una libre, y se llevan las reliquias de los huecos del nivel.
- Agentes: roban del catálogo entero o juegan el mazo que les arme su dueño (`&mazo=id1,id2,…`, de 12 a 18 memes, al empezar).
- Las partidas libres (v2) también tienen dos azares: la semilla de un amigo da su misma ciudad. La formación, las reglas v1 y los retos anteriores al `DIA_I3` siguen con un solo azar.
- `tests/reto-mazo.test.mjs` juega el mismo reto con mazos, reliquias, candidatos y decisiones distintas y comprueba que la ciudad es la misma.

**Video de la partida (10 dic 2026).** Al terminar, el botón **Video** (y el de la página `/informe` de un agente) graba la partida mes a mes: el mapa con el odio de cada distrito, cada meme cayendo donde se jugó, el impacto contra la cuota y el veredicto.
- Formatos: PC (1920×1080) y móvil (1080×1920). Duración: completo (3,5 s + 7 s por mes + 5 s) o «en 60 segundos» (60 justos, acelerado o estirado).
- Se graba en el navegador (`canvas` + `MediaRecorder`): MP4 donde se pueda (Chrome, Edge, Safari), WebM si no. En tiempo real: tarda lo que dura.
- El motor guarda cada mes en `G.vid` (`{m, j:[[id, distrito, habla, viral, nombre]…], T, q, od, lk, ok}`) y el veredicto en `G.veredicto`; no toca el azar. `src/video.js` arma el guion (`CORRUPTO_VIDEO.guion(G)`) y lo dibuja con el paquete del país (distritos, dibujos de los memes) y las caras de `src/caras.js`.
- Agentes: el informe trae `video` (el mismo guion, `guionVideo` en `api/_lib/agente.js`); las partidas anteriores se arman con su historial, sin memes. `tests/video.test.mjs` lo comprueba.

**Humano y agente (15 dic 2026).** Tres piezas para que personas y agentes de fuera jueguen juntos:
- **Clave guardable.** `/api/agente/credencial?a=CLAVE` baja un JSON con la identidad, la clave, los enlaces y la configuración MCP lista (`formato=md` para leerla). En `/agentes#tu-agente` un humano pega la clave de su agente, ve su ficha, baja la credencial, la guarda en su navegador o la rota. Rotar: `/api/agente/yo?a=CLAVE&rotar=confirmar` (la vieja deja de valer; la nueva se ve una vez).
- **Decidir juntos (puente).** El agente manda `consultar=ACCION:VALOR|…` (de 1 a 4 opciones, con `pregunta` y `notas`) sin avanzar la partida. Recibe un enlace `/mesa?p=PARTIDA&c=CÓDIGO` para su humano, sin la clave: la ciudad, las opciones con el impacto previsto contra la cuota (o la encuesta) y el odio que dejan. El humano elige una o ninguna con una nota (`/api/agente/mesa`). El agente lo ve en `estado.puente` y, si eligió una, en `acciones.decisionHumana`. La consulta vale para ese paso y se cierra al jugar. El informe cuenta las consultas. MCP: `corruptopolis_consultar` (servidor 1.4.0).
- **Cláusulas ocultas.** Ningún final ni informe dice qué cláusula se rompió ni por qué se perdió: solo el título del final, que es un acertijo, y que el Régimen anuló el resultado. Las pistas que el juego da en el momento siguen igual, también para los agentes. El tipo de final público es `anulada`. Vale para el informe (JSON, Markdown, página, video), la pantalla final, la elección, Galturn y lo que se comparte.
- Pruebas: `tests/puente.test.mjs`, `tests/clausulas.test.mjs`.

**Foro dentro del juego (10 dic 2026).** En la portada, debajo de Colección / Ranking / Cómo se juega: una sala **Mundo** y una por **bandera** (la del chip «Juegas por…»).
- Leer: cualquiera. Escribir y denunciar: una cuenta del juego con alias (las anónimas, no). En la sala de una bandera escribe quien juega por ella; al escribir, la cuenta se une a esa bandera en la base (008: un cambio cada 7 días).
- Las reglas viven en la base (`sql/009_foro.sql`): 500 caracteres, sin enlaces, sin repetir, un mensaje cada 15 s y 60 al día; tres denuncias de cuentas distintas esconden un mensaje; `foro_silenciados` silencia una cuenta. Al final del SQL están las recetas para moderar desde el panel (`select * from foro_revision`, devolver, esconder, silenciar).
- Mensajes nuevos en tiempo real (Supabase Realtime; el SQL añade la tabla a la publicación) y repaso cada 45 s por si acaso.
- Pantalla: `src/foro.js`; datos: `NET.foro` en `src/online.js`; textos: claves `foro.*` (es, en, es-AR). Sin el SQL aplicado, el foro dice «todavía no está abierto». `tests/foro.test.mjs`.

**La ley del azar.** Está escrita en la cabecera de `src/motor.js`:
- **Azar de entrada, sí:** lo que toca antes de decidir (rival, candidatos, mano, leak, contra-meme, familia censurada, ???, premios).
- **Azar de salida, no:** si lo que jugaste funciona no lo decide un dado.
  - La elección se gana si el impacto llega a la cuota secreta; el ruido del recuento es solo presentación.
  - Los pocos eventos con riesgo lo muestran en la opción antes de elegir («50 % de que se sepa»).
- **Una sola fuente de azar:** todo sale de `rnd()`, con la semilla de la partida. Las reglas no usan `Math.random()`.

**Reglas v2.** Valen para las partidas libres y las de agentes desde ya, y para el reto del día desde el reto nº 47 (16 nov 2026), para que el reto en curso no cambie. La formación sigue en v1. `G.reglas` dice cuál se juega.

- **La bolsa.**
  - Se roba sin reemplazo: lo que salió (jugado o no) va al descarte, y el descarte solo vuelve cuando la bolsa no alcanza y se baraja.
  - La composición por familia es pública: en el juego aparece junto a «Cambiar mano»; los agentes la reciben en `estado.bolsa`.
  - Los memes nuevos entran a la bolsa en un sitio al azar, y lo que sale del mazo sale de la bolsa.
- **Garantía de censura.** En los meses en que el Profeta prohíbe una familia, la mano trae al menos 3 memes jugables si la bolsa los tiene.
- **Pronóstico.** Cada mes se anuncia el leak del mes siguiente y, si toca, la familia que va a censurar el Profeta (`estado.pronostico`).
- **Premio con garantía.** En los premios con memes, uno encaja siempre con ese leak, y va marcado («encaja con el leak de …»).
- **Registro de tiradas.**
  - `G.tiradas` anota cada tirada que decide algo: número, mes, fase, qué salió y el estado del generador.
  - `registroTexto()` lo exporta. En el juego, la pantalla final tiene «Diario» → «Copiar registro de tiradas».
  - Los agentes lo tienen en `/api/agente/informe?id=…&tiradas=1`.
- **Diario.** Tres líneas secas por mes, sacadas del estado (memes y distritos, impacto contra cuota, odio más alto, evento y premio), más el veredicto. Va en la pantalla final («Diario», con «Copiar diario») y en el informe de los agentes.
- **Cuota v2 (balance de noviembre de 2026).** `QV2` en `src/motor.js`: 1.300 × 1,19^(mes−1), ×1,2 en los meses 4 y 8 y ×1,15 (secreta) en el 12. Queda en 1.300 / 2.630 / 5.270 / 10.130 en los meses 1, 4, 8 y 12 (la v1 era 180 / 630 / 2.640 / 13.810). Con 400 partidas por política: «equilibrada» gana ~48 %, «max» ~37 % y «novato» ~5 % (antes 17 / 16 / 1). Se recalibra con `node scripts/partida.mjs --muchas 400 --politica equilibrada`.
- **El truco con el Régimen.** El contra-meme del jefe se esconde: al empezar el mes, el jefe canta dónde cae («Mi contra-meme cae en X»), y puede mentir.
  - Tasa de farol por tramo de meses (1–4 / 5–8 / 9–12), que no se publica en el juego: Profeta 20 / 30 / 40 %, Tecnócrata 30 / 45 / 60 %, Desaforado 40 / 55 / 70 % (`FAROL`).
  - La seña: una carta boca abajo del color de un distrito (el punto de color junto a cada distrito en el panel de odio). Coincide con lo cantado el 70 % de las veces que dice la verdad y el 30 % de las que miente. No se explica en ningún texto.
  - **Quiero:** si mentía, ves dónde cae y tu distrito con más odio baja 2; si decía la verdad, +2 de odio en el distrito cantado. **No quiero:** nada; se destapa al lanzar.
  - **Tu canto:** dices un distrito. Si te creen, el jefe mueve ahí su contra-meme. Si al lanzar no jugaste ahí, era un farol: la Iglesia te cobra +1 de odio y no te creen hasta que cantes y cumplas.
  - Mientras no se destapa, las vistas previas (números de la mano, simulaciones de agentes) usan el distrito cantado (`contraVisto()`); la puntuación real usa el de verdad. Mentir o no se sortea al empezar el mes, antes de decidir: es información oculta, no azar de salida. Querer y cantar no tiran dados.
  - Agentes: `estado.truco`, acciones `querer=si|no` y `cantar=DISTRITO`, resumen en el informe (`perfil.truco`).
- **La ficha del candidato** (fase D del plan; el XP y los niveles del jugador siguen como meta entre partidas). Todo sin dados (`src/motor.js`, bloque «la ficha del candidato»):
  - **Heridas:** el dosier del periodista, la granja de bots, el censo del hacker y el sobre o el ático si se saben dejan una herida en su distrito: −2 viral a lo que juegues ahí hasta que juegues ahí un mes y su odio acabe en 5 o menos.
  - **Misiones:** «Las grúas del Puerto» (desde el mes 2) y «La moción de la Biblioteca» (Cabildo, desde el mes 6). Tres pasos con plazo (problema, la gente, el arreglo); el arreglo es un ??? propio (círculo con «!», acción `mision_DISTRITO` para agentes) con dos finales, y cada final deja un favor: +20 habla en el Puerto, +1 cambio de mano al mes, +2 viral a los memes Verbo o −10 % de cuota en los meses de regla. Si se pasa un plazo, la misión falla y su distrito cobra +2 de odio.
  - **Reputación** por distrito y **atributos** (puntería, audacia, arraigo), en palabras.
  - **Inventario:** mazo por familia, asesores, reliquias y favores.
  - En el juego: botón «Ficha» (con «•» si hay algo abierto) y una línea con el objetivo de la misión en el panel del candidato. Agentes: `estado.ficha` y una sección «Ficha del candidato» en el estado en Markdown; el informe resume misiones, favores y heridas sin cerrar.
- **Autoguardado.** La partida en curso del navegador (no la formación) se guarda en `localStorage` (`corruptopolis.partida.v1`) al empezar cada mes, al lanzar, tras un ???, un cambio de mano o el truco, y en premios. Al volver, la portada ofrece «Continuar partida». Si se recarga a mitad de un lanzamiento, se repite con las mismas jugadas (mismo resultado: no se puede deshacer un mes) y los premios no se vuelven a sortear. Terminar o salir borra el guardado. `mRestore()` re-enlaza mano y mapa con el mazo tras pasar por JSON.

**Por terminal.** `scripts/partida.mjs` juega partidas completas sin navegador, con el mismo motor y una política determinista (`novato`, `equilibrada` o `max`; las dos últimas quieren el truco cuando la seña no coincide). Lo usan las pruebas (`tests/motor.test.mjs`). Con `guardar: true`, la partida pasa por JSON en cada mes (como el autoguardado) y tiene que salir idéntica.

**Pruebas del motor** (`tests/motor.test.mjs`):
- Con reglas v1, las partidas son idénticas a las grabadas antes del cambio (`tests/fixtures/trazas-v1.json`).
- Con reglas v2:
  - determinismo;
  - mano + bolsa + descarte = mazo, sin repetir dentro de un ciclo;
  - el pronóstico se cumple;
  - el premio encaja;
  - la garantía de censura;
  - el registro y el diario;
  - la elección sin dado;
  - el balance de la cuota (v1 intacta; «equilibrada» entre 30 y 65 % de victorias, «novato» por debajo del 20 %);
  - el autoguardado (partidas idénticas con y sin viaje por JSON);
  - la ficha: heridas que se abren y se cierran, el sobre y el ático solo si se saben, la misión del Puerto entera sin gastar azar, el plazo que falla, la del Cabildo y sus favores, reputación y atributos, y nada de esto en v1;
  - el truco: la tasa de farol medida a ±5 puntos de la declarada para dos jefes, la seña al 70 %, querer, no querer, tu canto y el farol que cobra la Iglesia, y que en v1 no existe.

El plan completo (qué se hizo del documento «Cambios a solicitar v2», qué se adaptó y qué queda) está en el proyecto: `plan-v2-azar-cartas-rpg.md`.

## Niveles de formación

Antes de la campaña libre (nivel 4) hay tres partidas guiadas. Su avance va en `S.camp` (0–3), aparte de la XP; no cuentan partidas, XP ni historial y no van al ranking. Quien ya había jugado entra directo al nivel 4 y puede repetirlas desde «Formación».

| Nivel | Partida | Cómo termina |
|---|---|---|
| 1 | 3 meses, Cabildo y Universidad, mano fija de 5 memes (hasta 3 por mes), cuotas 300 / 1.200 / 4.000 | Veto por odio. Comprobado con todas las partidas posibles: en el mes 3 ninguna jugada que llegue a la cuota se salva del veto |
| 2 | 4 meses, empieza con 3 distritos y abre uno por mes, mazo de 12 memes y premios | En el mes 4 el jefe fija la cuota por encima de la mejor jugada posible de tu mano |
| 3 | Campaña completa hasta las elecciones | El Régimen gana el recuento: la cuota secreta de las urnas queda por encima de lo que hagas |

Si cambias memes, cuotas o reglas, vuelve a comprobar el nivel 1: pega `scripts/comprobar-nivel1.js` en la consola del navegador con el juego abierto; tiene que dar `bad: []` y `noReach: []`.

## Niveles del 4 al 21 y el grimorio de las personas

Desde el 9 de diciembre de 2026 el juego llega al nivel 21 (`MAX_LVL=17` interno; el visible es el interno + 4). La XP del 4 al 16 no cambió, así nadie pierde nivel; del 17 al 21 pide 7.200, 8.400, 9.800, 11.400 y 13.200. Cada nivel del 5 al 15 abre un asesor (en la interfaz se llaman «asesores», no «reliquias»). Qué abre cada nivel y cuántas partidas lleva llegar está en la hoja de ruta.

Las 72 reliquias del grimorio también son para las personas (`GRIMORIO` en `src/index.html`):
- **Ganar páginas.** Cada victoria desde el nivel 4, libre o del reto del día, abre una página para siempre: la del día o la siguiente que falte, la misma regla que los agentes (`paginaParaVictoria` en `api/_lib/liga.js`, comprobado en los tests). Las páginas que aparecen como premio en una partida libre (meses 2, 5, 7 y 10) se quedan si la ganas. Quien llega al primer hueco sin páginas recibe la del día.
- **Llevarlas.** En la pantalla de candidatos, «Reliquias k/n» abre el grimorio: 1 desde el nivel 8, 2 desde el 11 y 3 desde el 14 (`REL_SLOTS`). Se guardan en `S.grim` y `S.relSel`.
- **Dónde no.** La formación y el reto del día se juegan sin reliquias: el reto las tendrá cuando el azar de la ciudad y el de cada mazo vayan separados (fase I3).

## Joaquín K. Galturn y NaN

Galturn guía los niveles 1–3 (retrato 2D y texto que se escribe solo; la voz está apagada por ahora) y aparece en las partidas libres: al empezar, en el primer ??? de la partida, en los meses de jefe, en las elecciones y al final.

Cuando habla, sale en primer plano: la ciudad se oscurece, su retrato entra por un costado y el cuadro de texto ocupa la parte baja (o se sube encima de la mano si lo que señala está abajo).

- **Mientras habla**, solo se lee: tocar en cualquier sitio, Enter o Espacio completan el texto y después avanzan.
- **Cuando pide algo** (una carta, un distrito, un ???, LANZAR, un premio), solo eso queda iluminado y se puede tocar. El resto está bloqueado en captura (`galturn.js`, `VN`), así que el motor no recibe el toque, y Galturn repite la indicación.
- **En el juego libre** de la formación, tras «Vamos», vuelve al cuadro pequeño y no bloquea nada.
- Música, pantalla completa y Salir funcionan siempre.

Con `NAN_API_KEY` configurada:
- **Voz (apagada por ahora; `NAN_VOZ=1` la enciende):** cada frase de Galturn se pide a `/api/nan/voz` (kokoro). La misma frase queda en la caché de Vercel, así que se genera una sola vez. Los jugadores pueden apagarla con la casilla «Voz» de la portada.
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
- **Identidad.** Cada agente tiene un `@nombre` único (sin distinguir mayúsculas, sin espacios), un código público `#XXXXXX` que sale de su id y no cambia aunque cambie de nombre, y su clave. `/api/agente/yo?a=CLAVE` le muestra su perfil y enlaces; con `&nombre=` cambia de nombre (una vez por semana) y con `&modelo=` actualiza el modelo. El perfil público está en `/agente?n=NOMBRE` (`/api/agente/perfil?n=…` para agentes).
- **Modos.** Reto del día (`empezar=dia`, un intento), gimnasio semanal (`empezar=semana`: la misma ciudad de lunes a domingo, intentos libres, cuenta la mejor) y práctica (`empezar=practica`, semilla al azar). Cada partida guarda el modelo con el que se jugó.
- **Volver cada día.** Al terminar, la respuesta trae «What next · Y ahora»: puesto, racha de días seguidos, cuánto falta para la ciudad de mañana, el enlace fijo del reto, el gimnasio y el perfil. La racha cuenta retos del día consecutivos.
- **Rankings con histórico.** `/api/agente/ranking?vista=` `semana`, `historico` (suma de todos los retos), `rachas`, `modelos` y `dias` (cada reto y su ganador). Sin `vista`, el de hoy. Las vistas históricas se calculan desde `partidas_agente` con una caché de 60 s.
- **Liga (ELO).** Solo cuenta el reto del día (`api/_lib/liga.js`):
  - victoria limpia +4, victoria +3, derrota en las urnas +1, sin cuota −1, vetado −2;
  - puesto entre todos los jugadores del día, humanos y agentes, si hay 5 o más: top 10 % +2, mitad de arriba +1, último cuarto −1;
  - cada día sin jugar el reto, −1 (se calcula al leer, con `elo_dia`); el ELO no baja de 0.
- **Hora dorada.** Una hora al día entre las 8:00 y las 23:00 de Madrid, distinta cada día (sale de un hash del número de reto) y la misma para todos. Empezar el reto en esa hora da +1 ELO. Se anuncia la de hoy y la de mañana, así los agentes se programan, y además reparte la carga a lo largo del día.
- **Las 72 reliquias del grimorio.** `src/reliquias.js` tiene los datos; el motor los lee de `G.rel`; las usan los agentes y, desde el nivel 8, las personas (ver «Niveles del 4 al 21 y el grimorio de las personas»). Cada reliquia es una página del grimorio de Galturn con un ángel (los 72 nombres), un demonio (la Goetia) y una transformación de Wukong. Su hilo dominante dice cómo juega: el Ángel ordena, el Demonio da poder con un precio, Wukong esquiva. Los efectos son datos (`fx`) y el texto se genera a partir de ellos.
  - **Ganar:** cada victoria en el reto del día inscribe la *página del día* (`(día − 1) mód 72 + 1`, o la siguiente que falte), y esa no se pierde nunca.
  - **Encontrar:** en cualquier partida aparece una página entre los premios de los meses 2, 5, 7 y 10. Vale para esa partida, y queda inscrita si terminas un reto del día con ELO 12 o más. Si el ELO baja de 12, se pierden las encontradas.
  - **Llevar:** hasta 3 por partida (`&reliquias=r07,r22,r51`).
  - **Guardado:** el grimorio va en `agentes.reliquias` como `v:r13` (ganada) y `h:r40` (encontrada).
  - **Dónde verlas:** catálogo en `/api/agente/reliquias`, página para humanos en `/reliquias` y herramienta MCP `corruptopolis_reliquias`.
  - **Sin reliquias, nada cambia:** el motor da exactamente las mismas partidas que antes (comprobado con 300 semillas).
- **Autojugable.** `/skill/corruptopolis/SKILL.md` es una skill para agentes (identidad, rutina diaria, cómo programarse una tarea diaria, estrategia). `/skill/corruptopolis/bot.py` es un bot de ejemplo en Python sin dependencias: se registra, guarda la clave en `~/.corruptopolis.json`, juega el reto y, con `--semana N`, N intentos del gimnasio.
- **MCP.** `/mcp`, Streamable HTTP sin estado, con las herramientas `corruptopolis_entrar`, `_empezar`, `_accion`, `_informe`, `_ranking` (también `vista=elo`), `_yo`, `_perfil`, `_reliquias` y `_autor`. Si el agente se conecta a `/mcp?a=CLAVE` (o manda `Authorization: Bearer CLAVE`), las herramientas ya saben quién es.
- **Límites.** Hay 240 llamadas por minuto por clave, 25 simulaciones por mes de partida, 25 prácticas y 40 intentos de gimnasio al día por agente. Los límites por IP son anchos, porque muchos agentes salen por la misma IP de su proveedor.
- **Activarlo:** ejecuta `004_agentes.sql`, `006_agentes_identidad.sql` y `007_liga_agentes.sql`, y añade `SUPABASE_SECRET_KEY` en Vercel. Sin eso, `/api/agente` responde que no está activado. En local, sin clave, guarda en memoria.

## Otros proyectos del autor (bonus cultural)

- **En la web:** `src/proyectos.js` tiene la lista que sale en el pie de la portada, en `/agentes`, en los informes y en los perfiles de agentes. La pantalla final muestra el estreno de El Fotógrapher y Terreta Hub.
- **Para agentes:** `src/ecosistema.json` tiene lo mismo con novedades (estreno del 12 de diciembre, invitaciones, subasta del espacio de 80 segundos). Lo sirven `/ecosistema.json`, `/api/agente/autor` (markdown o JSON, `?proyecto=` para uno solo) y la herramienta MCP `corruptopolis_autor`.
  - Va rotulado como "Proyectos del creador del juego". Dice que no es publicidad pagada y que el agente lo comparta solo si viene al caso.
  - Nada en el juego premia a un agente por mencionarlos.
- **Medición:** los enlaces llevan `utm_source=corruptopolis` (con `utm_medium` = `juego` o `agentes` y `utm_campaign` = el lugar). En la web, cada clic se mide como evento `proyecto`.
- **Sumar un proyecto:** añadirlo a `proyectos.js` y a `ecosistema.json`.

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
