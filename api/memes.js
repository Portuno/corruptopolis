// Corruptópolis · memes de los jugadores (nivel 7+)
//   GET  /api/memes?accion=mios&desde=TS   → tu corpus (con enlaces firmados a las imágenes) y tu cupo
//   POST /api/memes?accion=subir           → { imagen: dataURL, titulo, texto, desde } → aduana con IA → carta
//   POST /api/memes?accion=uso             → { ids: [...], gano } → cuenta jugadas y victorias de tus memes
// Siempre con la sesión de una cuenta registrada (Authorization: Bearer <token de Supabase>).
import { randomUUID } from 'node:crypto';
import { almacen } from './_lib/almacen.js';
import { analizar, MAX_MEMES } from './_lib/aduana.js';
import { readBody, sendJson, limitedKey, limited, clean } from './_lib/nan.js';

const env = k => (process.env[k] || '').trim();
const MAX_BYTES = 1024 * 1024;

// Quién llama: valida el token con Supabase Auth. En local sin Supabase, «dev:<id>» sirve para probar.
async function usuario(req, db) {
  const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!tok) return null;
  if (db.tipo === 'memoria') return tok.startsWith('dev:') ? { id: tok.slice(4), is_anonymous: false } : null;
  const url = (env('SUPABASE_URL') || env('NEXT_PUBLIC_SUPABASE_URL')).replace(/\/+$/, '');
  const pub = env('SUPABASE_ANON_KEY') || env('NEXT_PUBLIC_SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY');
  try {
    const r = await fetch(url + '/auth/v1/user', { headers: { apikey: pub, Authorization: 'Bearer ' + tok } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch { return null; }
}
const desdeDe = v => { const n = Number(v); return new Date(Number.isFinite(n) && n > 1e12 ? n - 10 * 60e3 : 0).toISOString(); };

function aCarta(m, img) {
  const f = m.ficha || {};
  const bonus = (m.victorias >= 3 ? 1 : 0) + (m.victorias >= 8 ? 1 : 0);
  return { id: m.id, titulo: m.titulo, texto: m.texto || '', img: img || null, estado: m.estado, jugadas: m.jugadas, victorias: m.victorias, creado: m.creado,
    ficha: { ...f, R: Math.min(8, (f.R || 3) + bonus), bonus } };
}

async function cupo(db, uid, desde, n) {
  const v = await db.victoriasDesde(uid, desde);
  return { usados: n, max: MAX_MEMES, victorias: v, disponibles: Math.max(0, Math.min(MAX_MEMES - n, v - n)) };
}

function decodeImagen(dataUrl) {
  const m = String(dataUrl || '').match(/^data:(image\/(jpeg|webp|png));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  const bytes = Buffer.from(m[3], 'base64');
  if (!bytes.length || bytes.length > MAX_BYTES) return null;
  // la firma del archivo tiene que coincidir con el tipo declarado
  const sig = { 'image/jpeg': b => b[0] === 0xff && b[1] === 0xd8, 'image/png': b => b[0] === 0x89 && b[1] === 0x50, 'image/webp': b => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' };
  if (!sig[m[1]](bytes)) return null;
  return { tipo: m[1], ext: m[2] === 'jpeg' ? 'jpg' : m[2], bytes };
}

export default async function handler(req, res) {
  const db = almacen();
  if (!db) return sendJson(res, 503, { error: 'no_activado' });
  let accion = '';
  try { accion = new URL(req.url, 'http://x').searchParams.get('accion') || ''; } catch {}
  const q = new URL(req.url, 'http://x').searchParams;
  if (limited(req, 'memes', 60)) return sendJson(res, 429, { error: 'limite', mensaje: 'Demasiadas peticiones. Espera un momento.' });
  const u = await usuario(req, db);
  if (!u) return sendJson(res, 401, { error: 'cuenta', mensaje: 'Entra con tu cuenta para usar tus memes.' });
  if (u.is_anonymous) return sendJson(res, 403, { error: 'cuenta', mensaje: 'Crea tu cuenta para subir memes: así quedan guardados a tu nombre.' });
  try {
    if (accion === 'mios' && req.method === 'GET') {
      const ms = await db.memesDe(u.id);
      const urls = await db.firmar(ms.map(m => m.imagen));
      return sendJson(res, 200, { memes: ms.map(m => aCarta(m, urls[m.imagen])), cupo: await cupo(db, u.id, desdeDe(q.get('desde')), ms.length) });
    }
    if (accion === 'subir' && req.method === 'POST') {
      const b = await readBody(req, 1.5 * MAX_BYTES);
      const titulo = clean(b.titulo, 40), texto = clean(b.texto, 140);
      if (titulo.length < 2) return sendJson(res, 400, { error: 'datos', mensaje: 'Ponle un título (2 a 40 caracteres).' });
      const img = decodeImagen(b.imagen);
      if (!img) return sendJson(res, 400, { error: 'imagen', mensaje: 'La imagen tiene que ser JPG, PNG o WebP de menos de 1 MB.' });
      const ms = await db.memesDe(u.id);
      const c = await cupo(db, u.id, desdeDe(b.desde), ms.length);
      if (ms.length >= MAX_MEMES) return sendJson(res, 403, { error: 'cupo', mensaje: `Ya tienes ${MAX_MEMES} memes en tu corpus.`, cupo: c });
      if (c.disponibles < 1) return sendJson(res, 403, { error: 'cupo', mensaje: 'Cada victoria en el nivel 7 o más te da un meme. Gana otra partida.', cupo: c });
      // solo cuentan los intentos que llegan a la IA (cada uno gasta tokens de NaN)
      if (limitedKey('memes-subir:' + u.id, 6) || limitedKey('memes-subir-dia:' + u.id, 25, 864e5)) return sendJson(res, 429, { error: 'limite', mensaje: 'Has probado muchos memes seguidos. Espera un poco.', cupo: c });
      let r;
      try { r = await analizar({ imagen: b.imagen, titulo, texto }); }
      catch (e) { console.error('aduana', e && e.message); return sendJson(res, 503, { error: 'ia', mensaje: 'La aduana no responde ahora. Prueba en un rato: no se ha gastado tu meme.' }); }
      if (!r.apto) return sendJson(res, 200, { ok: false, motivo: r.motivo, cupo: c });
      const path = `u/${u.id}/${randomUUID()}.${img.ext}`;
      await db.subirImagen(path, img.bytes, img.tipo);
      let m;
      try { m = await db.crearMeme({ user_id: u.id, titulo: r.ficha.nombre || titulo, texto, imagen: path, ficha: r.ficha, analisis: r.analisis }); }
      catch (e) { await db.borrarImagen(path); throw e; }
      const urls = await db.firmar([path]);
      return sendJson(res, 200, { ok: true, meme: aCarta(m, urls[path]), cupo: { ...c, usados: c.usados + 1, disponibles: c.disponibles - 1 } });
    }
    if (accion === 'uso' && req.method === 'POST') {
      if (limitedKey('memes-uso:' + u.id, 12)) return sendJson(res, 429, { error: 'limite' });
      const b = await readBody(req);
      const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(String).filter(x => /^[0-9a-f-]{36}$/i.test(x)))].slice(0, 12);
      const mios = new Map((await db.memesDe(u.id)).map(m => [m.id, m]));
      for (const id of ids) { const m = mios.get(id); if (m) await db.actualizarMeme(id, { jugadas: (m.jugadas | 0) + 1, victorias: (m.victorias | 0) + (b.gano ? 1 : 0) }); }
      return sendJson(res, 200, { ok: true });
    }
    if (accion === 'borrar' && req.method === 'POST') {
      // Al borrar la cuenta: imágenes del almacén y filas (las filas también caen solas con la cuenta)
      const ms = await db.memesDe(u.id);
      for (const m of ms) await db.borrarImagen(m.imagen);
      if (db.borrarMemes) await db.borrarMemes(u.id);
      return sendJson(res, 200, { ok: true, borrados: ms.length });
    }
    return sendJson(res, 405, { error: 'accion' });
  } catch (e) {
    console.error('memes', e && e.message);
    return sendJson(res, 500, { error: 'servidor', mensaje: 'Algo ha fallado guardando tu meme. Prueba otra vez.' });
  }
}
