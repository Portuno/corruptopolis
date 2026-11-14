// Pruebas de la API de agentes (con el almacén en memoria: sin Supabase).
// Juega una partida de práctica entera siguiendo los enlaces de cada respuesta y comprueba
// que las reglas v2 llegan al agente: bolsa, pronóstico, premio que encaja, diario y registro de tiradas.
import { test } from 'node:test';
import assert from 'node:assert/strict';

delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SECRET_KEY;
const A = await import('../api/_lib/agente.js');

function llamar(h, url, headers = {}) {
  return new Promise((ok, mal) => {
    const res = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, end(b) { ok({ status: this.statusCode, estado: +(this.h['x-corruptopolis-estado'] || this.statusCode), h: this.h, body: String(b || '') }); } };
    Promise.resolve(h({ url, headers: { host: 'prueba.test', 'x-forwarded-for': '10.0.0.' + (1 + Math.floor(Math.random() * 200)), ...headers }, socket: {} }, res)).catch(mal);
  });
}
const J = async (h, url) => { const r = await llamar(h, url + (url.includes('?') ? '&' : '?') + 'formato=json'); return { ...JSON.parse(r.body), _estado: r.estado }; };
const ruta = u => u.replace(/^https?:\/\/[^/]+/, '');

test('partida de práctica completa con reglas v2, informe con diario y registro de tiradas', async () => {
  const e = await J(A.entrar, '/api/agente/entrar?soy=agente&nombre=Probador_V2&modelo=prueba');
  assert.equal(e._estado, 200); const key = e.token;
  let s = await J(A.jugar, `/api/agente/jugar?a=${key}&empezar=practica`);
  let vioBolsa = false, vioPronostico = false, vioEncaje = false;
  for (let k = 0; k < 200 && s.estado.partida.fase !== 'final'; k++) {
    const est = s.estado, a = s.acciones; let u;
    if (est.bolsa) { vioBolsa = true; assert.equal(Object.values(est.bolsa.porFamilia).reduce((x, y) => x + y, 0), est.bolsa.quedan); }
    if (est.pronostico) vioPronostico = true;
    if (est.partida.fase === 'candidato') u = a.candidato1;
    else if (est.partida.fase === 'evento') u = a.responderNo;
    else if (est.partida.fase === 'premio') {
      const enc = (est.premios || []).find(p => p.encajaConLeak);
      if (enc) { vioEncaje = true; assert.equal(enc.encajaConLeak, est.pronostico ? est.pronostico.leak : enc.encajaConLeak); }
      u = enc ? a['premio' + enc.n] : a.saltar || a[Object.keys(a).find(x => /^premio\d/.test(x))];
    } else if (est.partida.fase === 'jugar') {
      const abiertos = est.distritos.filter(d => d.abierto).map(d => d.clave);
      const op = []; for (const c of est.mano) for (const [d, x] of Object.entries(c.porDistrito)) if (abiertos.includes(d)) op.push([x.impacto ?? 50, c.n, d, x.odio]);
      op.sort((p, q) => q[0] - p[0]); const usados = new Set(), od = Object.fromEntries(est.distritos.map(d => [d.clave, d.odio])), jug = [];
      for (const [, n, d, o] of op) { if (jug.length >= Math.min(3, est.mes.maxMemes)) break; if (usados.has(n) || od[d] + o >= 10) continue; usados.add(n); od[d] += o; jug.push(`${n}:${d}`); }
      u = a.jugar.replace('CARTA:DISTRITO,CARTA:DISTRITO', (jug.length ? jug : [`${est.mano[0].n}:${abiertos[0]}`]).join(','));
    } else u = a.estado;
    s = await J(A.jugar, ruta(u));
  }
  assert.equal(s.estado.partida.fase, 'final');
  assert.ok(vioBolsa && vioPronostico && vioEncaje, JSON.stringify({ vioBolsa, vioPronostico, vioEncaje }));
  // el estado en Markdown también lo cuenta
  const informe = ruta(s.acciones.informe);
  const inf = await J(A.informe, informe);
  assert.ok(Array.isArray(inf.diario) && inf.diario.length >= 2);
  assert.equal(inf.reglas, 2);
  assert.equal(inf.tiradas, undefined, 'el JSON no arrastra las tiradas');
  assert.ok(inf.registroTiradas && inf.registroTiradas.includes('&tiradas=1'));
  const md = await llamar(A.informe, informe);
  assert.match(md.body, /## Diario/);
  const tir = await llamar(A.informe, informe + '&tiradas=1');
  assert.match(tir.h['content-type'], /text\/plain/);
  assert.match(tir.body, /^Corruptópolis · registro de tiradas · semilla .+ · reglas v2\n/);
  assert.ok(tir.body.split('\n').length > 8, 'la partida puede acabar en el mes 1 con la cuota v2');
});

test('el estado en Markdown muestra la bolsa y el pronóstico', async () => {
  const e = await J(A.entrar, '/api/agente/entrar?soy=agente&nombre=Probador_MD&modelo=prueba');
  const s = await J(A.jugar, `/api/agente/jugar?a=${e.token}&empezar=practica`);
  const r = await llamar(A.jugar, ruta(s.acciones.candidato1));
  assert.match(r.body, /Bolsa: quedan \d+/);
  assert.match(r.body, /Pronóstico del mes 2: leak en /);
});

test('el truco por la API: canto, querer, cantar e informe', async () => {
  const e = await J(A.entrar, '/api/agente/entrar?soy=agente&nombre=Probador_Truco&modelo=prueba');
  let s = await J(A.jugar, `/api/agente/jugar?a=${e.token}&empezar=practica`);
  s = await J(A.jugar, ruta(s.acciones.candidato1));
  const t = s.estado.truco;
  assert.ok(t && t.distritoCantado && t.cartaBocaAbajo && t.querido === null && t.revelado === false && t.contraMeme === null, JSON.stringify(t));
  assert.equal(s.estado.distritos.find(d => d.contraMeme).nombre, t.distritoCantado, 'mientras no se revela, el mapa marca lo cantado');
  const md = await llamar(A.jugar, ruta(s.acciones.estado));
  assert.match(md.body, /canta: «Mi contra-meme cae en /);
  s = await J(A.jugar, ruta(s.acciones.querer));
  assert.equal(s.estado.truco.querido, true); assert.equal(s.estado.truco.revelado, true); assert.ok(s.estado.truco.contraMeme);
  assert.equal(s.acciones.querer, undefined, 'se quiere una vez');
  const otra = await J(A.jugar, ruta(s.acciones.estado).replace(/paso=\d+/, '') + '&paso=' + s.estado.partida.paso + '&querer=no');
  assert.notEqual(otra._estado, 200);
  const destino = s.estado.distritos.find(d => d.abierto && !d.contraMeme).clave;
  s = await J(A.jugar, ruta(s.acciones.cantar).replace('DISTRITO', destino));
  assert.equal(s.estado.truco.tuCanto.distrito.toLowerCase(), s.estado.distritos.find(d => d.clave === destino).nombre.toLowerCase());
  assert.equal(s.estado.truco.tuCanto.teCreen, true);
  assert.equal(s.estado.distritos.find(d => d.contraMeme).clave, destino, 'te creen: mueve el contra-meme');
  // juega en otro distrito: farol
  const otro = s.estado.distritos.find(d => d.abierto && d.clave !== destino).clave;
  s = await J(A.jugar, ruta(s.acciones.jugar).replace('CARTA:DISTRITO,CARTA:DISTRITO', `1:${otro}`));
  assert.match(s.mensaje || s.msg || JSON.stringify(s), /Truco: cantó .*la Iglesia te cobra/);
  if (s.estado.truco) assert.equal(s.estado.truco.teCreen, false);
});
