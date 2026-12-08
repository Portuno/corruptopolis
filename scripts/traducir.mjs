// Corruptópolis · traductor de catálogos con NaN (versión internacional)
//
// Toma src/i18n/es.json (la fuente) y escribe src/i18n/<idioma>.json para los idiomas del registro.
// Traduce una sola vez y guarda: cada clave lleva la huella del texto en español del que salió (_hash),
// así la próxima pasada solo traduce lo nuevo o lo que cambió.
//
//   NAN_API_KEY=sk-… node scripts/traducir.mjs --idiomas pt,fr      # lo que falte o haya cambiado
//   NAN_API_KEY=sk-… node scripts/traducir.mjs --nivel 2            # toda la ola de Babel pendiente
//   node scripts/traducir.mjs --idiomas ko --simular                # sin red: prueba el circuito entero
//   --todo           retraduce aunque nada haya cambiado
//   --tanda 40       claves por llamada (por defecto 40)
//   --paralelo 3     llamadas a la vez (NaN admite 7; se deja margen)
//
// Las variantes (es-AR) no se tocan: son a mano. Un catálogo con «revisado: true» conserva sus textos;
// si su fuente cambió, la clave se retraduce y el catálogo vuelve a «revisado: false».
// Sin dependencias: solo Node 18+.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const DIR = 'src/i18n';
const leer = p => JSON.parse(readFileSync(p, 'utf8'));
const huella = v => createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 10);
export const etiquetas = s => (String(s).match(/<\/?[a-z][a-z0-9]*/gi) || []).map(x => x.toLowerCase()).sort().join(',');
export const marcas = s => (String(s).match(/\{\w+\}/g) || []).sort();
const igualesMarcas = (a, b) => JSON.stringify(marcas(a)) === JSON.stringify(marcas(b));

// Formas de plural que de verdad aparecen con números de 0 a 1.000 (el «many» del español o el francés
// solo sale con millones: «1 millón de países»; si falta, se usa «other» y queda bien).
export function categoriasNecesarias(idioma) {
  let pr; try { pr = new Intl.PluralRules(idioma); } catch (e) { return ['other']; }
  const s = new Set(['other']);
  for (let n = 0; n <= 1000; n++) s.add(pr.select(n));
  return [...s];
}

// --------------------------------------------------------------- validación (exportada para las pruebas)
// Devuelve '' si la traducción vale, o el motivo por el que no.
export function validar(fuente, trad, { idioma, noTraducir = [] } = {}) {
  if (typeof fuente === 'object') {
    if (!trad || typeof trad !== 'object' || Array.isArray(trad)) return 'debía ser un plural';
    const cats = categoriasNecesarias(idioma);
    if (trad.other == null) return 'falta «other»';
    for (const c of Object.keys(trad)) if (!['zero', 'one', 'two', 'few', 'many', 'other'].includes(c)) return `categoría desconocida «${c}»`;
    for (const c of cats) if (trad[c] == null && c !== 'other') return `falta la forma «${c}»`;
    for (const v of Object.values(trad)) {
      if (typeof v !== 'string' || !v.trim()) return 'forma vacía';
      for (const m of marcas(v)) if (!marcas(fuente.other).includes(m)) return `marcador inventado ${m}`;
    }
    if (!igualesMarcas(trad.other, fuente.other)) return 'marcadores distintos en «other»';
    return '';
  }
  if (typeof trad !== 'string' || !trad.trim()) return 'vacío';
  if (!igualesMarcas(fuente, trad)) return `marcadores distintos (${marcas(fuente).join(' ')} → ${marcas(trad).join(' ')})`;
  // Como palabra entera: «AR» no cuenta dentro de «LANZAR»
  const palabra = t => new RegExp('(^|[^\\p{L}\\p{N}])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}\\p{N}])', 'u');
  for (const t of noTraducir) if (palabra(t).test(String(fuente)) && !trad.includes(t)) return `cambió «${t}»`;
  if (/<[a-z]/i.test(trad) && !/<[a-z]/i.test(fuente)) return 'metió HTML';
  if (etiquetas(trad) !== etiquetas(fuente)) return 'cambió las etiquetas HTML';
  if (String(fuente).length > 12 && trad.length > String(fuente).length * 3) return 'demasiado largo';
  return '';
}

