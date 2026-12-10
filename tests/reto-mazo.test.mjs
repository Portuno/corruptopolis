// Fase I3 (11 dic 2026): el reto del día con mazo propio. La ciudad y el mazo tiran dados por separado:
// misma semilla → misma ciudad mes a mes, aunque cada uno juegue con su mazo, sus reliquias y sus decisiones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elegirJugada } from '../scripts/partida.mjs';
import { mazoPedido } from '../api/_lib/agente.js';
import { motorPrueba } from '../api/_lib/motor.js';

// Motor aparte para la prueba, con «lo desbloqueado» a mano
const motor = (desbloqueado) => motorPrueba({ desbloqueado });
const J = x => JSON.parse(JSON.stringify(x));

// Juega una partida y devuelve la ciudad que vio, mes a mes
function jugar(m, { seed = '', dia = 0, agente = true, mazo = null, rel = null, si = true, politica = 'equilibrada', cand = 0 } = {}) {
  m.mNewRun(seed, dia); const G = m.G; G.agent = agente; if (mazo) G.mazoFijo = mazo; if (rel) G.rel = rel;
  const ciudad = { rival: G.boss.id, cands: G.cands.map(c => [c.name, c.trait.id, c.flaw.id, c.home]), meses: [] };
  m.mStartRun(cand); m.mStartMonth();
  ciudad.mix = J(G.mix); ciudad.evMonths = J(G.evMonths); ciudad.mazo = G.deck.map(c => c.id);
  for (let k = 0; k < 13; k++) {
    ciudad.meses.push({ mes: G.month, leak: G.leak.d, contra: G.counter, qq: J(G.qq), ev: G.qqEv || null, censura: G.banned, bardeo: G.bardeo, canto: G.canto && [G.canto.decl, G.canto.sena], prox: J(G.prox) });
    if (G.qq) { const ev = m.mOpenEvent(G.qq[si ? 0 : 1]); if (ev) m.mAnswerEvent(si ? !m.APOLOGY[ev.id] : false); }
    const j = elegirJugada(m, politica); if (!j) break;
    for (const x of j.sel) m.mPlace(x.i, x.d);
    const R = m.mScore(), ap = m.mApply(R);
    let out = m.mOutcome(R.T, R.q, ap.vetoF);
    if (out === 'elec') { G.elec = m.electionData(R.T, R.q); out = G.elec.win ? 'win' : 'cuota'; }
    if (out !== 'next') { m.mVerdict(out, ap.vetoF); break; }
    m.mOffers(); if (si) m.mTakeOffer(0); else m.mSkipOffer(); m.mNextMonth();
  }
  return ciudad;
}
const sinMazo = c => { const { mazo, ...resto } = c; return resto; };
const prefijo = (a, b) => { const n = Math.min(a.meses.length, b.meses.length); return [{ ...sinMazo(a), meses: a.meses.slice(0, n) }, { ...sinMazo(b), meses: b.meses.slice(0, n) }]; };

test('reto con mazo propio: la misma ciudad mes a mes, con otro mazo, otras reliquias y otras decisiones', () => {
  const m = motor();
  const otros = m.POOL.filter(r => !m.STARTERS.has(r[0])).map(r => r[0]);
  for (const dia of [m.DIA_I3, m.DIA_I3 + 5, m.DIA_I3 + 33]) {
    const a = jugar(m, { dia });
    const b = jugar(m, { dia, mazo: [...m.STARTERS].slice(0, 12), rel: ['r01', 'r07', 'r22'], si: false, politica: 'max', cand: 2 });
    const c = jugar(m, { dia, mazo: otros.slice(dia % 40, dia % 40 + 15), politica: 'novato', cand: 1 });
    assert.notDeepEqual(a.mazo, b.mazo, 'los mazos son distintos');
    assert.ok(Math.min(a.meses.length, b.meses.length, c.meses.length) >= 2, 'llegan al menos al mes 2');
    const [a1, b1] = prefijo(a, b), [a2, c2] = prefijo(a, c);
    assert.deepEqual(J(b1), J(a1), `día ${dia}: misma ciudad con otro mazo, reliquias y decisiones`);
    assert.deepEqual(J(c2), J(a2), `día ${dia}: misma ciudad con un mazo de memes desbloqueados`);
    assert.ok(a.meses.some(x => x.ev), 'hay eventos sorteados por la ciudad');
  }
});

test('reto con mazo propio: los retos anteriores siguen con un solo azar y el catálogo entero', () => {
  const m = motor(id => m.STARTERS.has(id));
  for (const dia of [10, m.DIA_V2, m.DIA_I3 - 1]) {
    m.mNewRun('', dia); m.G.agent = false; assert.equal(m.G.rm, undefined, `reto ${dia}: sin segundo azar`);
    assert.equal(m.freeAll(), true, `reto ${dia}: catálogo entero, como siempre`);
  }
  m.mNewRun('', m.DIA_I3); m.G.agent = false; m.mStartRun(0);
  assert.equal(typeof m.G.rm, 'number', 'desde DIA_I3 hay segundo azar');
  assert.ok(m.G.deck.every(c => m.STARTERS.has(c.id)), 'una persona juega el reto con lo que tiene desbloqueado');
  m.mNewRun('', m.DIA_I3); m.G.agent = true; m.mStartRun(0);
  assert.ok(m.G.deck.some(c => !m.STARTERS.has(c.id)), 'un agente sin mazo roba del catálogo entero');
});

test('reto con mazo propio: la formación y las partidas v1 no cambian', () => {
  const m = motor();
  m.mNewRun('TUT', 0); m.G.tut = true; m.mStartRun(0);
  assert.equal(m.G.rm, null, 'la formación juega con un solo azar');
  m.mNewRun('V1', 0); m.G.reglas = 1; m.mStartRun(0);
  assert.equal(m.G.rm, null, 'reglas v1: un solo azar');
});

test('agentes: el mazo a mano va de 12 a 18 memes del catálogo', () => {
  const m = motor();
  const ids = J(m.POOL.slice(0, 14).map(r => r[0]));
  assert.equal(mazoPedido(m, ''), null);
  assert.deepEqual(mazoPedido(m, ids.join(',')).ids, ids);
  assert.deepEqual(mazoPedido(m, ids.concat(ids).join(', ')).ids, ids, 'sin repetidos');
  assert.match(mazoPedido(m, ids.slice(0, 5).join(',')).error, /de 12 a 18/);
  assert.match(mazoPedido(m, ids.slice(0, 11).concat('inventado').join(',')).error, /inventado/);
  m.mNewRun('', m.DIA_I3); m.G.agent = true; m.G.mazoFijo = ids; m.mStartRun(0);
  assert.deepEqual(J(m.G.deck.map(c => c.id)), ids, 'se juega el mazo tal cual');
});
