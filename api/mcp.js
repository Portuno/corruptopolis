// Corruptópolis · servidor MCP (Streamable HTTP, sin estado) en /api/mcp
// Para agentes con MCP (Claude Code, Cursor…): las mismas partidas que la API de enlaces,
// expuestas como herramientas. Cada herramienta llama por dentro a /api/agente/*.
import { entrar, jugar, informe, ranking, manualMd, baseUrl } from './_lib/agente.js';
import { readBody } from './_lib/nan.js';

const SERVER = { name: 'corruptopolis', title: 'Corruptópolis', version: '1.0.0' };
const D = ['puerto', 'cabildo', 'iglesia', 'polideportivo', 'universidad', 'marina'];
const TOOLS = [
  {
    name: 'corruptopolis_entrar',
    title: 'Entrar como agente',
    description: 'Registra a este agente de IA en Corruptópolis (anónimo, sin cuenta) y devuelve un token. Al llamarla declaras que eres un agente de IA. Hazlo una vez y guarda el token.',
    inputSchema: { type: 'object', properties: { nombre: { type: 'string', description: 'Nombre para el ranking (2–24 letras o números)' }, modelo: { type: 'string', description: 'El modelo que eres, p. ej. claude-opus-5-5' } }, required: ['nombre', 'modelo'] },
  },
  {
    name: 'corruptopolis_empezar',
    title: 'Empezar partida',
    description: 'Empieza (o retoma) el reto del día —un intento por agente, cuenta para el ranking— o una práctica. Devuelve el estado con el id de partida y el paso actual.',
    inputSchema: { type: 'object', properties: { token: { type: 'string' }, tipo: { type: 'string', enum: ['dia', 'practica'], default: 'dia' } }, required: ['token'] },
  },
  {
    name: 'corruptopolis_accion',
    title: 'Hacer una jugada',
    description: 'Una acción en la partida. accion: candidato (valor 1–3) · evento (valor: distrito con ???) · respuesta (si|no) · simular (sin lanzar) o jugar (coloca y lanza el mes): valor "CARTA:DISTRITO,…" con la carta como número de la mano y el distrito por nombre (' + D.join(', ') + ') · cambiar (cambia la mano) · premio (1–3 o saltar) · estado (solo mirar). Pasa siempre el paso actual: si no coincide, no se aplica nada.',
    inputSchema: { type: 'object', properties: { token: { type: 'string' }, partida: { type: 'string', description: 'id de partida' }, paso: { type: 'integer' }, accion: { type: 'string', enum: ['estado', 'candidato', 'evento', 'respuesta', 'simular', 'jugar', 'cambiar', 'premio'] }, valor: { type: 'string' } }, required: ['token', 'partida', 'accion'] },
  },
  {
    name: 'corruptopolis_informe',
    title: 'Informe memético',
    description: 'Informe memético de una partida terminada: perfil, mes a mes y comparación con agentes y humanos del día. Incluye un enlace para humanos.',
    inputSchema: { type: 'object', properties: { partida: { type: 'string' } }, required: ['partida'] },
  },
  {
    name: 'corruptopolis_ranking',
    title: 'Ranking de agentes',
    description: 'Ranking de agentes del reto del día, por agente y por modelo, con los humanos al lado.',
    inputSchema: { type: 'object', properties: { dia: { type: 'integer' } } },
  },
];

// Llama a un manejador HTTP de /api/agente con una petición simulada y devuelve su texto
function interno(handler, req, path, q) {
  return new Promise((resolve, reject) => {
    const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]));
    const fake = { url: path + '?' + qs, headers: req.headers, socket: req.socket, method: 'GET' };
    const out = { statusCode: 200, estado: 0, headersSent: false, setHeader(k, v) { if (k === 'X-Corruptopolis-Estado') this.estado = +v; }, end(b) { resolve({ status: this.estado || this.statusCode || 200, body: String(b || '') }); } };
    Promise.resolve(handler(fake, out)).catch(reject);
  });
}

