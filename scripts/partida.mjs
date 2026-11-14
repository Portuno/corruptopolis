// Corruptópolis · una partida completa por terminal, sin navegador.
//
// Usa el mismo motor que el juego (src/motor.js cargado como en el servidor) y una política sencilla
// y determinista: con la misma semilla y la misma política, la partida es siempre idéntica.
// Sirve para reproducir errores, repetir una partida buena y correr miles de partidas de balance.
//
// Uso:
//   node scripts/partida.mjs                      # semilla al azar, política «equilibrada»
//   node scripts/partida.mjs --semilla PRUEBA1 --politica max
//   node scripts/partida.mjs --dia 40             # el reto del día 40
//   node scripts/partida.mjs --muchas 500         # 500 partidas y un resumen (balance)
//   node scripts/partida.mjs --semilla X --tiradas   # además, el registro de tiradas
//   node scripts/partida.mjs --semilla X --reglas 1  # con las reglas v1 (sin bolsa ni pronóstico)
import { pathToFileURL } from 'node:url';
import { motor } from '../api/_lib/motor.js';

// Política: prueba combinaciones de las mejores jugadas (meme × distrito) sin llegar al veto.
//   novato     → los primeros memes de la mano, cada uno en su mejor distrito
//   max        → la de más impacto
//   equilibrada → si alguna pasa la cuota con margen (+15 %), la de menos odio; si no, la de más impacto
export function elegirJugada(m, politica = 'equilibrada') {
  const G = m.G, opts = [];
  // novato: los primeros memes de la mano, cada uno en su mejor distrito (sin pensar en combos ni en el odio que viene)
  if (politica === 'novato') {
    const od = G.odio.slice(), sel = [];
    for (let i = 0; i < G.hand.length && sel.length < m.maxPlays(); i++) {
      let b = null; for (let d = 0; d < 6; d++) { if (m.mPlaceError && m.mPlaceError(i, d)) continue; const s = m.cardScore(G.hand[i], d); if (od[d] + s.o >= m.vetoAt()) continue; if (!b || s.h * s.v > b.k) b = { i, d, o: s.o, k: s.h * s.v }; }
      if (b) { sel.push(b); od[b.d] += b.o; }
    }
    return sel.length ? { sel, T: m.turnScore(sel.map(x => ({ card: G.hand[x.i], d: x.d }))).T } : null;
  }
  G.hand.forEach((c, i) => { for (let d = 0; d < 6; d++) { if (m.mPlaceError && m.mPlaceError(i, d)) continue; const s = m.cardScore(c, d); opts.push({ i, d, o: s.o, k: s.h * s.v }); } });
  opts.sort((a, b) => b.k - a.k);
  const top = opts.slice(0, 10), n = m.maxPlays(), q = m.isElection() ? 0 : m.quota(G.month);
  let best = null;
  const rec = (start, sel) => {
    if (sel.length) {
      const od = G.odio.slice(); sel.forEach(x => { od[x.d] += x.o; });
      const maxo = Math.max(...od);
      if (maxo < m.vetoAt()) {
        const R = m.turnScore(sel.map(x => ({ card: G.hand[x.i], d: x.d })));
        const holgada = q && R.T >= q * 1.15;
        const score = politica === 'max' || !holgada ? R.T : 1e12 - maxo * 1e9 - R.T;
        if (!best || score > best.score) best = { score, sel: sel.slice(), T: R.T };
      }
    }
    if (sel.length >= n) return;
    for (let j = start; j < top.length; j++) { if (sel.some(x => x.i === top[j].i)) continue; sel.push(top[j]); rec(j + 1, sel); sel.pop(); }
  };
  rec(0, []);
  return best;
}

