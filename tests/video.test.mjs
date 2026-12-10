// Video de la partida (10 dic 2026): el motor guarda cada mes jugado y src/video.js lo convierte en un video
// (PC u horizontal, móvil o vertical; completo o en 60 segundos). Lo mismo para personas y para agentes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { motorPrueba } from '../api/_lib/motor.js';
import { elegirJugada } from '../scripts/partida.mjs';
import { guionVideo } from '../api/_lib/agente.js';

const J = x => JSON.parse(JSON.stringify(x));
function jugar(semilla, dia, estilo = 'equilibrada') {
  const m = motorPrueba();
  m.mNewRun(semilla, dia); m.G.agent = true; m.mStartRun(0); m.mStartMonth();
  for (let k = 0; k < 13; k++) {
    if (m.G.qq) { const ev = m.mOpenEvent(m.G.qq[0]); if (ev) m.mAnswerEvent(!m.APOLOGY[ev.id]); }
    const j = elegirJugada(m, estilo); if (!j) break;
    for (const x of j.sel) m.mPlace(x.i, x.d);
    const R = m.mScore(), ap = m.mApply(R);
    let out = m.mOutcome(R.T, R.q, ap.vetoF);
    if (out === 'elec') { m.G.elec = m.electionData(R.T, R.q); out = m.G.elec.win ? 'win' : 'cuota'; }
    if (out !== 'next') { m.mVerdict(out, ap.vetoF); break; }
    m.mTakeOffer(0); m.mNextMonth();
  }
  return m;
}
// video.js sin navegador: solo el guion y los tiempos (lo que no dibuja)
function video() {
  const c = {}; vm.createContext(c);
  vm.runInContext(readFileSync('src/video.js', 'utf8'), c);
  return c.CORRUPTO_VIDEO;
}

test('video: el motor guarda cada mes jugado (memes, distrito, habla, odio, leak) y el veredicto', () => {
  for (const [s, d, e] of [['VIDEO-1', 0, 'equilibrada'], ['', 72, 'agresiva'], ['', 60, 'equilibrada']]) {
    const G = jugar(s, d, e).G;
    assert.equal(G.phase, 'end');
    assert.equal(G.vid.length, G.hist.length, 'un registro por mes');
    G.vid.forEach((x, i) => {
      assert.equal(x.m, i + 1); assert.equal(x.T, Math.round(G.hist[i].T)); assert.equal(x.q, G.hist[i].q); assert.equal(x.ok, G.hist[i].T >= G.hist[i].q);
      assert.equal(x.od.length, 6); assert.ok(x.lk >= 0 && x.lk < 6);
      for (const j of x.j) { assert.equal(j.length, 5); assert.equal(typeof j[0], 'string'); assert.ok(j[1] >= 0 && j[1] < 6); assert.ok(j[2] > 0); }
    });
    assert.ok(G.vid.some(x => x.j.length), 'hay memes jugados');
    assert.ok(G.veredicto && G.veredicto.v && G.veredicto.s);
  }
});

test('video: guardar los meses no toca el azar (misma semilla, misma partida)', () => {
  const a = jugar('VIDEO-AZAR', 0).G, b = jugar('VIDEO-AZAR', 0).G;
  assert.deepEqual(J(a.hist), J(b.hist)); assert.deepEqual(J(a.vid), J(b.vid));
  assert.equal((a.tiradas || []).length, (b.tiradas || []).length);
});

test('video: el guion del navegador y el del servidor (agentes) son el mismo', () => {
  const V = video();
  for (const d of [0, 72]) {
    const G = jugar(d ? '' : 'VIDEO-G', d).G;
    assert.deepEqual(J(V.guion(G)), J(guionVideo(G)));
    const g = guionVideo(G);
    assert.ok(g.cand.name && g.cand.face && g.boss.n && g.boss.face);
    assert.equal(g.daily, d); assert.equal(g.fin.total, G.total);
  }
  // una partida guardada antes del video: se arma con el historial, sin memes
  const viejo = J(jugar('VIDEO-VIEJO', 0).G); delete viejo.vid; delete viejo.veredicto;
  const g = guionVideo(viejo);
  assert.equal(g.meses.length, viejo.hist.length); assert.ok(g.meses.every(x => x.j.length === 0));
});

test('video: «en 60 segundos» dura 60 justos; completo, 3,5 s + 7 s por mes + 5 s', () => {
  const V = video();
  for (const n of [1, 3, 8, 12]) {
    const g = { meses: Array.from({ length: n }, (_, i) => ({ m: i + 1, j: [] })) };
    assert.ok(Math.abs(V.duraciones(g, '60').total - 60) < 1e-9);
    assert.equal(V.duraciones(g, 'completo').total, 3.5 + 7 * n + 5);
  }
});
