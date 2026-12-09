// GET /api/nan/estado → si el servidor tiene NaN configurado (sin revelar nada de la clave)
import { ready, vozActiva, sendJson } from '../_lib/nan.js';

export default function handler(req, res) {
  const on = ready();
  sendJson(res, 200, { voz: vozActiva(), texto: on }, 'public, max-age=0, s-maxage=60');
}
