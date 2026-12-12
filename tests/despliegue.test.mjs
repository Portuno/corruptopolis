// Lo que corre en Vercel solo ve los archivos de includeFiles. Estas pruebas arman cada función como lo hace
// Vercel y juegan dentro: si el servidor empieza a leer un archivo que no se sube, fallan aquí y no en producción.
// (Pasó del 9 al 12 de diciembre de 2026: el motor leía src/i18n.js y /api/agente/jugar daba error interno.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { armar, funciones } from '../scripts/paquete-vercel.mjs';

// Corre un trozo de código dentro del paquete (otro proceso: el motor guarda caché por proceso)
function dentro(fn, codigo) {
  const dir = mkdtempSync(join(tmpdir(), 'paquete-'));
  try {
    armar(fn, dir);
    const env = { ...process.env }; delete env.SUPABASE_URL; delete env.SUPABASE_SECRET_KEY;
    return execFileSync(process.execPath, ['--input-type=module', '-e', codigo], { cwd: dir, env, encoding: 'utf8', timeout: 60000 });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const PARTIDA = `
const A = await import(process.cwd() + '/api/_lib/agente.js');
const llamar = (h, url) => new Promise((ok, mal) => { const res = { statusCode: 200, setHeader() {}, end(b) { ok({ s: this.statusCode, b: String(b || '') }); } };
  Promise.resolve(h({ url, headers: { host: 'prueba.test', 'x-forwarded-for': '10.9.9.' + Math.floor(Math.random() * 200) }, socket: {} }, res)).catch(mal); });
const J = async u => { const r = await llamar(u.includes('/entrar') ? A.entrar : u.includes('/informe') ? A.informe : A.jugar, u + '&formato=json'); if (r.s >= 400) throw new Error(r.s + ' ' + r.b.slice(0, 200)); return JSON.parse(r.b); };
const ruta = u => u.replace(/^https?:\\/\\/[^/]+/, '');
const e = await J('/api/agente/entrar?soy=agente&nombre=Paquete' + Date.now() % 1e5 + '&modelo=prueba');
for (const modo of ['dia', 'practica']) {
  let s = await J('/api/agente/jugar?a=' + e.token + '&empezar=' + modo);
  for (let k = 0; k < 200 && s.estado.partida.fase !== 'final'; k++) {
    const est = s.estado, a = s.acciones; let u;
    if (est.partida.fase === 'candidato') u = a.candidato1;
    else if (est.partida.fase === 'evento') u = a.responderNo;
    else if (est.partida.fase === 'premio') u = a.saltar || a[Object.keys(a).find(x => /^premio\\d/.test(x))];
    else if (est.partida.fase === 'jugar') u = a.jugar.replace('CARTA:DISTRITO,CARTA:DISTRITO', est.mano[0].n + ':' + est.distritos.find(d => d.abierto).clave);
    else u = a.estado;
    s = await J(ruta(u));
  }
  const inf = await J(ruta(s.acciones.informe));
  console.log(modo, s.estado.partida.fase, inf.video.meses.length);
}`;

test('despliegue: las funciones que cargan el motor suben todo lo que el motor lee', () => {
  const fns = Object.keys(funciones()).filter(f => /agente|mcp|memes/.test(f));
  assert.deepEqual(fns.sort(), ['api/agente/*.js', 'api/mcp.js', 'api/memes.js']);
  for (const fn of fns) {
    const out = dentro(fn, "const m = await import(process.cwd() + '/api/_lib/motor.js'); const x = m.motor(); console.log(x.POOL.length, m.diaMadrid() > 0);");
    assert.match(out, /^\d+ true/, fn);
  }
});

test('despliegue: un agente juega el reto del día y una práctica de punta a punta dentro del paquete de /api/agente', () => {
  const out = dentro('api/agente/*.js', PARTIDA);
  assert.match(out, /^dia final \d+$/m);
  assert.match(out, /^practica final \d+$/m);
});