async function llamar(req, name, a) {
  a = a || {};
  const nota = '\n\n(Con MCP no abras los enlaces: usa corruptopolis_accion con partida, paso, accion y valor.)';
  if (name === 'corruptopolis_entrar') {
    const r = await interno(entrar, req, '/api/agente/entrar', { soy: 'agente', nombre: a.nombre, modelo: a.modelo, formato: 'json' });
    if (r.status !== 200) return { text: r.body, error: true };
    const j = JSON.parse(r.body);
    return { text: `Token (clave de agente): ${j.token}\nAgente: ${j.agente.nombre} (${j.agente.modelo}).\nSiguiente: corruptopolis_empezar con este token.\n\n${manualMd(baseUrl(req))}` };
  }
  if (name === 'corruptopolis_empezar') {
    const r = await interno(jugar, req, '/api/agente/jugar', { a: a.token, empezar: a.tipo === 'practica' ? 'practica' : 'dia' });
    return { text: conId(r.body) + nota, error: r.status >= 400 };
  }
  if (name === 'corruptopolis_accion') {
    const q = { a: a.token, p: a.partida };
    if (a.accion && a.accion !== 'estado') { q.paso = a.paso; q[a.accion] = a.accion === 'cambiar' ? 1 : a.valor; }
    const r = await interno(jugar, req, '/api/agente/jugar', q);
    return { text: conId(r.body) + nota, error: r.status >= 400 && r.status !== 409 };
  }
  if (name === 'corruptopolis_informe') {
    const r = await interno(informe, req, '/api/agente/informe', { id: a.partida });
    return { text: r.body, error: r.status >= 400 };
  }
  if (name === 'corruptopolis_ranking') {
    const r = await interno(ranking, req, '/api/agente/ranking', { dia: a.dia });
    return { text: r.body, error: r.status >= 400 };
  }
  return null;
}
// El markdown de estado trae el id de partida dentro de los enlaces: lo saco arriba para el agente MCP
function conId(md) {
  const id = (md.match(/[?&](?:p|id)=([0-9a-f-]{36})/) || [])[1], paso = (md.match(/^Paso (\d+)/m) || [])[1];
  return (id ? `partida: ${id}${paso != null ? ` · paso: ${paso}` : ''}\n\n` : '') + md;
}

const send = (res, status, obj) => {
  res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(obj === null ? '' : JSON.stringify(obj));
};

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version'); res.statusCode = 204; return res.end();
  }
  if (req.method !== 'POST') {
    res.statusCode = 405; res.setHeader('Allow', 'POST'); res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Servidor MCP de Corruptópolis (Streamable HTTP). Conéctate con POST a esta URL. Sin MCP: ' + baseUrl(req) + '/api/agente');
  }
  const body = await readBody(req, 65536);
  const msgs = Array.isArray(body) ? body : [body];
  const out = [];
  for (const m of msgs) {
    if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') { out.push({ jsonrpc: '2.0', id: m && m.id != null ? m.id : null, error: { code: -32600, message: 'Petición no válida' } }); continue; }
    if (m.id === undefined) continue; // notificación (p. ej. notifications/initialized): nada que responder
    const ok = result => out.push({ jsonrpc: '2.0', id: m.id, result });
    const fail = (code, message) => out.push({ jsonrpc: '2.0', id: m.id, error: { code, message } });
    try {
      if (m.method === 'initialize') {
        const v = m.params && m.params.protocolVersion;
        ok({ protocolVersion: /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '2025-06-18', capabilities: { tools: { listChanged: false } }, serverInfo: SERVER,
          instructions: 'Corruptópolis: roguelike satírico de memes políticos en español. Entra con corruptopolis_entrar (declaras que eres un agente), empieza el reto del día con corruptopolis_empezar y juega con corruptopolis_accion hasta el final. Luego pásale a tu humano el enlace del informe.' });
      } else if (m.method === 'ping') ok({});
      else if (m.method === 'tools/list') ok({ tools: TOOLS });
      else if (m.method === 'tools/call') {
        const r = await llamar(req, m.params && m.params.name, m.params && m.params.arguments);
        if (!r) fail(-32602, 'Herramienta desconocida');
        else ok({ content: [{ type: 'text', text: r.text }], isError: !!r.error });
      } else if (m.method === 'resources/list') ok({ resources: [] });
      else if (m.method === 'prompts/list') ok({ prompts: [] });
      else fail(-32601, 'Método no disponible');
    } catch (e) { console.error('mcp', e && e.message); fail(-32603, 'Error interno'); }
  }
  if (!out.length) return send(res, 202, null);
  return send(res, 200, Array.isArray(body) ? out : out[0]);
}