// Saca el primer objeto JSON de una respuesta (los modelos a veces lo envuelven en ```json)
export function extraerJson(texto) {
  const s = String(texto || '');
  const i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i < 0 || j <= i) throw new Error('la respuesta no trae JSON');
  return JSON.parse(s.slice(i, j + 1));
}

export function instrucciones(glosario, idioma, nombre, cats) {
  return [
    `Traduce del español a ${nombre} (${idioma}) los textos de interfaz de un videojuego.`,
    glosario.estilo,
    `Nunca traduzcas ni cambies: ${glosario.no_traducir.join(', ')}.`,
    'Conserva exactos los marcadores entre llaves como {n} o {pais}, los emojis y los signos ▸ ✓ ⚄.',
    `Si un texto es un objeto de plurales, devuelve un objeto con estas categorías de ${idioma}: ${cats.join(', ')}.`,
    'Responde solo con un objeto JSON con las mismas claves que recibes. Sin comentarios.',
  ].join(' ');
}

function terminosDe(glosario, textos) {
  const todo = JSON.stringify(textos).toLowerCase();
  return Object.fromEntries(Object.entries(glosario.terminos).filter(([k]) => todo.includes(k.toLowerCase())));
}

// --------------------------------------------------------------- llamada a NaN
async function nan(mensajes, { simular, idioma }) {
  if (simular) {
    // Devuelve el español marcado con el idioma: sirve para probar el circuito y la validación
    const pedido = JSON.parse(mensajes[1].content).textos;
    const marca = v => typeof v === 'string' ? `⟦${idioma}⟧ ${v}` : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, marca(x)]));
    const cats = categoriasNecesarias(idioma);
    return JSON.stringify(Object.fromEntries(Object.entries(pedido).map(([k, v]) => [k, typeof v === 'object' ? Object.fromEntries(cats.map(c => [c, `⟦${idioma}⟧ ${v[c] || v.other}`])) : marca(v)])));
  }
  const key = (process.env.NAN_API_KEY || '').trim();
  if (!key) throw new Error('Falta NAN_API_KEY (o usa --simular).');
  const base = (process.env.NAN_BASE_URL || 'https://api.nan.builders/v1').replace(/\/+$/, '');
  const modelo = process.env.NAN_TRAD_MODEL || process.env.NAN_TEXT_MODEL || 'deepseek-v4-flash';
  for (let intento = 0; intento < 4; intento++) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 90_000);
    try {
      const r = await fetch(base + '/chat/completions', {
        method: 'POST', signal: ctl.signal,
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelo, temperature: 0.2, response_format: { type: 'json_object' }, messages: mensajes }),
      });
      if (r.status === 429 || r.status >= 500) { await new Promise(res => setTimeout(res, 4000 * (intento + 1))); continue; }
      if (!r.ok) throw new Error(`NaN respondió ${r.status}`);
      const j = await r.json();
      return j.choices?.[0]?.message?.content || '';
    } finally { clearTimeout(t); }
  }
  throw new Error('NaN no respondió tras 4 intentos');
}

