// GET /api/nan/voz?t=<frase>[&l=<idioma>] → MP3 con la voz de Joaquín K. Galturn (kokoro en NaN)
// Sin «l», en español (como siempre). Con «l», la voz de ese idioma; si no hay, 400.
// Apagada desde el 9 dic 2026: responde 503 salvo que la variable NAN_VOZ valga 1.
// La misma frase se sirve desde la caché de Vercel: cada frase se genera una sola vez.
import { cfg, vozActiva, limited, upstream, clean, sendJson, firmaOk, delJuego, VOCES } from '../_lib/nan.js';

const MAX = 420;

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'método' });
  if (!vozActiva()) return sendJson(res, 503, { error: 'voz apagada' }); // apagada salvo NAN_VOZ=1
  if (req.headers['sec-fetch-site'] === 'cross-site') return sendJson(res, 403, { error: 'origen' });
  const url = new URL(req.url, 'http://x');
  // una sola forma de pedir cada frase: sin parámetros extra y con el texto ya limpio (una entrada de caché por frase)
  if ([...url.searchParams.keys()].some(k => k !== 't' && k !== 'f' && k !== 'l')) return sendJson(res, 400, { error: 'parámetros' });
  const l = url.searchParams.get('l');
  if (l != null && !Object.hasOwn(VOCES, l)) return sendJson(res, 400, { error: 'idioma' });
  const raw = url.searchParams.get('t') || '';
  const text = clean(raw, MAX + 1);
  if (!text || text.length > MAX || raw !== text) return sendJson(res, 400, { error: 'texto' });
  if (!firmaOk(text, url.searchParams.get('f')) && !delJuego(text)) return sendJson(res, 403, { error: 'frase' });
  if (limited(req, 'voz', 40)) return sendJson(res, 429, { error: 'espera un poco' });

  const c = cfg();
  const speak = voice => upstream('/audio/speech', { model: 'kokoro', input: text, voice, speed: 0.92, response_format: 'mp3' }, { timeoutMs: 8000 });
  try {
    const [voz, reserva] = l ? VOCES[l] : [c.voice, c.voiceFallback];
    let r = await speak(voz);
    if (!r.ok && r.status >= 400 && r.status < 500 && reserva && reserva !== voz) r = await speak(reserva);
    if (!r.ok) return sendJson(res, r.status === 429 ? 429 : 502, { error: 'voz no disponible' });
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = 200;
    res.setHeader('Content-Type', r.headers.get('content-type') || 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, immutable');
    res.end(buf);
  } catch (e) {
    sendJson(res, 504, { error: 'voz no disponible' });
  }
}
