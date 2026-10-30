// Corruptópolis · medición: recibe lotes de eventos del juego (navigator.sendBeacon) y los guarda.
// POST /api/medir  { s: sesión al azar, c: contexto, e: [{ t: tipo, d: datos }] }
// Sin identificar a nadie: no hay id de jugador ni se guarda la IP. Ver supabase/005.
import { almacen } from './_lib/almacen.js';
import { readBody, limited } from './_lib/nan.js';

const TIPOS = new Set(['visita', 'pantalla', 'partida_inicio', 'mes_fin', 'evento', 'premio', 'partida_fin', 'reintentar', 'compartir',
  'formacion_paso', 'formacion_fin', 'formacion_salir', 'cuenta', 'meme_subido', 'meme_rechazado', 'agentes', 'proyecto']);
const corto = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);

// Solo números, booleanos y textos cortos, a un nivel de profundidad
function limpio(o, max = 16) {
  const out = {};
  if (!o || typeof o !== 'object') return out;
  for (const [k, v] of Object.entries(o).slice(0, max)) {
    const key = corto(k, 24).replace(/[^A-Za-z0-9_]/g, '');
    if (!key) continue;
    if (typeof v === 'number' && Number.isFinite(v)) out[key] = Math.round(v * 100) / 100;
    else if (typeof v === 'boolean') out[key] = v;
    else if (typeof v === 'string') out[key] = corto(v, 60);
  }
  return out;
}

export default async function handler(req, res) {
  res.statusCode = 204; res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  const db = almacen();
  if (!db || limited(req, 'medir', 120)) return res.end();
  try {
    const b = await readBody(req, 32768);
    const sesion = corto(b.s, 40).replace(/[^A-Za-z0-9_-]/g, '');
    if (!sesion || !Array.isArray(b.e)) return res.end();
    const ctx = limpio(b.c, 12);
    const rows = b.e.slice(0, 40).filter(x => x && TIPOS.has(x.t)).map(x => ({ sesion, tipo: x.t, datos: limpio(x.d), ctx }));
    if (rows.length) await db.guardarEventos(rows);
  } catch (e) { console.error('medir', e && e.message); }
  res.end();
}
