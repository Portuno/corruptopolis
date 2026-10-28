import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Corruptópolis · conexión con NaN (solo servidor)
// La clave vive en las variables de entorno (NAN_API_KEY). Nunca se envía al navegador
// ni aparece en respuestas o errores.

export const cfg = () => ({
  key: (process.env.NAN_API_KEY || '').trim(),
  base: (process.env.NAN_BASE_URL || 'https://api.nan.builders/v1').trim().replace(/\/+$/, ''),
  voice: (process.env.NAN_VOICE || 'em_alex').trim(),           // voz masculina en español de kokoro
  voiceFallback: (process.env.NAN_VOICE_FALLBACK || 'ef_dora').trim(),
  textModel: (process.env.NAN_TEXT_MODEL || 'deepseek-v4-flash').trim(),
});

export const ready = () => !!cfg().key;

// Quién es Galturn para el modelo de texto (instrucciones cerradas en el servidor)
export const PERSONA = [
  'Eres Joaquín K. Galturn, una figura misteriosa que guía desde las sombras al MCC (el que lleva los memes) de una campaña en Corruptópolis, una ciudad ficticia y satírica gobernada por El Régimen.',
  'Hablas en español de España, tuteas, frases cortas, tono de cine negro político: irónico, seco, un punto críptico. Nunca explicas quién eres ni qué significa la K.',
  'Reglas: es sátira y ficción; jamás nombres a personas, partidos o medios reales; nada de odio a colectivos; si hay una palabrota, censúrala con asteriscos; sin emojis, sin hashtags, sin comillas alrededor de la respuesta.',
].join(' ');


// Límite por visitante, en memoria de cada instancia (orientativo, no global).
const hits = new Map();
export function limited(req, bucket, max, windowMs = 60_000) {
  // En Vercel la IP real llega en x-real-ip (la pone su borde); en local, la del socket.
  const ip = String(req.headers['x-real-ip'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
  return limitedKey(bucket + ':' + ip, max, windowMs);
}
// Lo mismo con una clave cualquiera (por ejemplo, el token de un agente)
export function limitedKey(k, max, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(k) || []).filter(t => now - t < windowMs);
  arr.push(now); hits.set(k, arr);
  if (hits.size > 5000) for (const [kk, v] of hits) if (!v.some(t => now - t < windowMs)) hits.delete(kk);
  return arr.length > max;
}

export async function upstream(path, body, { timeoutMs = 15000 } = {}) {
  const c = cfg();
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    return await fetch(c.base + path, {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
  } finally { clearTimeout(t); }
}

// Texto seguro para enviar o devolver: sin saltos raros y con tope de longitud.
export const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const num = (v, lo, hi) => { const x = Math.round(Number(v) || 0); return Math.max(lo, Math.min(hi, x)); };

export function sendJson(res, status, obj, cache = 'no-store') {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.end(JSON.stringify(obj));
}

export async function readBody(req, max = 8192) {
  let pre; try { pre = req.body; } catch { return {}; } // en Vercel, leer un JSON roto lanza
  if (pre && typeof pre === 'object') return pre;
  if (typeof pre === 'string') { try { return JSON.parse(pre); } catch { return {}; } }
  const chunks = []; let size = 0;
  for await (const ch of req) { size += ch.length; if (size > max) return {}; chunks.push(ch); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

// ---------- qué frases puede decir la voz ----------
// 1) Frases firmadas por el servidor (los textos que genera NaN): firma HMAC con una clave derivada de NAN_API_KEY.
// 2) Frases del propio juego: todas sus palabras tienen que existir en los textos del juego
//    (guía, Galturn y el paquete de contenido). Así la voz no sirve para decir cualquier cosa.
export function firma(text) {
  const k = cfg().key; if (!k) return '';
  return createHmac('sha256', k).update('galturn-voz:' + text).digest('base64url').slice(0, 24);
}
export function firmaOk(text, f) {
  const a = Buffer.from(String(f || '')), b = Buffer.from(firma(text));
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}
let VOCAB = null;
const WORD = /[\p{L}]+/gu;
function vocab() {
  if (VOCAB) return VOCAB;
  VOCAB = new Set();
  // rutas relativas a este archivo: Vercel las incluye en la función al ver estas lecturas
  const files = [new URL('../../src/formacion.js', import.meta.url), new URL('../../src/galturn.js', import.meta.url), new URL('../../src/packs/es-ES/datos.js', import.meta.url)];
  for (const f of files) {
    try { for (const w of readFileSync(f, 'utf8').match(WORD) || []) VOCAB.add(w.toLowerCase()); }
    catch (e) { console.error('[nan] no se pudo leer el vocabulario', String(f)); }
  }
  return VOCAB;
}
export function delJuego(text) {
  const v = vocab(); if (!v.size) return false;
  const ws = String(text).match(WORD) || [];
  return ws.length > 0 && ws.every(w => v.has(w.toLowerCase()));
}
