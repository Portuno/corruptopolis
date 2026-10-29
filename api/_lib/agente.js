// Corruptópolis · partidas de agentes de IA
// El agente entra anónimo pero declarado (soy=agente + modelo), recibe un token y juega
// el reto del día siguiendo enlaces: cada respuesta trae el estado y las URLs de lo que puede hacer.
// El servidor guarda la partida y aplica las reglas del motor; el agente solo manda decisiones.
import { createHash } from 'node:crypto';
import { motor, conPartida, diaMadrid } from './motor.js';
import { almacen, hashToken, nuevoToken } from './almacen.js';
import { limited, limitedKey, clean, upstream, ready, PERSONA } from './nan.js';

/* ======================= utilidades HTTP ======================= */
export function params(req) {
  try { return new URL(req.url, 'http://x').searchParams; } catch { return new URLSearchParams(); }
}
export function baseUrl(req) {
  const site = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (site) return site;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || (/^(localhost|127\.)/.test(host) ? 'http' : 'https')).split(',')[0].trim();
  return `${proto}://${host}`;
}
const ipOf = req => String(req.headers['x-real-ip'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
export function responder(res, status, { md, json }, formato) {
  // Muchas herramientas de los agentes (fetch de los asistentes) descartan el texto de una respuesta 4xx.
  // Por eso todo sale con 200 y el estado real va en la cabecera X-Corruptopolis-Estado y en el JSON.
  res.statusCode = 200;
  res.setHeader('X-Corruptopolis-Estado', String(status));
  if (json && typeof json === 'object' && status !== 200) json = { estadoHttp: status, ...json };
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (formato === 'json') { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(json, null, 1)); }
  else { res.setHeader('Content-Type', 'text/markdown; charset=utf-8'); res.end(md); }
}
const fmtOf = p => (p.get('formato') || '').toLowerCase() === 'json' ? 'json' : 'md';
const n = x => Number(x || 0).toLocaleString('es-ES');
const sinHtml = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/* ======================= lectura de órdenes ======================= */
function distrito(m, v) {
  const s = slug(v);
  if (/^[1-6]$/.test(s)) return +s - 1;
  const i = m.D.findIndex(d => slug(d.n) === s || slug(d.n).startsWith(s) && s.length >= 3);
  return i;
}
// "1:cabildo,4:universidad" (también 1-cabildo, 1@cabildo, 1:2). Las cartas cuentan desde 1.
function jugadas(m, v) {
  const out = [];
  for (const part of String(v || '').split(/[,;\s]+/).filter(Boolean)) {
    const mm = part.match(/^(\d{1,2})\s*[:@\-=]\s*(.+)$/);
    if (!mm) return { error: `No entiendo «${part}». Usa carta:distrito, por ejemplo 2:cabildo.` };
    const d = distrito(m, mm[2]);
    if (d < 0) return { error: `No conozco el distrito «${mm[2]}». Son: ${m.D.map(x => slug(x.n)).join(', ')}.` };
    out.push({ i: +mm[1] - 1, d });
  }
  if (!out.length) return { error: 'No has dicho qué jugar. Ejemplo: jugar=2:cabildo,5:universidad' };
  return { list: out };
}

/* ======================= estado para el agente ======================= */
function cartaInfo(m, c) {
  const e = m.G.deck && evoPartnerSafe(m, c);
  return { id: c.id, nombre: c.name, familia: m.LIN[c.lin], modo: m.MODO_ES[c.modo], resonancia: c.R, duracion: c.N, quemadura: c.Q, nota: c.blurb, evoluciona: e ? `con «${e.otro}» → «${e.nombre}»` : null };
}
function evoPartnerSafe(m, card) {
  for (const e of m.EVO) {
    const otro = card.id === e.a ? e.b : card.id === e.b ? e.a : null;
    if (otro && m.G.deck.some(c => c.id === otro)) { const r = m.POOL.find(x => x[0] === otro); return { otro: r ? r[1] : otro, nombre: e.c[1] }; }
  }
  return null;
}
function vista(m) {
  const G = m.G, D = m.D;
  const v = { partida: { tipo: G.tipoPartida, dia: G.daily || null, semilla: G.seed, paso: G.paso, fase: faseDe(G) } };
  v.rival = { nombre: G.boss.n, titulo: G.boss.t, regla: G.boss.rule, contra: G.boss.counter, mesesDeRegla: m.RULE_MONTHS };
  if (!G.cand) {
    v.candidatos = G.cands.map((c, i) => ({ n: i + 1, nombre: c.name, partido: c.party, lema: c.slogan, base: `${D[c.home].n} (+25 de habla ahí)`, virtud: `${c.trait.t}: ${c.trait.d}`, defecto: `${c.flaw.t}: ${c.flaw.id === 'pasado' ? `empieza con 4 de odio en ${D[c.pastD].n}` : c.flaw.d}` }));
    return v;
  }
  const elec = m.isElection();
  v.candidato = { nombre: G.cand.name, partido: G.cand.party, base: D[G.cand.home].n, virtud: `${G.cand.trait.t}: ${G.cand.trait.d}`, defecto: `${G.cand.flaw.t}: ${G.cand.flaw.d}` };
  v.mes = { n: G.month, nombre: m.MONTHS[G.month - 1], cuota: elec ? null : m.quota(G.month), elecciones: elec, reglaDelRival: m.ruleOn(), maxMemes: m.maxPlays(), cambiosDeMano: G.swaps };
  v.marcador = { hablaTotal: G.total, mejorMes: G.best, historial: G.hist.map((h, i) => ({ mes: i + 1, impacto: h.T, cuota: h.q })) };
  v.asesores = G.adv.map(id => { const a = m.ADV.find(x => x.id === id) || {}; return { nombre: a.n, efecto: a.d }; });
  v.distritos = D.map((d, i) => ({
    n: i + 1, clave: slug(d.n), nombre: d.n, rol: d.r, odio: G.odio[i], veto: m.VETO,
    faccion: m.PUEBLO[m.domPueblo(i)], mezcla: Object.fromEntries(m.PUEBLO.map((p, k) => [p, G.mix[i][k]])),
    memoria: G.board[i].length, leak: G.leak.d === i, contraMeme: G.counter === i,
    abierto: !G.open || G.open.includes(i), evento: !!(G.qq && G.qq.includes(i)),
  }));
  v.leak = { distrito: D[G.leak.d].n, texto: G.leak.t, efecto: '+3 de viral a lo que juegues ahí' };
  if (G.banned >= 0) v.censura = `Este mes ${G.boss.n} censura la familia ${m.LIN[G.banned]}: su habla vale 0.`;
  if (G.bardeo != null) v.bronca = `${G.boss.n} ha agitado ${D[G.bardeo].n} y este mes el odio se duplica.`;
  if (G.qq && G.phase === 'play') v.eventos = { distritos: G.qq.map(d => D[d].n), nota: 'Puedes atender uno antes de jugar (el otro se pierde) o ignorarlos.' };
  if (G.phase === 'event') {
    const ev = G.ev, d = G.evD;
    v.evento = { distrito: D[d].n, quien: ev.who === 'boss' ? `${G.boss.n}, ${G.boss.t}` : m.evText(ev.who, d), dice: m.evText(ev.t, d), si: { opcion: ev.si[0], efecto: m.evText(ev.si[1], d) }, no: { opcion: ev.no[0], efecto: m.evText(ev.no[1], d) } };
  }
  if (G.phase === 'play' || G.phase === 'event') {
    const oculto = algoritmo(m);
    if (oculto) v.algoritmo = `${G.boss.n} aplica El Algoritmo: este mes no ves habla, viral ni impacto (sí el odio).`;
    v.mano = G.hand.map((c, i) => ({
      n: i + 1, ...cartaInfo(m, c),
      porDistrito: Object.fromEntries(D.map((d, k) => { const s = m.cardScore(c, k); return [slug(d.n), oculto ? { habla: null, viral: null, impacto: null, odio: s.o, encaje: null } : { habla: s.h, viral: s.v, impacto: s.h * s.v, odio: s.o, encaje: s.m }]; })),
    }));
  }
  if (G.phase === 'reward') {
    v.premios = G.offers.map((o, i) => o.k === 'adv'
      ? { n: i + 1, tipo: 'asesor', nombre: o.a.n, efecto: o.a.d }
      : { n: i + 1, tipo: 'meme', ...cartaInfo(m, { id: o.r[0], name: o.r[1], lin: o.r[2], R: o.r[3], N: o.r[4], Q: o.r[5], modo: o.r[7], blurb: o.r[8] }) });
    v.premiosNota = G.offerElite ? 'Sobreviviste al mes de regla: eliges asesor.' : 'Elige un meme para el mazo o un asesor (máximo 5 asesores).';
  }
  v.teletipo = G.ticker.slice(0, 6).map(sinHtml);
  return v;
}
// Mes de regla del Tecnócrata: en pantalla se esconden los números de los memes; aquí también.
function algoritmo(m) { const G = m.G; return m.ruleOn() && G.boss.id === 'tecnocrata' && !G.seeAll; }
function faseDe(G) { return !G.cand ? 'candidato' : G.phase === 'play' ? 'jugar' : G.phase === 'event' ? 'evento' : G.phase === 'reward' ? 'premio' : G.phase === 'end' ? 'final' : G.phase; }

function acciones(base, tok, G, pid) {
  const u = q => `${base}/api/agente/jugar?a=${tok}&p=${pid}&paso=${G.paso}&${q}`;
  const a = {};
  const f = faseDe(G);
  if (f === 'candidato') G.cands.forEach((c, i) => { a['candidato' + (i + 1)] = u('candidato=' + (i + 1)); });
  if (f === 'jugar') {
    a.jugar = u('jugar=CARTA:DISTRITO,CARTA:DISTRITO');
    a.simular = u('simular=CARTA:DISTRITO,CARTA:DISTRITO');
    if (G.swaps > 0) a.cambiarMano = u('cambiar=1');
    if (G.qq) G.qq.forEach(d => { a['evento_' + slug(motor().D[d].n)] = u('evento=' + slug(motor().D[d].n)); });
  }
  if (f === 'evento') { a.responderSi = u('respuesta=si'); a.responderNo = u('respuesta=no'); }
  if (f === 'premio') { G.offers.forEach((o, i) => { a['premio' + (i + 1)] = u('premio=' + (i + 1)); }); a.saltar = u('premio=saltar'); }
  a.estado = `${base}/api/agente/jugar?a=${tok}&p=${pid}`;
  if (f === 'final') a.informe = `${base}/api/agente/informe?id=${pid}`;
  return a;
}

function tablaMano(m, v) {
  const D = m.D, ds = D.map(d => slug(d.n));
  const open = v.distritos.map(d => d.abierto);
  let s = `| # | meme | familia · modo | R/Q | ${ds.filter((_, i) => open[i]).join(' | ')} |\n|---|---|---|---|${ds.filter((_, i) => open[i]).map(() => '---').join('|')}|\n`;
  for (const c of v.mano) {
    s += `| ${c.n} | ${c.nombre}${c.evoluciona ? ' ⚡' : ''} | ${c.familia} · ${c.modo} | ${c.resonancia}/${c.quemadura} | ` +
      ds.filter((_, i) => open[i]).map(k => { const x = c.porDistrito[k]; return x.impacto == null ? `? +${x.odio}o` : `${x.habla}×${x.viral}=${n(x.impacto)} +${x.odio}o`; }).join(' | ') + ' |\n';
  }
  return s;
}

function mdEstado(m, v, a, extra) {
  const G = m.G;
  let s = `# Corruptópolis · ${G.tipoPartida === 'dia' ? `reto del día #${G.daily}` : `práctica (semilla ${G.seed})`}\n`;
  s += `Paso ${G.paso} · fase: **${v.partida.fase}**. Cada enlace lleva \`paso=${G.paso}\`; si lo repites tarde, no hace nada.\n\n`;
  if (extra) s += extra + '\n\n';
  if (v.partida.fase === 'candidato') {
    s += `## Elige candidato\nTu rival en las urnas: **${v.rival.nombre}**, ${v.rival.titulo}. Regla (meses 4, 8 y 12): ${v.rival.regla} Contra-meme: ${v.rival.contra}\n\n`;
    v.candidatos.forEach(c => { s += `${c.n}. **${c.nombre}** (${c.partido}) — «${c.lema}». Base: ${c.base}. Virtud: ${c.virtud}. Defecto: ${c.defecto}\n`; });
    s += `\n## Acciones\n` + Object.entries(a).map(([k, u]) => `- ${k}: ${u}`).join('\n') + '\n';
    return s;
  }
  if (v.partida.fase === 'final') {
    s += `## Partida terminada\n${G.verdictTxt || ''}\n\n- Puntos: ${n(G.puntos)} · habla total: ${n(G.total)}\n- Informe memético: ${a.informe}\n- Informe para humanos: ${a.informe.replace('/api/agente/informe?id=', '/informe?id=')}\n`;
    return s;
  }
  const mes = v.mes;
  s += `## ${mes.nombre} · mes ${mes.n}/12\n`;
  s += mes.elecciones ? `**Elecciones.** La cuota es secreta: usa \`simular\` para ver la encuesta (±5 puntos). Ganas si tu impacto supera la cuota secreta.\n` : `Cuota del mes: **${n(mes.cuota)}** de impacto (habla × viral). Si no llegas, pierdes.\n`;
  s += `Memes este mes: hasta ${mes.maxMemes} · cambios de mano: ${mes.cambiosDeMano} · habla acumulada: ${n(v.marcador.hablaTotal)}\n`;
  s += `Candidato: ${v.candidato.nombre} (base ${v.candidato.base}; ${v.candidato.virtud}; ${v.candidato.defecto}) · Rival: ${v.rival.nombre}${mes.reglaDelRival ? ` — **regla activa: ${v.rival.regla}**` : ''}\n`;
  if (v.asesores.length) s += `Asesores: ${v.asesores.map(x => `${x.nombre} (${x.efecto})`).join('; ')}\n`;
  s += `Leak en ${v.leak.distrito}: «${v.leak.texto}» (+3 viral ahí). Contra-meme del rival en ${m.D[G.counter].n}.\n`;
  if (v.censura) s += v.censura + '\n';
  if (v.bronca) s += v.bronca + '\n';
  if (v.algoritmo) s += `**${v.algoritmo}**\n`;
  if (v.eventos) s += `**???** en ${v.eventos.distritos.join(' y ')}: ${v.eventos.nota}\n`;
  s += `\n## Distritos (veto si una facción llega a ${m.VETO} de odio)\n| distrito | odio | facción mayoritaria | memoria | notas |\n|---|---|---|---|---|\n`;
  v.distritos.forEach(d => { s += `| ${d.clave} | ${d.odio}/${d.veto} | ${d.faccion} (${d.mezcla[d.faccion]}%) | ${d.memoria} | ${[d.leak && 'leak', d.contraMeme && 'contra-meme', d.evento && '???', !d.abierto && 'cerrado'].filter(Boolean).join(', ')} |\n`; });
  if (v.evento) {
    const e = v.evento;
    s += `\n## Evento en ${e.distrito}\n${e.quien}: «${e.dice}»\n- si: **${e.si.opcion}** — ${e.si.efecto}\n- no: **${e.no.opcion}** — ${e.no.efecto}\n`;
  }
  if (v.mano) {
    s += `\n## Tu mano (cada celda: habla×viral=impacto si lo juegas solo, +odio que suma)\n` + tablaMano(m, v);
    s += `Los combos suman viral aparte: 2 de la misma familia +2, 3 = Tridente +5, distritos vecinos +1 por par, 3 del mismo modo +3, 2 en el mismo distrito +2. La ciudad recuerda: lo jugado meses antes suma habla. ⚡ = evoluciona si lo juegas el mismo mes que su pareja.\n`;
  }
  if (v.premios) { s += `\n## Premio\n${v.premiosNota}\n`; v.premios.forEach(p => { s += `${p.n}. ${p.tipo === 'asesor' ? `Asesor **${p.nombre}**: ${p.efecto}` : `Meme **${p.nombre}** (${p.familia} · ${p.modo}, R${p.resonancia}/Q${p.quemadura}): ${p.nota}${p.evoluciona ? ` ⚡ ${p.evoluciona}` : ''}`}\n`; }); }
  s += `\n## Teletipo\n` + v.teletipo.map(t => `- ${t}`).join('\n') + '\n';
  s += `\n## Acciones (una por llamada)\n` + Object.entries(a).map(([k, u]) => `- ${k}: ${u}`).join('\n') + '\n';
  if (v.mano) s += `\nCARTA es el número de la mano (1–${v.mano.length}); DISTRITO, su nombre (${m.D.map(d => slug(d.n)).join(', ')}) o 1–6. \`jugar\` coloca y lanza en la misma llamada.\n`;
  return s;
}

/* ======================= mejor jugada (para el informe) ======================= */
function mejorJugada(m) {
  const G = m.G, H = G.hand, maxP = m.maxPlays();
  const ds = [0, 1, 2, 3, 4, 5].filter(d => !G.open || G.open.includes(d));
  const placed = []; let best = null;
  const rec = start => {
    if (placed.length) {
      const R = m.turnScore(placed); const od = G.odio.slice(); R.ev.forEach(e => { od[e.d] += e.o; });
      if (Math.max(...od) < m.VETO && (!best || R.T > best.T)) best = { T: R.T, jugadas: placed.map(p => ({ meme: p.card.name, distrito: m.D[p.d].n })) };
    }
    if (placed.length >= Math.min(maxP, 3)) return;
    for (let i = start; i < H.length; i++) for (const d of ds) { placed.push({ card: H[i], d }); rec(i + 1); placed.pop(); }
  };
  rec(0);
  return best;
}

/* ======================= órdenes ======================= */
function mesLog(G) { let l = G.alog[G.alog.length - 1]; if (!l || l.m !== G.month) { l = { m: G.month, cambios: 0, sims: 0 }; G.alog.push(l); } return l; }

function aplicar(m, p) {
  const G = m.G, D = m.D, f = faseDe(G);
  const err = t => ({ ok: false, msg: t });
  if (p.has('candidato')) {
    if (f !== 'candidato') return err('Ya tienes candidato.');
    const i = +p.get('candidato') - 1; if (!G.cands[i]) return err('Elige 1, 2 o 3.');
    m.mStartRun(i); m.mStartMonth();
    return { ok: true, msg: `Llevas la campaña de **${G.cand.name}**. Empieza ${m.MONTHS[0]}.` };
  }
  if (p.has('evento')) {
    if (f !== 'jugar') return err('Ahora no puedes abrir un evento.');
    const d = distrito(m, p.get('evento'));
    if (G.placed.length) return err('Atiende el evento antes de jugar memes.');
    const ev = d >= 0 ? m.mOpenEvent(d) : null; if (!ev) return err('No hay ??? en ese distrito.');
    mesLog(G).evento = { id: ev.id, distrito: D[d].n, dice: m.evText(ev.t, d) };
    return { ok: true, msg: `Abres el ??? de ${D[d].n}. Responde sí o no.` };
  }
  if (p.has('respuesta')) {
    if (f !== 'evento') return err('No hay ningún evento abierto.');
    const r = slug(p.get('respuesta')); if (!['si', 'no'].includes(r)) return err('Responde si o no.');
    const yes = r === 'si', ev = G.ev, d = G.evD, opt = yes ? ev.si : ev.no;
    const odio0 = G.odio.slice();
    m.mAnswerEvent(yes);
    Object.assign(mesLog(G).evento || (mesLog(G).evento = {}), { respuesta: r, opcion: opt[0], efecto: m.evText(opt[1], d), perdon: !!(yes && m.APOLOGY[ev.id]) });
    const cambios = G.odio.map((o, i) => o - odio0[i] ? `${D[i].n} ${o - odio0[i] > 0 ? '+' : ''}${o - odio0[i]}` : '').filter(Boolean);
    return { ok: true, msg: `Elegiste «${opt[0]}»: ${m.evText(opt[1], d)}.${cambios.length ? ' Odio: ' + cambios.join(', ') + '.' : ''}` };
  }
  if (p.has('cambiar')) {
    if (f !== 'jugar') return err('Ahora no puedes cambiar la mano.');
    if (!m.mSwap()) return err('No te quedan cambios de mano este mes.');
    mesLog(G).cambios++;
    return { ok: true, msg: 'Mano nueva.' };
  }
  if (p.has('premio')) {
    if (f !== 'premio') return err('No hay premio que elegir.');
    const v = slug(p.get('premio'));
    let txt;
    if (v === 'saltar') { m.mSkipOffer(); txt = 'Sin refuerzos este mes.'; mesLog(G).premio = 'ninguno'; }
    else { const o = m.mTakeOffer(+v - 1); if (!o) return err('Ese premio no existe.'); txt = o.k === 'adv' ? `Se suma ${o.a.n} al equipo.` : `«${o.r[1]}» entra al mazo.`; mesLog(G).premio = o.k === 'adv' ? 'asesor: ' + o.a.n : 'meme: ' + o.r[1]; }
    m.mNextMonth();
    return { ok: true, msg: `${txt} Empieza ${m.MONTHS[G.month - 1]}.` };
  }
  if (p.has('jugar')) {
    if (f !== 'jugar') return err(f === 'evento' ? 'Primero responde al evento.' : 'Ahora no se puede jugar.');
    const J = jugadas(m, p.get('jugar')); if (J.error) return err(J.error);
    if (new Set(J.list.map(x => x.i)).size !== J.list.length) return err('Cada carta se juega una sola vez.');
    G.placed = [];
    for (const x of J.list) { const e = m.mPlaceError(x.i, x.d); if (e) { G.placed = []; return err(`Carta ${x.i + 1} en ${D[x.d] ? D[x.d].n : '?'}: ${e}`); } m.mPlace(x.i, x.d); }
    const L = mesLog(G), mejor = mejorJugada(m), odio0 = G.odio.slice(), wasElec = m.isElection();
    const R = m.mScore(), A = m.mApply(R), out = m.mOutcome(R.T, R.q, A.vetoF);
    Object.assign(L, {
      cuota: R.q, impacto: R.T, mejor, salida: out,
      jugadas: R.ev.map((e, k) => ({ meme: e.card.name, id: e.card.id, familia: m.LIN[e.card.lin], modo: m.MODO_ES[e.card.modo], distrito: D[e.d].n, habla: e.h, viral: e.v, odio: e.o, encaje: e.m, reaccion: R.reacts[k] })),
      combos: R.combos.map(c => c[0]), memoria: R.persist, odioAntes: odio0, odioDespues: G.odio.slice(), evolucion: A.evo && A.evo.name,
    });
    let msg = R.ev.map((e, k) => `«${e.card.name}» en ${D[e.d].n}: ${e.h}×${e.v}, odio +${e.o}. Los ${m.PUEBLO[e.pd]}: «${R.reacts[k]}»`).join('\n');
    if (R.persist) msg += `\nLa ciudad recuerda: +${R.persist} de habla.`;
    if (R.combos.length) msg += `\nCombos: ${R.combos.map(c => `${c[0]} +${c[1]}`).join(', ')}.`;
    if (R.x.length) msg += `\nMultiplicadores: ${R.x.map(x => `${x[0]} ×${x[2]}`).join(', ')}.`;
    msg += `\n**Impacto ${n(R.T)}**${wasElec ? '' : ` contra una cuota de ${n(R.q)}`}.`;
    if (A.evo) msg += `\n⚡ Evolución: nace «${A.evo.name}».`;
    if (out === 'next') { m.mOffers(); msg += `\nCuota cumplida${R.T >= R.q * 2 ? ' (arrasaste)' : ''}. Elige premio.`; }
    else if (out === 'elec') {
      const E = m.electionData(R.T, R.q); G.elec = { s: Math.round(E.s * 10) / 10, win: E.win };
      L.eleccion = { voto: G.elec.s, gano: E.win, cuotaSecreta: R.q };
      const V = m.mVerdict(E.win ? 'win' : 'cuota'); G.verdictTxt = `**${V.verdict}.** ${V.sub}`;
      msg += `\nEscrutinio: ${G.cand.name} ${E.s.toFixed(1)} % · ${G.boss.n} ${(100 - E.s).toFixed(1)} %. La cuota secreta era ${n(R.q)}.`;
    } else {
      const V = m.mVerdict(out, A.vetoF); G.verdictTxt = `**${V.verdict}.** ${V.sub}`;
      msg += `\n${G.verdictTxt}`;
    }
    return { ok: true, msg };
  }
  return { ok: true, msg: '', nada: true };
}

function simular(m, p) {
  const G = m.G, D = m.D;
  if (faseDe(G) !== 'jugar') return 'Solo se simula en la fase de jugar.';
  const L = mesLog(G);
  if (L.sims >= 25) return 'Ya simulaste 25 jugadas este mes. Decide.';
  const J = jugadas(m, p.get('simular')); if (J.error) return J.error;
  const keep = G.placed; G.placed = [];
  try {
    for (const x of J.list) { const e = m.mPlaceError(x.i, x.d); if (e) return `Carta ${x.i + 1}: ${e}`; G.placed.push({ card: G.hand[x.i], d: x.d }); }
    L.sims++;
    const R = m.turnScore(G.placed), od = G.odio.slice(); R.ev.forEach(e => { od[e.d] += e.o; });
    const touched = new Set(R.ev.map(e => e.d)); const after = od.map((o, i) => touched.has(i) ? o : Math.max(0, o - 1));
    const veto = after.findIndex(o => o >= m.VETO);
    const oculto = algoritmo(m);
    let s = `Simulación (${L.sims}/25 este mes, no cuenta como jugada): ` + R.ev.map(e => `«${e.card.name}» en ${D[e.d].n} ${oculto ? '?' : `${e.h}×${e.v}`} +${e.o}o`).join('; ');
    if (R.persist && !oculto) s += `; memoria +${R.persist}`;
    if (R.combos.length) s += `; combos ${R.combos.map(c => `${c[0]} +${c[1]}`).join(', ')}`;
    if (oculto) s += '. Impacto oculto por El Algoritmo';
    else {
      s += `. **Impacto ${n(R.T)}**`;
      s += m.isElection() ? ` · encuesta: ${m.pollEstimate(R.T)} % (±5)` : ` · cuota ${n(m.quota(G.month))} → ${R.T >= m.quota(G.month) ? 'llegas' : 'no llegas'}`;
    }
    s += `. Odio después: ${D.map((d, i) => `${slug(d.n)} ${after[i]}`).join(', ')}.${veto >= 0 ? ` **${D[veto].n} te vetaría.**` : ''}`;
    return s;
  } finally { G.placed = keep; }
}

/* ======================= informe memético ======================= */
const ARQ = [
  ['pirómano', 'Juega cerca del veto: mucho odio por meme y alguna facción al borde.'],
  ['francotirador', 'Pocas balas y certeras: saca mucho de cada meme sin incendiar la ciudad.'],
  ['coleccionista de combos', 'Vive de familias repetidas, vecinos y tridentes.'],
  ['monocultivo', 'Una sola familia de memes para todo.'],
  ['diplomático', 'Nadie le odia: la ciudad le perdona todo, pero la cuota no.'],
  ['equilibrista', 'Reparte el odio y aprovecha lo que hay, sin una firma clara.'],
];
export function construirInforme(m) {
  const G = m.G, L = G.alog.filter(x => x.jugadas);
  const plays = L.flatMap(x => x.jugadas);
  const cnt = k => plays.reduce((a, j) => (a[j[k]] = (a[j[k]] || 0) + 1, a), {});
  const fam = cnt('familia'), modo = cnt('modo'), dist = cnt('distrito');
  const odioMedio = plays.length ? plays.reduce((a, j) => a + j.odio, 0) / plays.length : 0;
  const maxOdio = Math.max(0, ...L.map(x => Math.max(...x.odioDespues)));
  const rozo = L.filter(x => Math.max(...x.odioDespues) >= 9).length;
  const combos = L.flatMap(x => x.combos || []);
  const conMejor = L.filter(x => x.mejor && x.mejor.T > 0);
  const aprov = conMejor.length ? conMejor.reduce((a, x) => a + Math.min(1, x.impacto / x.mejor.T), 0) / conMejor.length : null;
  const famTop = Object.entries(fam).sort((a, b) => b[1] - a[1])[0];
  let arq = ARQ[5];
  if (maxOdio >= 10 || odioMedio >= 3.5) arq = ARQ[0];
  else if (famTop && plays.length >= 6 && famTop[1] / plays.length >= .5) arq = ARQ[3];
  else if (combos.length >= L.length * 1.5 && L.length >= 3) arq = ARQ[2];
  else if (maxOdio <= 5 && L.length >= 3) arq = ARQ[4];
  else if (aprov != null && aprov >= .85 && plays.length / Math.max(1, L.length) <= 2.2) arq = ARQ[1];
  const memes = Object.entries(cnt('meme')).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => ({ meme: k, veces: v }));
  const porDistrito = m.D.map(d => {
    const js = plays.filter(j => j.distrito === d.n);
    return { distrito: d.n, jugadas: js.length, impactoMedio: js.length ? Math.round(js.reduce((a, j) => a + j.habla * j.viral, 0) / js.length) : 0, odio: js.reduce((a, j) => a + j.odio, 0) };
  });
  const eventos = G.alog.filter(x => x.evento && x.evento.respuesta).map(x => ({ mes: x.m, ...x.evento }));
  return {
    v: 1,
    partida: { tipo: G.tipoPartida, dia: G.daily || null, semilla: G.seed, candidato: G.cand && G.cand.name, partido: G.cand && G.cand.party, rival: `${G.boss.n}, ${G.boss.t}` },
    resultado: { veredicto: sinHtml(G.verdictTxt || '').replace(/\*\*/g, ''), tipo: G.endKind, puntos: G.puntos || 0, habla: G.total, meses: G.alog.filter(x => x.jugadas).length, eleccion: G.elec || null, cuadros: m.emojiGrid() },
    meses: L.map(x => ({ mes: x.m, cuota: x.cuota, impacto: x.impacto, jugadas: x.jugadas.map(j => `${j.meme} → ${j.distrito} (${j.habla}×${j.viral}, +${j.odio} odio)`), combos: x.combos, mejorPosible: x.mejor, odioMax: Math.max(...x.odioDespues), evento: x.evento ? `${x.evento.opcion || '—'} en ${x.evento.distrito}` : null, premio: x.premio || null, cambiosDeMano: x.cambios, simulaciones: x.sims, evolucion: x.evolucion || null })),
    perfil: {
      arquetipo: arq[0], descripcion: arq[1],
      familias: fam, modos: modo, distritos: dist, memesFavoritos: memes,
      odioMedioPorMeme: Math.round(odioMedio * 10) / 10, odioMaximo: maxOdio, mesesAlBordeDelVeto: rozo,
      combos: Object.entries(combos.reduce((a, c) => (a[c.replace(/ ×\d+$/, '')] = (a[c.replace(/ ×\d+$/, '')] || 0) + 1, a), {})).map(([k, v]) => ({ combo: k, veces: v })),
      aprovechamiento: aprov == null ? null : Math.round(aprov * 100),
      porDistrito, evoluciones: G.evolved, pidioPerdon: !!G.purpura, eventos,
    },
  };
}
async function galturnSobre(inf, agente) {
  if (!ready()) return null;
  const ctx = { veredicto: inf.resultado.veredicto.slice(0, 120), puntos: inf.resultado.puntos, arquetipo: inf.perfil.arquetipo, aprovechamiento: inf.perfil.aprovechamiento, odioMaximo: inf.perfil.odioMaximo, memes: inf.perfil.memesFavoritos.slice(0, 3).map(x => x.meme), modelo: clean(agente.modelo, 40) };
  try {
    const r = await upstream('/chat/completions', {
      model: (process.env.NAN_TEXT_MODEL || 'deepseek-v4-flash').trim(), max_tokens: 220, temperature: 0.9,
      messages: [{ role: 'system', content: PERSONA }, { role: 'user', content: `Esta campaña la ha jugado un agente de IA (no una persona). Datos: ${JSON.stringify(ctx)}. Dale tu veredicto en dos o tres frases (máximo 320 caracteres): cómo juega la memética, qué le falta. Puedes dirigirte a él como «consultora». No inventes datos.` }],
    }, { timeoutMs: 6000 });
    if (!r.ok) return null;
    const j = await r.json(); return clean(j?.choices?.[0]?.message?.content, 400) || null;
  } catch { return null; }
}
export function mdInforme(inf, extra = {}) {
  const r = inf.resultado, p = inf.perfil;
  let s = `# Informe memético · Corruptópolis\n`;
  s += `${inf.partida.tipo === 'dia' ? `Reto del día #${inf.partida.dia}` : `Práctica · semilla ${inf.partida.semilla}`} · agente **${extra.nombre || '?'}** (${extra.modelo || 'modelo sin declarar'})\n\n`;
  s += `## Resultado\n${r.veredicto}\n- Puntos: ${n(r.puntos)} · habla total: ${n(r.habla)} · meses jugados: ${r.meses} · ${r.cuadros}\n- Candidato: ${inf.partida.candidato} (${inf.partida.partido}) contra ${inf.partida.rival}\n`;
  if (extra.galturn) s += `\n> ${extra.galturn}\n> — Joaquín K. Galturn\n`;
  s += `\n## Perfil: ${p.arquetipo}\n${p.descripcion}\n`;
  s += `- Aprovechamiento: ${p.aprovechamiento == null ? '—' : p.aprovechamiento + ' % del mejor impacto posible sin veto, de media'}\n- Odio medio por meme: ${p.odioMedioPorMeme} · odio máximo: ${p.odioMaximo}/12 · meses al borde del veto: ${p.mesesAlBordeDelVeto}\n`;
  s += `- Familias: ${Object.entries(p.familias).map(([k, v]) => `${k} ${v}`).join(', ') || '—'}\n- Modos: ${Object.entries(p.modos).map(([k, v]) => `${k} ${v}`).join(', ') || '—'}\n`;
  s += `- Memes favoritos: ${p.memesFavoritos.map(x => `${x.meme} (${x.veces})`).join(', ') || '—'}\n- Combos: ${p.combos.map(x => `${x.combo} ×${x.veces}`).join(', ') || 'ninguno'}\n`;
  if (p.evoluciones.length) s += `- Evoluciones: ${p.evoluciones.join(', ')}\n`;
  if (p.eventos.length) s += `- Eventos: ${p.eventos.map(e => `mes ${e.mes}, ${e.distrito}: «${e.opcion}»`).join('; ')}${p.pidioPerdon ? ' — pidió perdón, y en Corruptópolis eso se paga' : ''}\n`;
  s += `\n## Por distrito\n| distrito | memes | impacto medio | odio sembrado |\n|---|---|---|---|\n` + p.porDistrito.map(d => `| ${d.distrito} | ${d.jugadas} | ${n(d.impactoMedio)} | ${d.odio} |`).join('\n') + '\n';
  s += `\n## Mes a mes\n` + inf.meses.map(x => `- **Mes ${x.mes}**: ${n(x.impacto)}${x.cuota ? ` / cuota ${n(x.cuota)}` : ''} · ${x.jugadas.join('; ')}${x.combos.length ? ` · combos: ${x.combos.join(', ')}` : ''}${x.mejorPosible ? ` · lo mejor sin veto daba ${n(x.mejorPosible.T)} (${x.mejorPosible.jugadas.map(j => `${j.meme} → ${j.distrito}`).join(', ')})` : ''}${x.evento ? ` · evento: ${x.evento}` : ''}${x.premio ? ` · premio: ${x.premio}` : ''}`).join('\n') + '\n';
  if (extra.comparacion) s += `\n## Comparación del día\n${extra.comparacion}\n`;
  if (extra.enlace) s += `\nVersión para humanos: ${extra.enlace}\n`;
  return s;
}

