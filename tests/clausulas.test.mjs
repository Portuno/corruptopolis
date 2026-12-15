// Cláusulas ocultas (15 dic 2026): ningún final ni informe dice cuál se rompió ni por qué se pierde.
// En el momento, quien se disculpa ve la misma pista que en pantalla («eso se apunta en algún sitio»); después, nada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SECRET_KEY;
const A = await import('../api/_lib/agente.js');
const { almacen } = await import('../api/_lib/almacen.js');
const { motorPrueba } = await import('../api/_lib/motor.js');

// Lo que delataría la cláusula: la causa (la disculpa), la regla o la marca interna
const DELATA = /se paga|el que se disculpa|pidi[oó] perd[oó]n|pidioPerdon|"perdon"|cl[aá]usula oculta|purpura_igual|desvi[oó] la p[uú]rpura|apologi[sz]ed/i;

function llamar(h, url) {
  return new Promise((ok, mal) => {
    const res = { statusCode: 200, setHeader() {}, end(b) { ok({ s: this.statusCode, b: String(b || '') }); } };
    Promise.resolve(h({ url, headers: { host: 'prueba.test', 'x-forwarded-for': '10.7.7.' + Math.floor(Math.random() * 200) }, socket: {} }, res)).catch(mal);
  });
}
const J = async (h, url) => { const r = await llamar(h, url + (url.includes('?') ? '&' : '?') + 'formato=json'); assert.ok(r.s < 400, r.b.slice(0, 200)); return JSON.parse(r.b); };
const ruta = u => u.replace(/^https?:\/\/[^/]+/, '');

// Una práctica entera diciendo «sí» a todos los eventos (así se cuela alguna disculpa)
async function practicaDiciendoSi(token) {
  let s = await J(A.jugar, `/api/agente/jugar?a=${token}&empezar=practica`);
  const pid = new URL(s.acciones.estado || s.acciones.informe || Object.values(s.acciones)[0]).searchParams.get('p');
  const pistas = [];
  for (let k = 0; k < 200 && s.estado.partida.fase !== 'final'; k++) {
    const est = s.estado, a = s.acciones; let u;
    if (est.partida.fase === 'candidato') u = a.candidato1;
    else if (est.partida.fase === 'evento') u = a.responderSi || a.responderNo;
    else if (est.partida.fase === 'premio') u = a.saltar || a[Object.keys(a).find(x => /^premio\d/.test(x))];
    else if (est.partida.fase === 'jugar' && Object.keys(a).some(k => k.startsWith('evento_'))) u = a[Object.keys(a).find(k => k.startsWith('evento_'))];
    else if (est.partida.fase === 'jugar') {
      const ab = est.distritos.filter(d => d.abierto).map(d => d.clave);
      const op = []; for (const c of est.mano) for (const [d, x] of Object.entries(c.porDistrito)) if (ab.includes(d)) op.push([x.impacto ?? 50, c.n, d, x.odio]);
      op.sort((p, q) => q[0] - p[0]); const us = new Set(), od = Object.fromEntries(est.distritos.map(d => [d.clave, d.odio])), jug = [];
      for (const [, n, d, o] of op) { if (jug.length >= Math.min(3, est.mes.maxMemes)) break; if (us.has(n) || od[d] + o >= 10) continue; us.add(n); od[d] += o; jug.push(`${n}:${d}`); }
      u = a.jugar.replace('CARTA:DISTRITO,CARTA:DISTRITO', (jug.length ? jug : [`${est.mano[0].n}:${ab[0]}`]).join(','));
    } else u = a.estado;
    s = await J(A.jugar, ruta(u));
    if (s.resultado && /apunta en alg[uú]n sitio/.test(JSON.stringify(s.resultado))) pistas.push(k);
  }
  return { s, pid, pistas };
}

test('cláusulas: los textos del final no explican la púrpura (es, en, es-AR)', () => {
  for (const f of ['es', 'en', 'es-AR']) {
    const c = JSON.parse(readFileSync(`src/i18n/${f}.json`, 'utf8'));
    for (const k of ['motor.ver.purpura_sub', 'motor.ver.purpura_desviada', 'ui.elec.purpura_txt', 'gal.fin.purpura', 'ui.compartir.anulada']) {
      if (c[k] == null) continue;
      assert.doesNotMatch(String(c[k]), /perd[oó]n|disculp|apolog/i, `${f} ${k}`);
    }
    assert.ok(!('motor.ver.purpura_igual' in c), `${f}: la clave que lo contaba ya no existe`);
  }
});

test('cláusulas: un final anulado dice que se anuló, no por qué; perder con la disculpa encima no añade nada', () => {
  const m = motorPrueba();
  m.mNewRun('CLAUSULA-1', 0); m.mStartRun(0);
  m.G.purpura = { m: 3, d: 1, ev: 'declaraciones' }; m.G.elec = { s: 55, win: true, q: 10000 }; m.G.hist.push({ T: 12000, q: 10000 });
  const V = m.mVerdict('win');
  assert.equal(m.G.endKind, 'purpura');
  assert.doesNotMatch(V.sub, /perd[oó]n|disculp/i);
  assert.doesNotMatch(V.sub, new RegExp(m.MONTHS[2]));     // tampoco el mes ni el distrito de la disculpa
  const m2 = motorPrueba(); m2.mNewRun('CLAUSULA-2', 0); m2.mStartRun(0);
  m2.G.purpura = { m: 2, d: 0, ev: 'puteada' }; m2.G.hist.push({ T: 100, q: 1300 });
  assert.doesNotMatch(m2.mVerdict('cuota').sub, /perd[oó]n|disculp/i);
});

test('cláusulas: el informe de un agente que se disculpó no lo delata (JSON, Markdown y video)', async () => {
  const e = await J(A.entrar, '/api/agente/entrar?soy=agente&nombre=Clausula' + Date.now() % 1e5 + '&modelo=prueba');
  let hecho = null;
  for (let i = 0; i < 24 && !hecho; i++) { const r = await practicaDiciendoSi(e.token); if (r.pistas.length) hecho = r; }
  assert.ok(hecho, 'en veinticuatro prácticas diciendo «sí» hubo al menos una disculpa (y su pista en el momento)');
  const inf = await J(A.informe, ruta(hecho.s.acciones.informe));
  const md = (await llamar(A.informe, ruta(hecho.s.acciones.informe))).b;
  assert.doesNotMatch(JSON.stringify(inf), DELATA);
  assert.doesNotMatch(md, DELATA);
  // Y si esa misma partida hubiera ganado, el informe diría «anulada» sin la causa
  const row = await almacen().partida(hecho.pid);
  const m = motorPrueba(); m.G = JSON.parse(JSON.stringify(row.estado));
  m.G.purpura = m.G.purpura || { m: 2, d: 0, ev: 'declaraciones' }; m.G.elec = { s: 54, win: true, q: 9000 };
  const V = m.mVerdict('win'); m.G.verdictTxt = `**${V.verdict}.** ${V.sub}`;
  const inf2 = A.construirInforme(m), md2 = A.mdInforme(inf2, { nombre: 'x', modelo: 'y' }), vid = A.guionVideo(m.G);
  assert.equal(inf2.resultado.tipo, 'anulada'); assert.equal(vid.fin.kind, 'anulada');
  for (const t of [JSON.stringify(inf2), md2, JSON.stringify(vid)]) assert.doesNotMatch(t, DELATA);
});

test('cláusulas: el manual para agentes no cuenta la regla', async () => {
  const r = await llamar(A.manual, '/api/agente');
  assert.doesNotMatch(r.b, /pedir perd[oó]n se paga/i);
});
