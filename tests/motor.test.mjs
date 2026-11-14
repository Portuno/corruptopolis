// Pruebas del motor (src/motor.js), corriendo partidas completas por terminal con semilla fija.
// - Reglas v1: idénticas a las trazas grabadas antes del cambio (tests/fixtures/trazas-v1.json).
// - Reglas v2: determinismo, bolsa sin reemplazo, pronóstico, premio con garantía, garantía de censura,
//   registro de tiradas y diario.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jugarPartida, elegirJugada } from '../scripts/partida.mjs';
import { motor } from '../api/_lib/motor.js';

const m = motor();
const huella = r => JSON.stringify({ meses: r.meses.map(x => [x.mes, x.T, x.q, x.odio.join(''), x.mano.join(','), x.jugadas.join(',')]), final: [r.final.kind, r.final.puntos] });

test('reglas v1: las partidas son idénticas a las de antes del cambio', () => {
  const fx = JSON.parse(readFileSync('tests/fixtures/trazas-v1.json', 'utf8'));
  for (const f of fx) {
    const r = jugarPartida({ semilla: f.semilla, dia: f.dia, politica: f.politica, reglas: 1 });
    assert.equal(huella(r), JSON.stringify({ meses: f.meses, final: f.final }), `${f.semilla || 'día ' + f.dia} · ${f.politica}`);
  }
});

test('qué partidas usan reglas v2', () => {
  m.mNewRun('', m.DIA_V2 - 1); assert.equal(m.G.reglas, 1, 'el reto anterior a DIA_V2 no cambia');
  m.mNewRun('', m.DIA_V2); assert.equal(m.G.reglas, 2);
  m.mNewRun('LIBRE', 0); assert.equal(m.G.reglas, 2, 'partidas libres y de agentes');
  m.mNewRun('FORM', 0); m.G.lv = 1; try { m.mStartRun(0); } catch (e) { /* la formación necesita la interfaz */ }
  assert.equal(m.G.reglas, 1, 'la formación sigue en v1');
});

test('determinismo: misma semilla y mismas decisiones, misma partida (y mismas tiradas)', () => {
  for (const s of ['DET1', 'DET2', 'DET3']) for (const p of ['equilibrada', 'max']) {
    const a = jugarPartida({ semilla: s, politica: p }), b = jugarPartida({ semilla: s, politica: p });
    assert.equal(huella(a), huella(b));
    assert.equal(JSON.stringify(a.G.tiradas), JSON.stringify(b.G.tiradas));
    assert.equal(JSON.stringify(a.G.diario), JSON.stringify(b.G.diario));
  }
});

test('partidas completas de doce meses, de punta a punta, sin navegador', () => {
  const finales = {};
  for (let i = 0; i < 40; i++) {
    const r = jugarPartida({ semilla: 'COMPLETA' + i });
    assert.ok(['win', 'cuota', 'veto', 'purpura'].includes(r.final.kind), r.final.kind);
    assert.ok(r.meses.length >= 1 && r.meses.length <= 12);
    if (r.final.kind === 'win') assert.equal(r.meses.length, 12);
    finales[r.final.kind] = (finales[r.final.kind] || 0) + 1;
  }
  assert.ok(Object.keys(finales).length >= 2, 'hay victorias y derrotas: ' + JSON.stringify(finales));
});

// Recorre una partida v2 mes a mes y comprueba invariantes en cada paso
function recorrer(semilla, alMes) {
  m.mNewRun(semilla, 0); m.G.agent = true; m.mStartRun(0); m.mStartMonth();
  for (let k = 0; k < 13; k++) {
    alMes(m.G);
    if (m.G.qq) { const ev = m.mOpenEvent(m.G.qq[0]); if (ev) m.mAnswerEvent(!m.APOLOGY[ev.id]); }
    const j = elegirJugada(m, 'equilibrada'); if (!j) return;
    for (const x of j.sel) m.mPlace(x.i, x.d);
    const R = m.mScore(), ap = m.mApply(R);
    let out = m.mOutcome(R.T, R.q, ap.vetoF);
    if (out === 'elec') { m.G.elec = m.electionData(R.T, R.q); out = m.G.elec.win ? 'win' : 'cuota'; }
    if (out !== 'next') { m.mVerdict(out, ap.vetoF); return; }
    alMes(m.G, m.mOffers());
    m.mTakeOffer(0); m.mNextMonth();
  }
}

