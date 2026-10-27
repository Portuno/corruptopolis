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

// Límite por visitante, en memoria de cada instancia (orientativo, no global).
const hits = new Map();
export function limited(req, bucket, max, windowMs = 60_000) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
  const k = bucket + ':' + ip, now = Date.now();
  const arr = (hits.get(k) || []).filter(t => now - t < windowMs);
  arr.push(now); hits.set(k, arr);
  if (hits.size > 5000) hits.clear();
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

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = []; let size = 0;
  for await (const ch of req) { size += ch.length; if (size > 8192) return {}; chunks.push(ch); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}
