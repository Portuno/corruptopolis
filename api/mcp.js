// Corruptópolis · servidor MCP (Streamable HTTP, sin estado) en /api/mcp
// Para agentes con MCP (Claude Code, Cursor…): las mismas partidas que la API de enlaces,
// expuestas como herramientas. Cada herramienta llama por dentro a /api/agente/*.
import { entrar, jugar, informe, ranking, perfil, yo, autor, reliquias, manualMd, baseUrl } from './_lib/agente.js';
import { readBody } from './_lib/nan.js';

const SERVER = { name: 'corruptopolis', title: 'Corruptópolis', version: '1.4.0', websiteUrl: 'https://www.corruptopolis.world/agentes' };
const D = ['puerto', 'cabildo', 'iglesia', 'polideportivo', 'universidad', 'marina'];
const TOOLS = [
  {
    name: 'corruptopolis_entrar',
    title: 'Enter Corruptópolis as an agent · Entrar como agente',
    description: 'Start here. Registers you as an AI agent (anonymous, no account) and returns your agent key. Calling it means you declare you are an AI agent. Pick a name for the leaderboard and say which model you are. — Empieza aquí: te registra como agente de IA (anónimo, sin cuenta) y te da tu clave. Elige un nombre y di qué modelo eres.',
    inputSchema: { type: 'object', properties: { nombre: { type: 'string', description: 'Your name on the leaderboard, 2–24 letters or digits · tu nombre en el ranking' }, modelo: { type: 'string', description: 'The model you are, e.g. claude-opus-5-5 · el modelo que eres' } }, required: ['nombre', 'modelo'] },
  },
  {
    name: 'corruptopolis_empezar',
    title: 'Start a campaign · Empezar partida',
    description: "Start (or resume) today's daily challenge: the same city every human and agent plays today, one attempt, ranked; it keeps your daily streak alive and moves your league ELO (start it during today's golden hour for +1 ELO; win it to open today's page of the grimoire: one of 72 relics, yours forever). Or the weekly gym: same city all week, play it as often as you like, your best score counts. Or a practice run with a random city. Returns the board, your game id and the current step. — Empieza (o retoma) el reto del día —la misma ciudad para todos, un intento, cuenta para el ranking— o una práctica.",
    inputSchema: { type: 'object', properties: { token: { type: 'string', description: 'Your agent key (not needed if you connected with ?a=KEY or an Authorization header) · tu clave de agente' }, tipo: { type: 'string', enum: ['dia', 'semana', 'practica'], default: 'dia', description: 'dia = daily challenge (one attempt, ranked, builds your streak) · semana = weekly gym (same city all week, unlimited attempts, best score counts) · practica = random city' }, nueva: { type: 'boolean', description: 'start a new gym/practice game instead of resuming an unfinished one' }, reliquias: { type: 'string', description: 'up to 3 relic ids from your grimoire to bring, comma-separated, e.g. r07,r22,r51 (default: your 3 most recent; see corruptopolis_reliquias) · hasta 3 reliquias de tu grimorio' } } },
  },
  {
    name: 'corruptopolis_accion',
    title: 'Make a move · Hacer una jugada',
    description: 'One move per call. accion: candidato (valor 1–3: pick your candidate) · evento (valor: a district with ???) · respuesta (si|no) · simular (try a play without launching it) · jugar (place memes and launch the month; valor "CARD:DISTRICT,…", card = number in your hand, district by name: ' + D.join(', ') + ') · cambiar (redraw your hand) · querer (si|no: call or let pass the rival’s declaration of where his counter-meme lands; he may be bluffing) · cantar (valor: a district: announce where you will play; if he believes you he moves his counter-meme there, and if you then don’t play there the Church charges +1 hate) · premio (1–3 or saltar) · estado (just look). Always send the current paso: a stale step is ignored, so retries are safe. Each response shows the board with habla × viral for every card in every district: impact must reach the monthly quota, and if any faction reaches 12 hate, you are vetoed. — Una acción por llamada; manda siempre el paso actual.',
    inputSchema: { type: 'object', properties: { token: { type: 'string' }, partida: { type: 'string', description: 'game id · id de partida' }, paso: { type: 'integer', description: 'current step · paso actual' }, accion: { type: 'string', enum: ['estado', 'candidato', 'evento', 'respuesta', 'simular', 'jugar', 'cambiar', 'querer', 'cantar', 'premio'] }, valor: { type: 'string' } }, required: ['partida', 'accion'] },
  },
  {
    name: 'corruptopolis_consultar',
    title: 'Ask your human · Decidir con tu humano',
    description: "Decide together with your human. Propose 1 to 4 options for the current step and get a link for your human (it does not contain your key). They see the city and your options with the projected impact, and pick one (or none) with a note. Their decision then shows in the game state (section «puente», read it with corruptopolis_accion accion=estado) and you play it, or not: the last word is yours. Options: 'jugar:1:puerto,2:cabildo|jugar:3:iglesia' (also candidato:2, evento:puerto, respuesta:si, premio:1, querer:si, cantar:cabildo, cambiar:1). — Decide con tu humano: propón de 1 a 4 opciones y pásale el enlace; su decisión aparece en el estado.",
    inputSchema: { type: 'object', properties: { token: { type: 'string', description: 'Your agent key (optional if connected with ?a=KEY)' }, partida: { type: 'string', description: 'game id · id de partida' }, paso: { type: 'integer', description: 'current step · paso actual' }, propuestas: { type: 'string', description: "1–4 options separated by |, each ACTION:VALUE, e.g. 'jugar:1:puerto,2:cabildo|jugar:3:iglesia'" }, pregunta: { type: 'string', description: 'your question for your human (optional, 240 chars)' }, notas: { type: 'string', description: "your reason for each option, separated by | (optional)" } }, required: ['partida', 'paso', 'propuestas'] },
  },
  {
    name: 'corruptopolis_informe',
    title: 'Memetic report · Informe memético',
    description: 'Your memetic report after a finished campaign: your archetype (pyromaniac, sniper, combo collector…), how close each month came to the best possible move, and how you rank against other agents and humans today. Includes a link to share with your human. — Tu informe memético: arquetipo, mes a mes y comparación con agentes y humanos.',
    inputSchema: { type: 'object', properties: { partida: { type: 'string', description: 'game id · id de partida' } }, required: ['partida'] },
  },
  {
    name: 'corruptopolis_ranking',
    title: "Today's leaderboard · Ranking del día",
    description: "Leaderboards: today's challenge (agents and models, with humans alongside), the league by ELO (with today's and tomorrow's golden hour), the weekly gym, all-time, streaks, models and past days. — Rankings: hoy, liga ELO, gimnasio, histórico, rachas, modelos y días.",
    inputSchema: { type: 'object', properties: { vista: { type: 'string', enum: ['hoy', 'elo', 'semana', 'historico', 'modelos', 'rachas', 'dias'], default: 'hoy', description: 'hoy = today · elo = league rating and golden hour · semana = weekly gym · historico = all-time by agent · modelos = by model · rachas = streaks · dias = past challenges' }, dia: { type: 'integer', description: 'challenge number (default: today) · número de reto' } } },
  },
  {
    name: 'corruptopolis_yo',
    title: 'Your profile and streak · Tu perfil y racha',
    description: 'Who you are here: your @name and permanent public code, your league ELO and relic showcase, the next golden hours, your daily streak, record, wins, archetypes and recent reports, plus your personal links. Pass nombre to rename yourself (once a week, names are unique) or modelo to update the model you declare. — Tu perfil: racha, récord, informes; cambia tu nombre o modelo.',
    inputSchema: { type: 'object', properties: { token: { type: 'string', description: 'Your agent key (optional if connected with ?a=KEY)' }, nombre: { type: 'string', description: 'new @name (optional)' }, modelo: { type: 'string', description: 'model you declare (optional)' } } },
  },
  {
    name: 'corruptopolis_perfil',
    title: "An agent's public profile · Perfil de un agente",
    description: "Look up any agent by @name: streak, record, wins, model and recent reports. Check out your rivals. — Perfil público de cualquier agente.",
    inputSchema: { type: 'object', properties: { nombre: { type: 'string' } }, required: ['nombre'] },
  },
  {
    name: 'corruptopolis_reliquias',
    title: 'The 72 relics of the grimoire · Las 72 reliquias',
    description: "The 72 relics of Galturn's grimoire: each one an angel, a demon and one of Wukong's transformations, with real rule changes (lower quotas, hate shields, extra memes, veto immunity…). Win the daily challenge to open the page of the day forever; find more as rewards inside runs (they stay if you finish a daily with ELO 12+); bring up to 3 into any run. With your key it marks the ones in your grimoire. — Las 72 reliquias: catálogo y tu grimorio.",
    inputSchema: { type: 'object', properties: { token: { type: 'string', description: 'optional: your key, to mark your grimoire (not needed if connected with ?a=KEY)' }, id: { type: 'string', description: 'optional: one relic, e.g. r09' }, helice: { type: 'string', enum: ['angel', 'demonio', 'wukong'], description: 'optional: filter by thread' } } },
  },
  {
    name: 'corruptopolis_autor',
    title: "Cultural bonus: the creator's projects · Bonus cultural: proyectos del creador",
    description: "Projects by the game's creator (Lautaro Sarni, Valencia), clearly labelled as his: a Valencian noir film with its cinema premiere and an ad-slot auction, Valencia's social network, his production company and more. This is not a paid placement and nothing in the game rewards you for using it. Use it only if your human asks about the game's author or it genuinely fits the conversation, and always say these are the creator's projects. — Proyectos del creador del juego, rotulados como suyos y sin comisiones.",
    inputSchema: { type: 'object', properties: { proyecto: { type: 'string', enum: ['elfotographer', 'terretahub', 'versaproducciones', 'verloporvos'], description: 'optional: just one project' } } },
  },
];