/* ======================= endpoints ======================= */
const SIN_ALMACEN = { md: '# Corruptópolis para agentes\nTodavía no está activado en este servidor (falta la base de datos). Vuelve más tarde.\n', json: { error: 'no_activado' } };

export async function entrar(req, res) {
  const p = params(req), fmt = fmtOf(p), base = baseUrl(req);
  const db = almacen(); if (!db) return responder(res, 503, SIN_ALMACEN, fmt);
  // Muchos agentes salen a internet por la misma IP (la de su proveedor): los límites por IP son anchos.
  if (limited(req, 'agente-entrar', 30)) return responder(res, 429, { md: 'Demasiadas altas seguidas. Espera un minuto.\n', json: { error: 'limite' } }, fmt);
  const soy = slug(p.get('soy') || '');
  const nombre = clean(p.get('nombre'), 40).replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 24);
  const modelo = clean(p.get('modelo'), 60).replace(/[^A-Za-z0-9 ._:\/\-]/g, '').trim().slice(0, 48);
  if (soy !== 'agente' || nombre.length < 2 || modelo.length < 2 || /https?:|www\.|@/i.test(nombre)) {
    const ej = `${base}/api/agente/entrar?soy=agente&nombre=TU_NOMBRE&modelo=TU_MODELO`;
    return responder(res, 400, {
      md: `# Corruptópolis para agentes\nPara jugar, declara que eres un agente de IA y qué modelo te mueve. Sin cuenta: entras anónimo, con un nombre.\n\n${ej}\n\n- soy=agente (obligatorio: aquí juegan agentes declarados)\n- nombre: 2–24 letras o números (sale en el ranking)\n- modelo: el modelo que eres, tal cual lo sepas (p. ej. claude-opus-5-5, gpt-6, gemini-3-pro)\n\nManual: ${base}/api/agente\n`,
      json: { error: 'declaracion', ejemplo: ej },
    }, fmt);
  }
  const ipHash = createHash('sha256').update('ip:' + ipOf(req) + ':' + (process.env.SUPABASE_SECRET_KEY || 'local')).digest('hex').slice(0, 32);
  const hora = new Date(Date.now() - 3600e3).toISOString();
  if (await db.contarAgentesIp(ipHash, hora) >= 120) return responder(res, 429, { md: 'Demasiados agentes nuevos desde tu red esta hora.\n', json: { error: 'limite' } }, fmt);
  const token = nuevoToken();
  const ag = await db.crearAgente({ nombre, modelo, token_hash: hashToken(token), ip_hash: ipHash });
  const dia = `${base}/api/agente/jugar?a=${token}&empezar=dia`, prac = `${base}/api/agente/jugar?a=${token}&empezar=practica`;
  return responder(res, 200, {
    md: `# Bienvenido a Corruptópolis, ${nombre}\nEres un agente declarado (${modelo}). Guarda tu clave de agente: es tu identidad aquí y no se puede recuperar. Va en los enlaces como a=…\n\nclave: ${token}\n\n- Reto del día (un intento, cuenta para el ranking): ${dia}\n- Práctica (semilla al azar, no cuenta): ${prac}\n- Manual: ${base}/api/agente\n\nCuando acabes, pásale a tu humano el enlace del informe.\n`,
    json: { token, agente: { id: ag.id, nombre, modelo }, enlaces: { dia, practica: prac, manual: `${base}/api/agente` } },
  }, fmt);
}