// Juega de punta a punta. Devuelve un resumen por mes y el veredicto.
// guardar: true → la partida pasa por JSON (como el autoguardado del navegador) al empezar cada mes,
// con las jugadas puestas antes de lanzar y en la pantalla de premios. Tiene que dar la misma partida.
export function jugarPartida({ semilla = 'TERMINAL', dia = 0, politica = 'equilibrada', candidato = 0, agente = true, reglas, guardar = false } = {}) {
  const m = motor();
  const prev = m.G;
  const recargar = () => { if (guardar) m.G = m.mRestore(JSON.parse(JSON.stringify(m.G))); };
  try {
    m.mNewRun(semilla, dia); m.G.agent = agente; if (reglas) m.G.reglas = reglas;
    m.mStartRun(candidato); m.mStartMonth();
    const meses = [];
    for (let k = 0; k < 14; k++) {
      recargar();
      let G = m.G;
      // ??? : si hay, se atiende el primero y se acepta (salvo los que son pedir perdón)
      // misión (v2): el arreglo se atiende siempre que aparece (las políticas no persiguen los pasos a propósito)
      if (G.qQuest != null && politica !== 'novato') { if (m.mOpenEvent(G.qQuest)) m.mAnswerEvent(true); }
      if (G.qq) { const ev = m.mOpenEvent(G.qq[0]); if (ev) m.mAnswerEvent(!m.APOLOGY[ev.id]); }
      // el truco (v2): «novato» nunca quiere; las otras quieren cuando la seña no coincide con lo cantado
      if (G.canto && G.canto.querido == null) m.mQuerer(politica !== 'novato' && G.canto.sena !== G.canto.decl);
      const j = elegirJugada(m, politica);
      if (!j) { const v = m.mVerdict('cuota', -1); return { semilla: G.seed, politica, meses, final: v, G }; }
      // colocar de mayor a menor índice no hace falta: mPlace usa índices de la mano, que no cambia al colocar
      for (const x of j.sel) m.mPlace(x.i, x.d);
      recargar(); G = m.G;
      const mano = G.hand.map(c => c.id);
      const R = m.mScore(); const ap = m.mApply(R);
      let out = m.mOutcome(R.T, R.q, ap.vetoF);
      meses.push({ mes: G.month, mano, bolsa: m.bolsaInfo ? m.bolsaInfo() : null, jugadas: j.sel.map(x => `${G.hand[x.i].id}@${m.D[x.d].n}`), T: R.T, q: R.q, odio: G.odio.slice(), leak: G.leak.d, contra: G.counter });
      if (out === 'elec') { G.elec = m.electionData(R.T, R.q); out = G.elec.win ? 'win' : 'cuota'; }
      if (out !== 'next') { const v = m.mVerdict(out, ap.vetoF); return { semilla: G.seed, politica, meses, final: v, G }; }
      m.mOffers(); recargar(); m.mTakeOffer(0); m.mNextMonth();
    }
    throw new Error('la partida no terminó en 14 meses');
  } finally { m.G = prev; }
}

function args() {
  const a = process.argv.slice(2), o = {};
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; }
  return o;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const o = args();
  const politica = o.politica || 'equilibrada';
  if (o.muchas) {
    const n = +o.muchas, fin = {}, porMes = {};
    for (let i = 0; i < n; i++) {
      const r = jugarPartida({ semilla: 'BAL' + i, politica, reglas: o.reglas ? +o.reglas : undefined });
      fin[r.final.kind] = (fin[r.final.kind] || 0) + 1;
      for (const x of r.meses) (porMes[x.mes] = porMes[x.mes] || []).push(x);
    }
    const med = a => a.slice().sort((p, q) => p - q)[Math.floor(a.length / 2)];
    console.log(`${n} partidas · política ${politica} · finales ${JSON.stringify(fin)}`);
    for (const [mes, xs] of Object.entries(porMes)) console.log(`mes ${mes.padStart(2)}  cuota ${String(med(xs.map(x => x.q))).padStart(6)}  impacto/cuota ×${med(xs.map(x => x.T / x.q)).toFixed(2)}  odio máx ${med(xs.map(x => Math.max(...x.odio)))}`);
  } else {
    const semilla = o.semilla || (o.dia ? '' : 'T' + Date.now().toString(36).toUpperCase());
    const r = jugarPartida({ semilla, dia: +o.dia || 0, politica, reglas: o.reglas ? +o.reglas : undefined });
    const m = motor();
    console.log(`Semilla ${r.semilla} · política ${politica} · ${r.G.cand.name} contra ${r.G.boss.n}\n`);
    for (const x of r.meses) console.log(`${m.MONTHS[x.mes - 1].padEnd(9)} impacto ${String(x.T).padStart(7)} / cuota ${String(x.q).padStart(6)}  odio ${x.odio.join(' ')}  ${x.jugadas.join(', ')}`);
    console.log(`\n${r.final.verdict} · ${r.final.puntos} puntos`);
    if (r.G.diario) { console.log('\nDiario:'); const pg = m.G; m.G = r.G; console.log(m.diarioTexto()); m.G = pg; }
    if (o.tiradas && m.registroTexto) { const prevG = m.G; m.G = r.G; console.log('\n' + m.registroTexto()); m.G = prevG; }
  }
}