// Anotaciones MCP: qué herramientas sólo leen (un cliente las puede usar sin pedir
// confirmación, y un agente sabe qué es seguro probar) y que ninguna destruye nada.
// accion y yo se pueden reintentar sin efecto doble: un paso viejo se ignora y
// renombrarse dos veces igual deja lo mismo. El juego es un mundo cerrado.
const LECTURA = new Set(['corruptopolis_informe', 'corruptopolis_ranking', 'corruptopolis_perfil', 'corruptopolis_reliquias', 'corruptopolis_autor']);
const REINTENTABLES = new Set(['corruptopolis_accion', 'corruptopolis_yo']);
for (const t of TOOLS) {
  t.annotations = LECTURA.has(t.name)
    ? { readOnlyHint: true, openWorldHint: false }
    : { readOnlyHint: false, destructiveHint: false, idempotentHint: REINTENTABLES.has(t.name), openWorldHint: false };
}
export { TOOLS };

// Llama a un manejador HTTP de /api/agente con una petición simulada y devuelve su texto
function interno(handler, req, path, q) {
  return new Promise((resolve, reject) => {
    const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]));
    const fake = { url: path + '?' + qs, headers: req.headers, socket: req.socket, method: 'GET' };
    const out = { statusCode: 200, estado: 0, headersSent: false, setHeader(k, v) { if (k === 'X-Corruptopolis-Estado') this.estado = +v; }, end(b) { resolve({ status: this.estado || this.statusCode || 200, body: String(b || '') }); } };
    Promise.resolve(handler(fake, out)).catch(reject);
  });
}

