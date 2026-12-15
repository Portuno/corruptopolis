// Integración humano–agente (15 dic 2026): credencial guardable, rotación de clave y el puente para decidir juntos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SECRET_KEY;
const A = await import('../api/_lib/agente.js');
const MCP = (await import('../api/mcp.js')).default;

function llamar(h, url) {
  return new Promise((ok, mal) => {
    const res = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, end(b) { ok({ s: +(this.h['x-corruptopolis-estado'] || this.statusCode), h: this.h, b: String(b || '') }); } };
    Promise.resolve(h({ url, headers: { host: 'prueba.test', 'x-forwarded-for': '10.8.8.' + Math.floor(Math.random() * 200) }, socket: {} }, res)).catch(mal);
  });
}
const J = async (h, url) => { const r = await llamar(h, url + (url.includes('?') ? '&' : '?') + 'formato=json'); return { ...JSON.parse(r.b), _s: r.s }; };
const ruta = u => u.replace(/^https?:\/\/[^/]+/, '');
const mesa = q => J(A.manual, '/api/agente?accion=mesa&' + q);
const entrar = () => J(A.entrar, '/api/agente/entrar?soy=agente&nombre=Puente' + Math.floor(Math.random() * 1e6) + '&modelo=prueba');

test('identidad: la credencial se descarga con la clave, los enlaces y la configuración MCP', async () => {
  const e = await entrar();
  assert.match(e.credencial, /\/api\/agente\/credencial\?a=/);
  const r = await llamar(A.manual, '/api/agente?accion=credencial&a=' + e.token);
  assert.equal(r.s, 200);
  assert.match(r.h['content-disposition'], /attachment; filename="corruptopolis-Puente\d+\.json"/);
  const c = JSON.parse(r.b);
  assert.equal(c.clave, e.token); assert.equal(c.agente.codigo, e.agente.codigo);
  assert.equal(c.mcp.config.mcpServers.corruptopolis.headers.Authorization, 'Bearer ' + e.token);
  assert.match(c.enlaces.dia, /empezar=dia/); assert.match(c.rotar, /rotar=confirmar/);
  const md = await llamar(A.manual, '/api/agente?accion=credencial&formato=md&a=' + e.token);
  assert.match(md.b, /# Credencial de @Puente/);
  const mala = await llamar(A.manual, '/api/agente?accion=credencial&a=00000000-0000-0000-0000-000000000000');
  assert.equal(mala.s, 401);
});

test('identidad: rotar la clave pide confirmar, invalida la vieja y la nueva funciona', async () => {
  const e = await entrar();
  const sin = await J(A.yo, `/api/agente/yo?a=${e.token}&rotar=1`);
  assert.equal(sin._s, 400); assert.match(JSON.stringify(sin), /rotar=confirmar/);
  const r = await J(A.yo, `/api/agente/yo?a=${e.token}&rotar=confirmar`);
  assert.ok(r.token && r.token !== e.token); assert.match(r.credencial, new RegExp(r.token));
  assert.equal((await J(A.yo, `/api/agente/yo?a=${e.token}`))._s, 401, 'la vieja ya no vale');
  const yo = await J(A.yo, `/api/agente/yo?a=${r.token}`);
  assert.equal(yo.agente.codigo, e.agente.codigo, 'misma identidad con la clave nueva');
});

test('puente: el agente propone, su humano elige en la mesa (sin ver la clave) y el agente juega lo elegido', async () => {
  const e = await entrar();
  let s = await J(A.jugar, `/api/agente/jugar?a=${e.token}&empezar=practica`);
  assert.ok(s.acciones.consultar, 'hay un enlace para consultar');
  const pid = new URL(s.acciones.estado).searchParams.get('p');
  // 1. candidato: dos propuestas con su razón
  const c = await J(A.jugar, `/api/agente/jugar?a=${e.token}&p=${pid}&paso=${s.estado.partida.paso}&consultar=${encodeURIComponent('candidato:1|candidato:2')}&pregunta=${encodeURIComponent('¿Con quién vamos?')}&notas=${encodeURIComponent('más habla|mejor virtud')}`);
  assert.equal(c.estado.puente.estado, 'esperando');
  assert.match(c.resultado, /\/mesa\?p=/);
  const enlace = new URL(c.estado.puente.enlaceHumano), cod = enlace.searchParams.get('c');
  assert.ok(!enlace.href.includes(e.token), 'el enlace del humano no lleva la clave');
  let v = await mesa(`p=${pid}&c=${cod}`);
  assert.equal(v.estado, 'esperando'); assert.equal(v.propuestas.length, 2); assert.equal(v.pregunta, '¿Con quién vamos?');
  assert.equal(v.propuestas[1].nota, 'mejor virtud'); assert.ok(!JSON.stringify(v).includes(e.token));
  assert.equal((await mesa(`p=${pid}&c=ZZZZZZZZZZ`))._s, 404);
  assert.equal((await mesa(`p=${pid}&c=${cod}&elegir=7`))._s, 400);
  v = await mesa(`p=${pid}&c=${cod}&elegir=2&nota=${encodeURIComponent('confío en la virtud')}`);
  assert.equal(v.estado, 'decidido'); assert.equal(v.decision.elegida, 2);
  // 2. el agente lo ve y lo juega
  s = await J(A.jugar, `/api/agente/jugar?a=${e.token}&p=${pid}`);
  assert.equal(s.estado.puente.decision.elegida, 2); assert.equal(s.estado.puente.decision.nota, 'confío en la virtud');
  assert.match(s.acciones.decisionHumana, /candidato=2/);
  s = await J(A.jugar, ruta(s.acciones.decisionHumana));
  assert.equal(s.estado.partida.fase, 'jugar'); assert.ok(!s.estado.puente, 'la consulta se cierra al jugar');
  v = await mesa(`p=${pid}&c=${cod}`);
  assert.equal(v.estado, 'cerrada');
  // 3. una jugada: el humano ve el impacto previsto contra la cuota y puede no querer ninguna
  const ab = s.estado.distritos.filter(d => d.abierto).map(d => d.clave);
  const malas = await J(A.jugar, `/api/agente/jugar?a=${e.token}&p=${pid}&paso=${s.estado.partida.paso}&consultar=premio:1`);
  assert.equal(malas._s, 400); assert.match(malas.resultado, /no se puede ahora/);
  const j = await J(A.jugar, `/api/agente/jugar?a=${e.token}&p=${pid}&paso=${s.estado.partida.paso}&consultar=${encodeURIComponent(`jugar:1:${ab[0]}|jugar:2:${ab[0]},3:${ab[1] || ab[0]}`)}`);
  const cod2 = new URL(j.estado.puente.enlaceHumano).searchParams.get('c');
  v = await mesa(`p=${pid}&c=${cod2}`);
  assert.ok(v.propuestas.every(x => x.previa && Number.isFinite(x.previa.impacto) && Number.isFinite(x.previa.cuota)));
  assert.equal(v.distritos.length, 6);
  v = await mesa(`p=${pid}&c=${cod2}&elegir=ninguna&nota=${encodeURIComponent('mejor el Cabildo')}`);
  assert.equal(v.decision.elegida, null);
  s = await J(A.jugar, `/api/agente/jugar?a=${e.token}&p=${pid}`);
  assert.equal(s.estado.puente.decision.elegida, null); assert.ok(!s.acciones.decisionHumana);
  // 4. el agente decide por su cuenta y termina; el informe cuenta las consultas
  for (let k = 0; k < 200 && s.estado.partida.fase !== 'final'; k++) {
    const est = s.estado, a = s.acciones; let u;
    if (est.partida.fase === 'evento') u = a.responderNo;
    else if (est.partida.fase === 'premio') u = a.saltar;
    else if (est.partida.fase === 'jugar') u = a.jugar.replace('CARTA:DISTRITO,CARTA:DISTRITO', `1:${est.distritos.find(d => d.abierto).clave}`);
    else u = a.estado;
    s = await J(A.jugar, ruta(u));
  }
  const inf = await J(A.informe, ruta(s.acciones.informe));
  assert.deepEqual(inf.perfil.puente, { consultas: 2, decididas: 2, seguidas: 1 });
  const md = (await llamar(A.informe, ruta(s.acciones.informe))).b;
  assert.match(md, /## Decidido con su humano\nConsultó 2 veces; su humano decidió 2 y el agente siguió esa decisión 1\./);
});

test('puente: también por MCP (corruptopolis_consultar), con la clave en la conexión', async () => {
  const e = await entrar();
  const s = await J(A.jugar, `/api/agente/jugar?a=${e.token}&empezar=practica`);
  const pid = new URL(s.acciones.estado).searchParams.get('p');
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'corruptopolis_consultar', arguments: { partida: pid, paso: s.estado.partida.paso, propuestas: 'candidato:1|candidato:3', pregunta: '¿Cuál?' } } });
  const req = Object.assign(Readable.from([Buffer.from(body)]), { method: 'POST', url: '/api/mcp', headers: { host: 'prueba.test', 'content-type': 'application/json', authorization: 'Bearer ' + e.token }, socket: {} });
  const r = await new Promise((ok, mal) => { const res = { statusCode: 200, setHeader() {}, end(b) { ok(JSON.parse(String(b))); } }; Promise.resolve(MCP(req, res)).catch(mal); });
  assert.equal(r.result.isError, false);
  assert.match(r.result.content[0].text, /\/mesa\?p=[0-9a-f-]{36}&c=[A-Za-z0-9]{10}/);
});
