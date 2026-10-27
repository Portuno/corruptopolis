// POST /api/nan/texto  { tipo, ctx } → { texto }
// El navegador solo manda datos de la partida; las instrucciones al modelo están aquí,
// cerradas, para que nadie pueda usar el juego como chat gratis con la clave.
import { cfg, ready, limited, upstream, clean, num, sendJson, readBody, firma } from '../_lib/nan.js';

const PERSONA = [
  'Eres Joaquín K. Galturn, una figura misteriosa que guía desde las sombras al MCC (el que lleva los memes) de una campaña en Corruptópolis, una ciudad ficticia y satírica gobernada por El Régimen.',
  'Hablas en español de España, tuteas, frases cortas, tono de cine negro político: irónico, seco, un punto críptico. Nunca explicas quién eres ni qué significa la K.',
  'Reglas: es sátira y ficción; jamás nombres a personas, partidos o medios reales; nada de odio a colectivos; si hay una palabrota, censúrala con asteriscos; sin emojis, sin hashtags, sin comillas alrededor de la respuesta.',
].join(' ');

const TIPOS = {
  // Comentario de Galturn al final de una partida libre
  final(ctx) {
    const c = {
      veredicto: clean(ctx.verdict, 60), candidato: clean(ctx.cand, 60), partido: clean(ctx.partido, 80),
      rival: clean(ctx.jefe, 60), meses: num(ctx.meses, 0, 12), puntos: num(ctx.puntos, 0, 1e8),
      odioMax: num(ctx.odioMax, 0, 30), gano: !!ctx.gano, pidioPerdon: !!ctx.purpura,
      memes: (Array.isArray(ctx.memes) ? ctx.memes : []).slice(0, 3).map(m => clean(m, 40)),
    };
    return {
      user: `Acaba una partida. Datos: ${JSON.stringify(c)}. Dale al MCC un comentario de una o dos frases (máximo 200 caracteres) sobre cómo ha ido: si ganó, sin regalarle nada; si perdió, una lección concreta para la próxima. Puedes mencionar un meme o al rival. Si pidió perdón, insinúa sin explicarlo que en esta ciudad disculparse se paga.`,
      max: 230,
    };
  },
  // Titular de la portada de diario entre meses
  titular(ctx) {
    const c = {
      mes: clean(ctx.mes, 20), candidato: clean(ctx.cand, 60), habla: num(ctx.habla, 0, 1e7), cuota: num(ctx.cuota, 0, 1e7),
      distritoCaliente: clean(ctx.distrito, 30), odio: num(ctx.odio, 0, 30), filtracion: clean(ctx.leak, 140), diario: clean(ctx.diario, 40),
    };
    return {
      user: `Escribe la portada del diario «${c.diario || 'de madrugada'}» de este mes de campaña. Datos: ${JSON.stringify(c)}. Formato exacto, una sola línea: TITULAR | SUBTÍTULO. Titular de máximo 60 caracteres, con gancho de prensa sensacionalista; subtítulo de máximo 100. No firmes como Galturn.`,
      max: 170,
    };
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'método' });
  if (!ready()) return sendJson(res, 503, { error: 'sin texto' });
  if (limited(req, 'texto', 12)) return sendJson(res, 429, { error: 'espera un poco' });
  const body = await readBody(req);
  const tipo = body && typeof body.tipo === 'string' && Object.hasOwn(TIPOS, body.tipo) ? TIPOS[body.tipo] : null;
  if (!tipo) return sendJson(res, 400, { error: 'tipo' });
  const p = tipo((body && typeof body.ctx === 'object' && body.ctx) || {});
  try {
    const r = await upstream('/chat/completions', {
      model: cfg().textModel,
      messages: [{ role: 'system', content: PERSONA }, { role: 'user', content: p.user }],
      max_tokens: 220, temperature: 0.9,
    }, { timeoutMs: 12000 });
    if (!r.ok) return sendJson(res, r.status === 429 ? 429 : 502, { error: 'texto no disponible' });
    const j = await r.json();
    let t = (j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
    // fuera razonamientos y negritas de markdown; se respetan los asteriscos de las palabrotas censuradas
    t = t.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/(^|\s)\*\*([^*]+)\*\*(?=[\s.,;:!?]|$)/g, '$1$2').replace(/[#`]/g, '').trim();
    t = clean(t.replace(/^["«“']+|["»”']+$/g, ''), p.max);
    if (!t) return sendJson(res, 502, { error: 'texto vacío' });
    sendJson(res, 200, { texto: t, firma: firma(t) }); // la firma deja que la voz lo lea
  } catch (e) {
    sendJson(res, 504, { error: 'texto no disponible' });
  }
}