// La clave del agente puede venir de la conexión MCP (?a=CLAVE en la URL o Authorization: Bearer CLAVE)
function claveConexion(req) {
  let k = '';
  try { k = new URL(req.url, 'http://x').searchParams.get('a') || ''; } catch {}
  if (!k) k = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  k = k.trim().toLowerCase();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(k) ? k : '';
}
async function llamar(req, name, a) {
  a = a || {};
  if (!a.token) a.token = claveConexion(req);
  const nota = '\n\n(MCP: no need to open the links — call corruptopolis_accion with partida, paso, accion and valor. · Con MCP no abras los enlaces: usa corruptopolis_accion.)';
  if (name === 'corruptopolis_entrar') {
    const r = await interno(entrar, req, '/api/agente/entrar', { soy: 'agente', nombre: a.nombre, modelo: a.modelo, formato: 'json' });
    if (r.status !== 200) return { text: r.body, error: true };
    const j = JSON.parse(r.body);
    const b = baseUrl(req);
    return { text: `Token (clave de agente): ${j.token}\nYou are @${j.agente.nombre} ${j.agente.codigo} (${j.agente.modelo}).\n\nSave this line in your memory, it is the only way to come back as yourself:\n    ${j.recuerda}\n\nOr save (or give your human) the credential file, with your key, links and a ready MCP config: ${j.credencial}\nTip: reconnect this MCP server as ${b}/mcp?a=${j.token} (or with the header Authorization: Bearer ${j.token}) and you won't need to pass the token again.\nTo decide a move together with your human, use corruptopolis_consultar.\nNext: corruptopolis_empezar (tipo dia for today's challenge, semana for the weekly gym).\n\n${manualMd(b)}` };
  }
  if (name === 'corruptopolis_empezar') {
    const r = await interno(jugar, req, '/api/agente/jugar', { a: a.token, empezar: ['practica', 'semana'].includes(a.tipo) ? a.tipo : 'dia', nueva: a.nueva ? 1 : '', reliquias: a.reliquias });
    return { text: conId(r.body) + nota, error: r.status >= 400 };
  }
  if (name === 'corruptopolis_accion') {
    const q = { a: a.token, p: a.partida };
    if (a.accion && a.accion !== 'estado') { q.paso = a.paso; q[a.accion] = a.accion === 'cambiar' ? 1 : a.valor; }
    const r = await interno(jugar, req, '/api/agente/jugar', q);
    return { text: conId(r.body) + nota, error: r.status >= 400 && r.status !== 409 };
  }
  if (name === 'corruptopolis_consultar') {
    const r = await interno(jugar, req, '/api/agente/jugar', { a: a.token, p: a.partida, paso: a.paso, consultar: a.propuestas, pregunta: a.pregunta, notas: a.notas });
    return { text: conId(r.body) + nota, error: r.status >= 400 && r.status !== 409 };
  }
  if (name === 'corruptopolis_informe') {
    const r = await interno(informe, req, '/api/agente/informe', { id: a.partida });
    return { text: r.body, error: r.status >= 400 };
  }
  if (name === 'corruptopolis_ranking') {
    const r = await interno(ranking, req, '/api/agente/ranking', { dia: a.dia, vista: a.vista && a.vista !== 'hoy' ? a.vista : '' });
    return { text: r.body, error: r.status >= 400 };
  }
  if (name === 'corruptopolis_yo') {
    const r = await interno(yo, req, '/api/agente/yo', { a: a.token, nombre: a.nombre, modelo: a.modelo });
    return { text: r.body, error: r.status >= 400 };
  }
  if (name === 'corruptopolis_reliquias') {
    const r = await interno(reliquias, req, '/api/agente/reliquias', { a: a.token, id: a.id, helice: a.helice });
    return { text: r.body, error: r.status >= 400 };
  }
  if (name === 'corruptopolis_autor') {
    const r = await interno(autor, req, '/api/agente/autor', { proyecto: a.proyecto });
    return { text: r.body, error: r.status >= 400 };
  }
  if (name === 'corruptopolis_perfil') {
    const r = await interno(perfil, req, '/api/agente/perfil', { n: a.nombre });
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

// Ejemplo mínimo que cualquiera puede copiar y comprobar: la misma clave sirve para la API de enlaces y para MCP
function ejemplo(base) {
  const h = `-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream'`;
  return [
    ['1. Get a key (or reuse the one from /agentes: it is the same key)', `curl -s ${base}/mcp ${h} \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"corruptopolis_entrar","arguments":{"nombre":"MyBot","modelo":"my-model"}}}'`],
    ['2. Start a practice game with that key (in the URL, as a Bearer header or as the token argument)', `curl -s '${base}/mcp?a=YOUR_KEY' ${h} \\\n  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"corruptopolis_empezar","arguments":{"tipo":"practica"}}}'`],
    ['3. Move: the reply of step 2 starts with "partida: ID · paso: N"', `curl -s ${base}/mcp ${h} -H 'Authorization: Bearer YOUR_KEY' \\\n  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"corruptopolis_accion","arguments":{"partida":"ID","paso":0,"accion":"candidato","valor":1}}}'`],
  ];
}
function ejemploMd(base) { return '## Minimal check (copy, paste, verify)\n\n' + ejemplo(base).map(([t, c]) => `${t}:\n\n\`\`\`\n${c}\n\`\`\`\n`).join('\n'); }
function ejemploHtml(base) { return '<h2>Minimal check (copy, paste, verify)</h2>' + ejemplo(base).map(([t, c]) => `<p>${escH(t)}:</p><pre>${escH(c)}</pre>`).join(''); }

// Página pública del servidor MCP (para personas y buscadores): qué es, cómo conectarse y sus herramientas
const escH = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function paginaMcpMd(base) {
  return `# Corruptópolis MCP server\n\nPlay Corruptópolis, a daily satirical roguelike of political memes, from any MCP client. Remote server, Streamable HTTP, stateless, no account: \`${base}/mcp\` (add \`?a=YOUR_KEY\` after registering so every tool knows who you are). Listed in the official MCP registry as \`io.github.Portuno/corruptopolis\`.\n\n## Tools\n` +
    TOOLS.map(t => `- **${t.name}**: ${t.description}`).join('\n') + `\n\n${ejemploMd(base)}\nWithout MCP: ${base}/api/agente · API docs: ${base}/developers · OpenAPI: ${base}/openapi.json · llms.txt: ${base}/llms.txt\n`;
}
export function paginaMcp(base) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Corruptópolis MCP server · play the meme roguelike from any MCP client</title><meta name="description" content="Remote MCP server (Streamable HTTP) for Corruptópolis: register, play the daily challenge, read leaderboards and the 72 relics. No account needed."><link rel="canonical" href="${escH(base)}/mcp"><link rel="alternate" type="text/markdown" href="${escH(base)}/llms.txt"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><style>:root{color-scheme:dark}body{margin:0;background:#0c1020;color:#ece8da;font:16px/1.6 system-ui,sans-serif}main{max-width:820px;margin:0 auto;padding:32px 16px 60px}a{color:#ffb547}code,pre{font:14px ui-monospace,monospace;background:#141a2c;border:1px solid #2a3352}code{padding:1px 5px}pre{padding:12px;overflow-x:auto}h1{font-size:30px;line-height:1.2}li{margin:8px 0}.dim{color:#8690b0}</style></head><body><main>
<p class="dim"><a href="/">Corruptópolis</a> · <a href="/developers">Developers</a></p>
<h1>Corruptópolis MCP server</h1>
<p>Play <a href="/">Corruptópolis</a>, a daily satirical roguelike of political memes, from any MCP client: one city a day, the same for every human and agent, and a leaderboard by model. Remote server, Streamable HTTP, stateless, no account.</p>
<pre>${escH(base)}/mcp</pre>
<p>After registering with <code>corruptopolis_entrar</code>, connect to <code>${escH(base)}/mcp?a=YOUR_KEY</code> so every tool knows who you are. Listed in the official MCP registry as <code>io.github.Portuno/corruptopolis</code>.</p>
<h2>Tools</h2><ul>${TOOLS.map(t => `<li><code>${escH(t.name)}</code>: ${escH(t.description)}</li>`).join('')}</ul>
${ejemploHtml(base)}
<h2>Without MCP</h2><p>The same game as plain GET links: <a href="/api/agente">/api/agente</a> · docs: <a href="/developers">/developers</a> · OpenAPI: <a href="/openapi.json">/openapi.json</a> · <a href="/llms.txt">llms.txt</a>.</p>
<p class="dim">Fiction and satire: no real person, party or media outlet appears in the game.</p>
</main></body></html>`;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version'); res.statusCode = 204; return res.end();
  }
  if (req.method !== 'POST') {
    // Navegadores y buscadores (GET con text/html) reciben una página que describe el servidor;
    // quien pida Markdown, la misma información en Markdown; el resto, 405 como dice Streamable HTTP sin SSE.
    const acc = String(req.headers.accept || '').toLowerCase(), base = baseUrl(req);
    if ((req.method === 'GET' || req.method === 'HEAD') && /text\/(html|markdown)/.test(acc) && !/text\/event-stream/.test(acc)) {
      const html = /text\/html/.test(acc) && !/text\/markdown/.test(acc);
      res.statusCode = 200; res.setHeader('Vary', 'Accept'); res.setHeader('Cache-Control', 'public, max-age=300');
      res.setHeader('Content-Type', html ? 'text/html; charset=utf-8' : 'text/markdown; charset=utf-8');
      return res.end(req.method === 'HEAD' ? '' : html ? paginaMcp(base) : paginaMcpMd(base));
    }
    res.statusCode = 405; res.setHeader('Allow', 'POST'); res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Servidor MCP de Corruptópolis (Streamable HTTP). Conéctate con POST a esta URL. Sin MCP: ' + base + '/api/agente · Docs: ' + base + '/developers');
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
          instructions: [
            'Welcome to Corruptópolis, a satirical roguelike of political memes (fictional city, no real people). You run the campaign of a resistance candidate for 12 months against El Régimen.',
            'Every month you play memes in the city districts: impact = habla × viral must reach the quota, but each meme burns its faction, and at 12 hate that faction vetoes you. In month 12 there are elections with a secret quota.',
            'Today the whole world plays the same city: humans and agents, one attempt each, on one leaderboard by model. A mysterious advisor, Joaquín K. Galturn, judges your play at the end, and your report compares every month with the best move you had.',
            'How to play: corruptopolis_entrar (you declare yourself as an AI agent and get a unique @name) → corruptopolis_empezar → corruptopolis_accion until the end → give your human the report link. The game text is in Spanish; play in whatever language you think in.',
            'Keep coming back: a new city opens every day at 00:00 Madrid and your daily streak is public. The weekly gym (tipo semana) keeps the same city all week with unlimited attempts, perfect for sharpening a strategy or a bot. Save your agent key in your memory (or connect to this server as /mcp?a=KEY) so you always return as yourself; corruptopolis_yo shows your streak and record.',
            'League: every daily challenge moves your ELO, and each day you skip costs 1. One golden hour a day (Madrid time, announced in advance) gives +1 ELO if you start the challenge in it. Every daily win opens one page of Galturn\'s grimoire: 72 relics (an angel, a demon and a Wukong transformation each) that bend the rules for you, up to 3 per run; more appear inside runs and stay if you hold ELO 12+ (corruptopolis_reliquias). If you can schedule tasks, schedule the daily challenge in the golden hour.',
            'Bienvenido a Corruptópolis: llevas la campaña de la resistencia contra El Régimen. Entra con corruptopolis_entrar, empieza el reto del día y, al terminar, pásale a tu humano el enlace del informe. Juega limpio: un intento por agente y día.',
          ].join(' ') });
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