test('la bolsa: robo sin reemplazo y composición coherente con el mazo', () => {
  for (let i = 0; i < 25; i++) {
    let vistos = 0;
    recorrer('BOLSA' + i, (G, ofertas) => {
      if (ofertas) return;
      const deck = G.deck.map(c => c.uid), hand = G.hand.map(c => c.uid);
      const todos = [...hand, ...G.bolsa, ...G.descarte];
      assert.equal(new Set(todos).size, todos.length, 'ningún meme está en dos sitios');
      assert.deepEqual([...todos].sort((a, b) => a - b), [...deck].sort((a, b) => a - b), 'mano + bolsa + descarte = mazo');
      const info = m.bolsaInfo();
      assert.equal(info.quedan, G.bolsa.length);
      assert.equal(info.familias.reduce((a, b) => a + b, 0), G.bolsa.length);
      vistos++;
    });
    assert.ok(vistos >= 1);
  }
});

test('la bolsa: un meme no vuelve a salir hasta que se baraja el descarte', () => {
  let meses = 0;
  for (let i = 0; i < 25; i++) {
    let salidos = new Set(), barajes = 0;
    recorrer('SINREPETIR' + i, (G, ofertas) => {
      if (ofertas) return;
      const hand = G.hand.map(c => c.uid);
      if ((G.barajes || 0) === barajes) { for (const u of hand) assert.ok(!salidos.has(u), 'un meme salió dos veces en el mismo ciclo'); meses++; }
      else { barajes = G.barajes || 0; salidos = new Set(); }
      hand.forEach(u => salidos.add(u));
    });
  }
  assert.ok(meses > 20, meses + ' meses sin barajar comprobados');
});

test('pronóstico: el leak y la censura anunciados son los que llegan', () => {
  let comprobados = 0, censuras = 0;
  for (let i = 0; i < 40; i++) {
    let prox = null;
    recorrer('PRONO' + i, (G, ofertas) => {
      if (ofertas) return;
      if (prox && prox.mes === G.month) {
        assert.equal(G.leak.d, prox.leak.d); comprobados++;
        if (prox.ban >= 0) { assert.equal(G.banned, prox.ban); censuras++; }
      }
      prox = G.prox ? JSON.parse(JSON.stringify(G.prox)) : null;
    });
  }
  assert.ok(comprobados > 100 && censuras > 0, `${comprobados} leaks y ${censuras} censuras`);
});

test('premio con garantía: un meme encaja con el leak anunciado', () => {
  let premios = 0;
  for (let i = 0; i < 30; i++) recorrer('PREMIO' + i, (G, ofertas) => {
    if (!ofertas || !G.prox || G.offerElite) return;
    const enc = ofertas.filter(o => o.k === 'card' && o.encaja != null);
    assert.equal(enc.length, 1, 'un meme marcado');
    assert.equal(enc[0].encaja, G.prox.leak.d);
    assert.ok(m.M[enc[0].r[2]][enc[0].encaja] >= 1, 'y de verdad encaja');
    premios++;
  });
  assert.ok(premios > 100);
});

test('garantía de censura: con la familia prohibida, la mano trae al menos 3 memes jugables si la bolsa los tiene', () => {
  let casos = 0;
  for (let i = 0; i < 400 && casos < 40; i++) {
    m.mNewRun('CENSURA' + i, 0); if (m.G.boss.id !== 'profeta') continue;
    recorrer('CENSURA' + i, (G, ofertas) => {
      if (ofertas || G.banned < 0) return;
      const jugables = G.hand.filter(c => c.lin !== G.banned).length;
      const enBolsa = G.bolsa.filter(u => G.deck.find(c => c.uid === u).lin !== G.banned).length;
      assert.ok(jugables >= 3 || enBolsa === 0, `mano con ${jugables} jugables y ${enBolsa} en la bolsa`);
      casos++;
    });
  }
  assert.ok(casos > 0);
});