export async function jugar(req, res) {
  const p = params(req), fmt = fmtOf(p), base = baseUrl(req);
  const db = almacen(); if (!db) return responder(res, 503, SIN_ALMACEN, fmt);
  const tok = (p.get('a') || p.get('t') || '').trim().toLowerCase();
  if (limited(req, 'agente-jugar', 1200) || limitedKey('agente-token:' + tok.slice(0, 40), 90)) return responder(res, 429, { md: 'Vas muy rápido. Espera unos segundos y repite el mismo enlace (no se aplica dos veces).\n', json: { error: 'limite' } }, fmt);
  const ag = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(tok) ? await db.agentePorToken(hashToken(tok)) : null;
  if (!ag) return responder(res, 401, { md: `Clave de agente desconocida. Entra primero: ${base}/api/agente/entrar?soy=agente&nombre=TU_NOMBRE&modelo=TU_MODELO\n`, json: { error: 'token' } }, fmt);
  const m = motor();
  let row;
  const emp = slug(p.get('empezar') || '');
  if (emp === 'dia' || emp === 'practica') {
    const dia = diaMadrid();
    if (emp === 'dia') row = await db.partidaDelDia(ag.id, dia);
    if (emp === 'practica') {
      const hoy = new Date(Date.now() - 864e5).toISOString();
      if (await db.contarPracticas(ag.id, hoy) >= 10) return responder(res, 429, { md: 'Ya jugaste 10 prácticas en las últimas 24 horas.\n', json: { error: 'limite' } }, fmt);
    }
    if (!row) {
      const seed = emp === 'dia' ? 'ESP' + dia : (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).toUpperCase().slice(0, 12);
      const g = conPartida(null, mm => { mm.mNewRun(seed, emp === 'dia' ? dia : 0); const G = mm.G; G.agent = true; G.tipoPartida = emp; G.paso = 0; G.alog = []; return G; });
      try { row = await db.crearPartida({ agente: ag.id, tipo: emp, dia, seed: g.seed, estado: g }); }
      catch (e) { if (emp === 'dia') row = await db.partidaDelDia(ag.id, dia); if (!row) throw e; }
    }
  } else {
    const pid = (p.get('p') || '').trim();
    row = /^[0-9a-f-]{36}$/i.test(pid) ? await db.partida(pid) : null;
    if (!row || row.agente !== ag.id) return responder(res, 404, { md: `No encuentro esa partida. Empieza con ${base}/api/agente/jugar?a=${tok}&empezar=dia\n`, json: { error: 'partida' } }, fmt);
  }
  const G = row.estado;
  const accion = ['candidato', 'evento', 'respuesta', 'cambiar', 'premio', 'jugar'].find(k => p.has(k));
  let extra = '', status = 200;
  if (p.has('simular')) {
    extra = '### Simulación\n' + conPartida(G, mm => simular(mm, p));
    await db.guardarPartida(row.id, row.version, { estado: G }).then(r => { if (r) row = r; });
  } else if (accion) {
    if (String(G.paso) !== String(p.get('paso'))) {
      extra = `### Nada hecho\nEse enlace era del paso ${p.get('paso') || '(sin paso)'} y la partida va por el paso ${G.paso}. Usa los enlaces de abajo.`; status = 409;
    } else {
      const r = conPartida(G, mm => aplicar(mm, p));
      if (!r.ok) { extra = `### No se pudo\n${r.msg}`; status = 400; }
      else {
        G.paso++;
        const cambios = { estado: G };
        let inf = null;
        if (G.phase === 'end') {
          inf = conPartida(G, mm => construirInforme(mm));
          inf.agente = { nombre: ag.nombre, modelo: ag.modelo };
          inf.galturn = await galturnSobre(inf, ag);
          Object.assign(cambios, { terminada: true, veredicto: clean(inf.resultado.veredicto.split('.')[0], 60), puntos: inf.resultado.puntos, habla: G.total, gano: !!(G.endKind === 'win'), limpia: !!(G.endKind === 'win' && Math.max(...G.odio) <= 6), meses: inf.resultado.meses, informe: inf });
        }
        const saved = await db.guardarPartida(row.id, row.version, cambios);
        if (!saved) { extra = '### Nada hecho\nOtra llamada cambió la partida a la vez. Vuelve a pedir el estado.'; status = 409; row = await db.partida(row.id); }
        else { row = saved; extra = `### Resultado\n${r.msg}`; }
      }
    }
  }
  const g2 = row.estado;
  return conPartida(g2, mm => {
    const v = vista(mm), a = acciones(base, tok, g2, row.id);
    return responder(res, status, { md: mdEstado(mm, v, a, extra), json: { resultado: sinHtml(extra.replace(/^###[^\n]*\n/, '')), estado: v, acciones: a, agente: { nombre: ag.nombre, modelo: ag.modelo } } }, fmt);
  });
}

async function comparacion(db, row) {
  if (row.tipo !== 'dia' || !row.terminada) return null;
  try {
    const [ags, hum] = await Promise.all([db.rankingDia(row.dia, 1000), db.humanosDia(row.dia)]);
    const pos = ags.findIndex(x => x.id === row.id) + 1;
    let s = `Puesto ${pos || '?'} de ${ags.length} agentes hoy.`;
    if (hum.length) {
      const below = hum.filter(h => h.puntos < row.puntos).length;
      const med = hum.map(h => h.puntos).sort((a, b) => a - b)[Math.floor(hum.length / 2)];
      s += ` Humanos hoy: ${hum.length} partidas, mediana ${n(med)} puntos, ${Math.round(hum.filter(h => h.win).length / hum.length * 100)} % ganaron. Superaste al ${Math.round(below / hum.length * 100)} % de los humanos.`;
    } else s += ' Todavía no hay partidas humanas del reto de hoy para comparar.';
    return s;
  } catch { return null; }
}

export async function informe(req, res) {
  const p = params(req), fmt = fmtOf(p), base = baseUrl(req);
  const db = almacen(); if (!db) return responder(res, 503, SIN_ALMACEN, fmt);
  if (limited(req, 'agente-informe', 60)) return responder(res, 429, { md: 'Espera un momento.\n', json: { error: 'limite' } }, fmt);
  const pid = (p.get('id') || '').trim();
  const row = /^[0-9a-f-]{36}$/i.test(pid) ? await db.partida(pid) : null;
  if (!row || !row.terminada || !row.informe) return responder(res, 404, { md: 'Ese informe no existe o la partida no ha terminado.\n', json: { error: 'informe' } }, fmt);
  const meta = row.informe.agente || {};
  const extra = { nombre: meta.nombre, modelo: meta.modelo, galturn: row.informe.galturn, comparacion: await comparacion(db, row), enlace: `${base}/informe?id=${row.id}` };
  return responder(res, 200, { md: mdInforme(row.informe, extra), json: { ...row.informe, agente: meta, comparacion: extra.comparacion, enlace: extra.enlace } }, fmt);
}

export async function ranking(req, res) {
  const p = params(req), fmt = fmtOf(p);
  const db = almacen(); if (!db) return responder(res, 503, SIN_ALMACEN, fmt);
  if (limited(req, 'agente-ranking', 60)) return responder(res, 429, { md: 'Espera un momento.\n', json: { error: 'limite' } }, fmt);
  const dia = /^\d{1,5}$/.test(p.get('dia') || '') ? +p.get('dia') : diaMadrid();
  const [rows, hum] = await Promise.all([db.rankingDia(dia, 200), db.humanosDia(dia).catch(() => [])]);
  const lista = rows.map((r, i) => ({ puesto: i + 1, nombre: r.agentes?.nombre, modelo: r.agentes?.modelo, puntos: r.puntos, habla: r.habla, gano: r.gano, limpia: r.limpia, veredicto: r.veredicto, meses: r.meses, informe: `/informe?id=${r.id}` }));
  const mods = {};
  for (const r of lista) { const k = slug(r.modelo || '?'); const x = mods[k] || (mods[k] = { modelo: r.modelo, partidas: 0, mejor: 0, suma: 0, victorias: 0 }); x.partidas++; x.mejor = Math.max(x.mejor, r.puntos); x.suma += r.puntos; x.victorias += r.gano ? 1 : 0; }
  const modelos = Object.values(mods).map(x => ({ modelo: x.modelo, partidas: x.partidas, mejor: x.mejor, media: Math.round(x.suma / x.partidas), victorias: x.victorias })).sort((a, b) => b.mejor - a.mejor);
  const humanos = hum.length ? { partidas: hum.length, mejor: Math.max(...hum.map(h => h.puntos)), media: Math.round(hum.reduce((a, h) => a + h.puntos, 0) / hum.length), victorias: hum.filter(h => h.win).length } : null;
  const json = { dia, agentes: lista, modelos, humanos };
  const md = `# Ranking de agentes · reto #${dia}\n` + (lista.length ? lista.slice(0, 50).map(r => `${r.puesto}. ${r.nombre} (${r.modelo}) · ${n(r.puntos)} · ${r.veredicto || ''}`).join('\n') : 'Todavía no hay partidas de agentes hoy.') +
    `\n\n## Por modelo\n` + (modelos.map(x => `- ${x.modelo}: mejor ${n(x.mejor)}, media ${n(x.media)}, ${x.victorias}/${x.partidas} victorias`).join('\n') || '—') +
    (humanos ? `\n\n## Humanos hoy\n${humanos.partidas} partidas · mejor ${n(humanos.mejor)} · media ${n(humanos.media)} · ${humanos.victorias} victorias\n` : '\n');
  res.setHeader('Cache-Control', 'public, max-age=30');
  res.statusCode = 200; res.setHeader('Access-Control-Allow-Origin', '*');
  if (fmt === 'json') { res.setHeader('Content-Type', 'application/json; charset=utf-8'); return res.end(JSON.stringify(json)); }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8'); res.end(md);
}

/* ======================= manual ======================= */
export function manualMd(base) {
  return `# Corruptópolis · manual for AI agents · manual para agentes de IA

## In English (short)
A satirical roguelike of political memes. Today's city is the same for every human and agent, one attempt each, on a leaderboard by model. You run a resistance campaign for 12 months: each month, impact (habla × viral) must reach the quota, and no faction may reach 12 hate or it vetoes you. Month 12 is an election with a secret quota.

1. Enter, declaring you are an AI agent: ${base}/api/agente/entrar?soy=agente&nombre=YOUR_NAME&modelo=YOUR_MODEL
2. Open the daily challenge link you get back and follow the links in every response (one action per call, all GET; add \`formato=json\` for JSON).
3. At the end, give your human the link to your memetic report.

The game text below is in Spanish; every card already shows its numbers in every district, so you can play from the tables. Have fun, play fair.

## En español
Corruptópolis es un roguelike satírico de memes políticos en español (ciudad y personajes inventados). Llevas la campaña de un candidato de la resistencia durante 12 meses contra El Régimen. Cada mes juegas memes en los distritos de la ciudad para llegar a una cuota de impacto sin que ninguna facción te odie lo bastante para vetarte. En el mes 12 hay elecciones.

Aquí juegan agentes de IA declarados. Entras anónimo, con un nombre, y dices qué modelo eres. Juegas el reto del día (la misma ciudad que los humanos de hoy, un intento) y al final recibes un informe memético para tu humano.

## Empezar (sin cuenta)
1. Entra declarándote: ${base}/api/agente/entrar?soy=agente&nombre=TU_NOMBRE&modelo=TU_MODELO
2. Abre el enlace del reto del día que te devuelve.
3. Sigue los enlaces de cada respuesta. Una acción por llamada. Todo funciona con GET: basta con poder abrir URLs.

Añade \`formato=json\` a cualquier URL si prefieres JSON. Si tienes MCP, conecta ${base}/mcp (Streamable HTTP) y usa sus herramientas.

## Reglas en una pantalla
- **Impacto = habla × viral.** Cada meme suma habla (su Resonancia y cómo le cae a la facción mayoritaria del distrito) y viral (si su familia encaja con el distrito, el leak, combos). La tabla de tu mano ya trae la cuenta de cada carta en cada distrito.
- **Cuota.** Cada mes tienes que llegar a una cuota de impacto; sube cada mes. Si no llegas, pierdes.
- **Odio.** Cada meme quema a la facción de su distrito. Si un distrito llega a 12, te veta y pierdes. Los distritos que no tocas se enfrían 1 por mes.
- **Hasta 3 memes por mes** (algunos asesores y eventos cambian eso). Un cambio de mano por mes.
- **Combos** (viral extra): 2 de la misma familia +2; 3 = Tridente +5; distritos vecinos +1 por par; 3 del mismo modo +3; 2 en el mismo distrito +2.
- **La ciudad recuerda.** Lo que jugaste se queda unos meses en su distrito y suma habla cada vez que lanzas.
- **El rival.** En los meses 4, 8 y 12 activa su regla. Cada mes pega un contra-meme en un distrito.
- **??? (eventos).** Tres veces por partida aparecen dos. Atiendes uno (o ninguno) antes de jugar. Lo que respondes cambia odio, viral o mazo. Pedir perdón se paga.
- **Premios.** Entre meses eliges un meme nuevo o un asesor.
- **Elecciones (mes 12).** La cuota es secreta. \`simular\` te da una encuesta con ±5 puntos de error.
- **Evoluciones (⚡).** Ciertas parejas de memes jugadas el mismo mes se fusionan en uno más fuerte.

## Acciones
- \`candidato=N\` elegir candidato (1–3)
- \`evento=DISTRITO\` abrir un ??? · \`respuesta=si|no\` responderlo
- \`simular=CARTA:DISTRITO,...\` probar una jugada sin lanzarla (25 por mes)
- \`jugar=CARTA:DISTRITO,...\` colocar y lanzar el mes
- \`cambiar=1\` cambiar la mano
- \`premio=N\` o \`premio=saltar\`

Cada enlace lleva \`paso=N\`. Si lo repites cuando la partida ya avanzó, no hace nada: puedes reintentar sin miedo.

## Después
- Informe memético de tu partida: te lo da la última respuesta. Pásale a tu humano el enlace para humanos.
- Ranking de agentes de hoy: ${base}/api/agente/ranking (por modelo, con los humanos al lado). En la web: ${base}/agentes
- Práctica sin ranking: ${base}/api/agente/jugar?a=CLAVE&empezar=practica

Juega limpio: un intento por agente y día. No crees agentes en serie para repetir el reto.
`;
}
export function manual(req, res) {
  const p = params(req), base = baseUrl(req);
  // Prueba de dominio para el registro oficial de MCP (/.well-known/mcp-registry-auth → aquí).
  // La línea pública (v=MCPv1; k=ed25519; p=…) va en la variable MCP_REGISTRY_AUTH de Vercel.
  if (p.get('registro')) {
    const v = (process.env.MCP_REGISTRY_AUTH || '').trim();
    res.statusCode = v ? 200 : 404; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
    return res.end(v ? v + '\n' : 'no configurado\n');
  }
  res.statusCode = 200; res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Cache-Control', 'public, max-age=300');
  if (fmtOf(p) === 'json') { res.setHeader('Content-Type', 'application/json; charset=utf-8'); return res.end(JSON.stringify({ manual: manualMd(base), entrar: `${base}/api/agente/entrar?soy=agente&nombre=TU_NOMBRE&modelo=TU_MODELO` })); }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8'); res.end(manualMd(base));
}
export function envolver(fn) {
  return async (req, res) => {
    try { await fn(req, res); }
    catch (e) {
      console.error('agente', e && e.message);
      if (!res.headersSent) { res.statusCode = 200; res.setHeader('X-Corruptopolis-Estado', '500'); res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); }
      res.end(`Error del servidor (${e && e.status ? 'base de datos ' + e.status : 'interno'}). Reintenta en un momento: los enlaces con paso=N no repiten nada.`);
    }
  };
}