// --------------------------------------------------------------- un idioma
export async function traducirIdioma(idioma, { fuente, glosario, todo = false, simular = false, tanda = 40, paralelo = 3, log = console.log } = {}) {
  const ruta = `${DIR}/${idioma}.json`;
  const previo = existsSync(ruta) ? leer(ruta) : {};
  const metaPrevia = previo._meta || {};
  const hashes = previo._hash || {};
  const claves = Object.keys(fuente).filter(k => k[0] !== '_');
  const cats = categoriasNecesarias(idioma);
  let nombre = idioma; try { nombre = new Intl.DisplayNames(['es'], { type: 'language' }).of(idioma); } catch (e) {}

  const pendientes = claves.filter(k => todo || previo[k] == null || hashes[k] !== huella(fuente[k]));
  const nuevo = {};
  for (const k of claves) if (previo[k] != null && !pendientes.includes(k)) nuevo[k] = previo[k];

  const lotes = [];
  for (let i = 0; i < pendientes.length; i += tanda) lotes.push(pendientes.slice(i, i + tanda));
  const fallos = {};
  const sistema = instrucciones(glosario, idioma, nombre, cats);

  async function lote(ks, reintento = false) {
    const textos = Object.fromEntries(ks.map(k => [k, fuente[k]]));
    const usuario = { idioma, categorias_plural: cats, glosario: terminosDe(glosario, textos), textos };
    let res;
    try { res = extraerJson(await nan([{ role: 'system', content: sistema }, { role: 'user', content: JSON.stringify(usuario) }], { simular, idioma })); }
    catch (e) { for (const k of ks) fallos[k] = e.message; return; }
    const malas = [];
    for (const k of ks) {
      const motivo = validar(fuente[k], res[k], { idioma, noTraducir: glosario.no_traducir });
      if (motivo) { malas.push(k); fallos[k] = motivo; } else { nuevo[k] = res[k]; delete fallos[k]; }
    }
    // Las que fallan se piden de a una, una sola vez (suele bastar)
    if (malas.length && !reintento) for (const k of malas) await lote([k], true);
  }
  const cola = lotes.slice();
  await Promise.all(Array.from({ length: Math.min(paralelo, cola.length) }, async () => { while (cola.length) await lote(cola.shift()); }));

  const ordenado = {};
  for (const k of claves) if (nuevo[k] != null) ordenado[k] = nuevo[k];
  const hechas = Object.keys(ordenado).length;
  const cambio = pendientes.some(k => nuevo[k] != null);
  const salida = {
    _meta: {
      ...metaPrevia, idioma, origen: simular ? 'simulado' : (metaPrevia.origen && !cambio ? metaPrevia.origen : 'nan'),
      ...(simular ? {} : { modelo: process.env.NAN_TRAD_MODEL || process.env.NAN_TEXT_MODEL || 'deepseek-v4-flash' }),
      fecha: new Date().toISOString().slice(0, 10), revisado: cambio ? false : !!metaPrevia.revisado,
      cobertura: `${hechas}/${claves.length}`,
    },
    _hash: Object.fromEntries(Object.keys(ordenado).map(k => [k, pendientes.includes(k) || !hashes[k] ? huella(fuente[k]) : hashes[k]])),
    ...ordenado,
  };
  log(`${idioma}: ${pendientes.length} por traducir · ${hechas}/${claves.length} listas · ${Object.keys(fallos).length} fallos`);
  for (const [k, m] of Object.entries(fallos)) log(`   ✖ ${k}: ${m}`);
  return { salida, ruta, hechas, total: claves.length, fallos };
}

// --------------------------------------------------------------- línea de comandos
async function main() {
  const args = process.argv.slice(2);
  const val = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
  const tiene = n => args.includes('--' + n);
  const fuente = leer(`${DIR}/es.json`);
  const glosario = leer(`${DIR}/glosario.json`);
  const registro = leer(`${DIR}/idiomas.json`);
  let objetivo = [];
  if (val('idiomas')) objetivo = val('idiomas').split(',').map(s => s.trim()).filter(Boolean);
  else if (val('nivel')) objetivo = registro.idiomas.filter(x => !x.variante_de && x.codigo !== 'es' && x.nivel <= +val('nivel')).map(x => x.codigo);
  else { console.log('Indica --idiomas pt,fr o --nivel 2. Ver la cabecera del script.'); process.exit(1); }
  const simular = tiene('simular');
  for (const idioma of objetivo) {
    const meta = registro.idiomas.find(x => x.codigo === idioma);
    if (meta && meta.variante_de) { console.log(`${idioma}: es una variante, se escribe a mano. Salto.`); continue; }
    const r = await traducirIdioma(idioma, { fuente, glosario, simular, todo: tiene('todo'), tanda: +val('tanda', 40), paralelo: +val('paralelo', 3) });
    if (simular && !tiene('escribir')) { console.log(`   (simulado: no se escribe ${r.ruta}; añade --escribir para verlo)`); continue; }
    writeFileSync(r.ruta, JSON.stringify(r.salida, null, 1) + '\n');
    // Publicado si cubre al menos el 95 %: lo que falte sale en inglés o español por la cadena de respaldo
    const entrada = meta || (registro.idiomas.push({ codigo: idioma, nivel: 3, estado: 'pendiente' }), registro.idiomas[registro.idiomas.length - 1]);
    entrada.estado = r.hechas / r.total >= 0.95 ? 'listo' : 'pendiente';
    entrada.revisado = !!r.salida._meta.revisado;
    writeFileSync(`${DIR}/idiomas.json`, JSON.stringify(registro, null, 1) + '\n');
  }
}

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) main().catch(e => { console.error('✖', e.message); process.exit(1); });