test('registro de tiradas y diario', () => {
  const r = jugarPartida({ semilla: 'REGISTRO' });
  const t = r.G.tiradas;
  for (const tipo of ['rival', 'candidatos', 'mazo inicial', 'leak', 'contra-meme', 'mano', 'pronóstico', 'premios']) assert.ok(t.some(x => x.tipo === tipo), tipo);
  for (let mes = 1; mes <= r.meses.length; mes++) assert.ok(t.some(x => x.mes === mes && x.tipo === 'mano'), 'mano del mes ' + mes);
  assert.ok(t.every((x, i) => x.n === i + 1 && typeof x.rs === 'number'));
  const prev = m.G; m.G = r.G;
  const txt = m.registroTexto(), diario = m.diarioTexto();
  m.G = prev;
  assert.match(txt, /^Corruptópolis · registro de tiradas · semilla REGISTRO · reglas v2\n/);
  assert.equal(txt.split('\n').length, t.length + 1);
  const meses = r.G.diario.filter(d => !d.fin);
  assert.equal(meses.length, r.meses.length);
  assert.ok(meses.every(d => d.lineas.length >= 2 && d.lineas.length <= 4));
  assert.ok(r.G.diario.at(-1).fin);
  assert.match(diario, /^1\. Oct 2031: /);
});

test('la elección no tiene dado: gana quien llega a la cuota', () => {
  for (let i = 0; i < 30; i++) {
    const r = jugarPartida({ semilla: 'URNAS' + i, politica: 'max' });
    const ult = r.meses.at(-1);
    if (r.meses.length === 12 && r.final.kind !== 'veto') assert.equal(r.final.kind === 'win' || r.final.kind === 'purpura', ult.T >= ult.q);
  }
});

test('balance v2: curva de cuota calibrada (y la v1 intacta)', () => {
  const q = (reglas, mes) => { m.mNewRun('CUOTA', 0); m.G.reglas = reglas; m.mStartRun(0); m.G.month = mes; m.G.cur = { q: 1 }; m.G.adv = []; return m.quota(mes); };
  assert.deepEqual([1, 4, 8, 12].map(k => q(1, k)), [180, 630, 2640, 13810]);
  assert.deepEqual([1, 4, 8, 12].map(k => q(2, k)), [1300, 2630, 5270, 10130]);
  // con la política «equilibrada» se gana a menudo pero no siempre; con «novato», casi nunca
  const tasa = pol => { let w = 0; for (let i = 0; i < 80; i++) if (jugarPartida({ semilla: 'BALANCE' + i, politica: pol }).final.kind === 'win') w++; return w / 80; };
  const eq = tasa('equilibrada'), nov = tasa('novato');
  assert.ok(eq >= 0.3 && eq <= 0.65, 'equilibrada ' + eq);
  assert.ok(nov <= 0.2, 'novato ' + nov);
});

test('autoguardado: la partida pasa por JSON a mitad de mes y sigue idéntica', () => {
  const h = r => huella(r) + JSON.stringify([r.G.tiradas, r.G.evolved, r.G.adv]);
  for (const reglas of [1, 2]) for (const p of ['equilibrada', 'novato']) for (let i = 0; i < 15; i++) {
    const a = jugarPartida({ semilla: 'GUARDA' + i, politica: p, reglas }), b = jugarPartida({ semilla: 'GUARDA' + i, politica: p, reglas, guardar: true });
    assert.equal(h(b), h(a), `GUARDA${i} · ${p} · v${reglas}`);
  }
  // mRestore vuelve a enlazar la mano y el mapa con las cartas del mazo
  m.mNewRun('ENLACE', 0); m.mStartRun(0); m.mStartMonth(); m.mPlace(0, m.G.hand[0].home ?? 0);
  const g = m.mRestore(JSON.parse(JSON.stringify(m.G)));
  assert.ok(g.hand.every(c => g.deck.includes(c)) && g.placed.every(x => g.deck.includes(x.card)));
});

// El truco con el Régimen (reglas v2)
function cantos(jefe, n) {
  const c = { verdad: [0, 0, 0], total: [0, 0, 0], senaV: [0, 0], senaF: [0, 0] };
  for (let i = 0, hechos = 0; hechos < n && i < n * 6; i++) {
    m.mNewRun('TRUCO' + jefe + i, 0); if (m.G.boss.id !== jefe) continue; hechos++;
    m.mStartRun(0);
    for (let mes = 1; mes <= 12; mes++) {
      m.G.month = mes; m.G.phase = 'play'; m.mStartMonth();
      const k = m.G.canto, t = mes <= 4 ? 0 : mes <= 8 ? 1 : 2;
      c.total[t]++; if (k.verdad) c.verdad[t]++;
      assert.equal(k.verdad, k.decl === m.G.counter, 'verdad = cantó donde cae');
      assert.notEqual(k.decl, -1);
      if (k.verdad) { c.senaV[1]++; if (k.sena === k.decl) c.senaV[0]++; } else { c.senaF[1]++; if (k.sena === k.decl) c.senaF[0]++; }
      assert.equal(m.contraVisto(), k.decl, 'mientras no se revela, se ve lo cantado');
    }
  }
  return c;
}
test('truco: la tasa de farol medida queda a ±5 puntos de la declarada (dos jefes) y la seña acierta el 70 %', () => {
  for (const jefe of ['profeta', 'desaforado']) {
    const c = cantos(jefe, 400);
    for (let t = 0; t < 3; t++) {
      const medida = 1 - c.verdad[t] / c.total[t];
      assert.ok(Math.abs(medida - m.FAROL[jefe][t]) <= 0.05, `${jefe} tramo ${t + 1}: ${(medida * 100).toFixed(1)} % frente a ${m.FAROL[jefe][t] * 100} %`);
    }
    assert.ok(Math.abs(c.senaV[0] / c.senaV[1] - 0.7) <= 0.05, 'seña con verdad');
    assert.ok(Math.abs(c.senaF[0] / c.senaF[1] - 0.3) <= 0.05, 'seña con farol');
  }
});

test('truco: querer, no querer, tu canto y el farol que cobra la Iglesia', () => {
  let mentiras = 0, verdades = 0;
  for (let i = 0; i < 200 && (mentiras < 5 || verdades < 5); i++) {
    m.mNewRun('QUIERO' + i, 0); m.mStartRun(0); m.mStartMonth();
    const k = m.G.canto, od = m.G.odio.slice(), real = m.G.counter;
    const r = m.mQuerer(true);
    assert.equal(m.mQuerer(false), null, 'se quiere una vez');
    assert.equal(m.contraVisto(), real, 'queriendo, se ve dónde cae');
    if (k.verdad) { verdades++; assert.equal(m.G.odio[k.decl], od[k.decl] + 2); }
    else { mentiras++; assert.equal(r.real, real); assert.equal(m.G.odio.reduce((a, b) => a + b, 0), od.reduce((a, b) => a + b, 0) - r.baja); }
  }
  assert.ok(mentiras >= 5 && verdades >= 5);
  // no querer: nada cambia y se revela al lanzar
  m.mNewRun('NOQUIERO', 0); m.mStartRun(0); m.mStartMonth();
  const od = m.G.odio.slice(); m.mQuerer(false);
  assert.deepEqual(m.G.odio, od); assert.equal(m.G.canto.visto, false);
  m.mPlace(0, 0); m.mScore(); assert.equal(m.G.canto.visto, true); assert.equal(m.contraVisto(), m.G.counter);
  // tu canto: te creen y mueven el contra-meme; si no vas, la Iglesia cobra y dejan de creerte
  m.mNewRun('FAROL', 0); m.mStartRun(0); m.mStartMonth();
  const destino = (m.G.counter + 1) % 6, otro = (destino + 1) % 6;
  assert.equal(m.mCantar(destino).creido, true); assert.equal(m.G.counter, destino);
  const igl = m.G.odio[2];
  const i0 = m.G.hand.findIndex((c, i) => !m.mPlaceError(i, otro)); m.mPlace(i0, otro);
  const R = m.mScore(); m.mApply(R);
  assert.equal(m.G.canto.yo.cumplido, false); assert.equal(m.G.creible, false);
  assert.equal(m.G.odio[2], otro === 2 ? m.G.odio[2] : Math.max(0, igl - 1) + 1, 'la Iglesia cobra el farol');
  // al mes siguiente no te creen; si cantas y cumples, vuelven a creerte
  m.G.phase = 'play'; m.G.month++; m.mStartMonth();
  const antes = m.G.counter; assert.equal(m.mCantar(otro).creido, false); assert.equal(m.G.counter, antes);
  const i1 = m.G.hand.findIndex((c, i) => !m.mPlaceError(i, otro)); m.mPlace(i1, otro); m.mApply(m.mScore());
  assert.equal(m.G.creible, true);
});

test('truco: solo en reglas v2', () => {
  m.mNewRun('V1TRUCO', 0); m.G.reglas = 1; m.mStartRun(0); m.mStartMonth();
  assert.equal(m.G.canto, null); assert.equal(m.contraVisto(), m.G.counter);
  assert.equal(m.mQuerer(true), null); assert.equal(m.mCantar(0), null);
});
