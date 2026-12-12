/* Corruptópolis · Formación del MCC (niveles 1–3) y guía paso a paso
 *
 * Tres partidas guiadas antes del juego libre (nivel 4):
 *   1. Tres meses, dos distritos, mano fija de 5 memes. Termina en veto por odio.
 *   2. Cuatro meses, de 3 distritos se abre uno por mes, memes nuevos. Termina en la
 *      contraofensiva del primer jefe (mes 4): cuota imposible y visible.
 *   3. Campaña completa hasta las elecciones. El Régimen gana el recuento.
 * El avance va en S.camp (0–3), separado de la XP. Las partidas guiadas no cuentan
 * para el ranking, la XP ni el historial.
 *
 * Usa las variables del motor (G, S, D, POOL…) solo dentro de funciones: este archivo
 * se carga antes que el motor.
 */

/* ---------- avance ---------- */
const LV_FREE = 4; // nivel en el que empieza el juego libre
const LV3 = { mes: 0.45, sube: 0.025, urnas: 0.85 }; // nivel 3: cuota = fracción de la mejor jugada posible del mes: 45 % en el mes 1, +2,5 puntos por mes; 85 % en las urnas (ver lvAfterDeal)
function normCamp(s) {
  if (!s) return s;
  s.camp = Math.max(0, Math.min(3, s.camp | 0));
  // Una sola vez: quien ya jugaba antes de la formación entra directo al nivel 4.
  // Después, jugar el reto del día o una semilla durante la formación no la salta.
  if (!s.campV) { if (s.runs > 0 || s.tutDone || (s.xp || 0) > 0) s.camp = 3; s.campV = 1; }
  return s;
}
function campDone() { return (S.camp | 0) >= 3; }
function nivelActual() { return campDone() ? LV_FREE + gLevel() : (S.camp | 0) + 1; }
function dispLv(xpLv) { return LV_FREE + xpLv; }

/* ---------- guion de cada nivel ---------- */
// Mano fija del nivel 1. Elegida con una búsqueda exhaustiva de todas las partidas posibles:
// con estas cuotas, en el mes 3 ninguna jugada que llegue a la cuota se salva del veto
// (la mejor jugada sin veto da como mucho ~3.100; la mejor con veto, 5.400 o más).
// Sin parejas de evolución, para que la mano no cambie.
const LV1_HAND = ['casta', 'troll', 'andorra', 'ecce', 'mapache'];
const LV = {
  1: { months: 3, open: [1, 4], boss: 'desaforado', fixedCand: true, quotas: [300, 1200, 4000],
       leak: [1, 4, 1], evMonths: [] },
  2: { months: 4, open: [1, 4, 0], opens: [5, 2, 3], boss: 'profeta', evMonths: [3] },
  3: { months: 12, boss: 'desaforado' }
};

function startLevel(n) {
  const L = LV[n]; if (!L) return;
  if (typeof hideTip === 'function') hideTip();
  const seed = 'NIVEL' + n;
  G = { rs: seedHash(seed), seed, daily: 0, lv: n };
  G.boss = BOSSES.find(b => b.id === L.boss) || BOSSES[0];
  const tr = shuffle(TRAITS.slice()), fl = shuffle(FLAWS.filter(f => f.id !== 'pasado')), pa = shuffle(PARTY.slice()), sl = shuffle(SLOGAN.slice()), hm = shuffle([0, 1, 2, 3, 4, 5]);
  G.cands = [0, 1, 2].map(i => ({ name: pick(FIRST) + ' ' + pick(LAST), party: pa[i], slogan: sl[i], face: randFace(), home: hm[i], trait: tr[i], flaw: fl[i], pastD: ri(6), bio: `${pick(BIO_A)} ${pick(BIO_B)} ${pick(BIO_C)}` }));
  if (L.fixedCand) {
    // nivel 1: candidata fija, sin pantalla de elección
    G.cands[0] = Object.assign(G.cands[0], { home: 4, trait: TRAITS.find(t => t.id === 'orador'), flaw: FLAWS.find(f => f.id === 'bocon') });
    startRun(0);
    return;
  }
  renderCand(); $('#mode-msg').textContent = '';
  $('#cand-eye').textContent = tt(n === 2 ? 'form.cand.n2' : 'form.cand.n3');
  show('cand');
}
// Llamado por startRun() antes del primer mes
function lvSetup() {
  const L = LV[G.lv];
  G.gd = { key: '', i: 0, note: '', warn: '', idle: 0, miss: 0, vetoOk: false, tries: 0 };
  G.open = L.open ? L.open.slice() : null;
  if (G.lv === 1) {
    G.fixed = LV1_HAND.map(id => mk(POOL.find(r => r[0] === id), G.uid++));
    G.deck = G.fixed.slice();
    G.evMonths = [];
    G.adv = [];
  } else {
    G.deck = [];
    for (let l = 0; l < 6; l++) shuffle(POOL.filter(r => r[2] === l && STARTERS.has(r[0]))).slice(0, 2).forEach(r => G.deck.push(mk(r, G.uid++)));
    if (L.evMonths) G.evMonths = L.evMonths.slice();
  }
}
// Llamado por startMonth() antes de repartir
function lvMonth() {
  const L = LV[G.lv];
  if (G.lv === 2 && G.month > 1 && L.opens[G.month - 2] != null && !G.open.includes(L.opens[G.month - 2])) {
    G.open.push(L.opens[G.month - 2]); G.justOpened = L.opens[G.month - 2];
  } else G.justOpened = null;
  if (G.open) {
    const op = G.open;
    if (L.leak) G.leak.d = L.leak[G.month - 1];
    else if (!op.includes(G.leak.d)) G.leak.d = op[(G.month * 7) % op.length];
    // el contra-meme del jefe cae fuera del tablero en el nivel 1
    if (G.lv === 1) G.counter = 0;
    else if (!op.includes(G.counter)) G.counter = op.find(d => d !== G.leak.d);
    if (G.qq) { const a = op[G.month % op.length], b = op[(G.month + 1) % op.length]; G.qq = a === b ? null : [a, b]; }
  }
  if (G.lv === 1) G.swaps = 0;
  if (G.lv === 2 && G.month === 4) { G.swaps = 0; G.qq = null; }
  G.mercy = false;
  G.gd.key = ''; G.gd.i = 0; G.gd.warn = ''; G.gd.vetoOk = false; G.gd.tries = 0;
  G.gd.steps = lvScript(G.lv, G.month);
}
// Tras repartir: en el mes 4 del nivel 2 la cuota se fija por encima de la mejor jugada posible
function lvAfterDeal() {
  // Nivel 3 (12 dic 2026): la cuota sale de la mejor jugada posible con la mano que te tocó.
  // Meses 1–11: del 45 % (mes 1) al 70 % (mes 11) de esa jugada, o la curva de siempre si pide más. Mes 12: la cuota secreta
  // es el 85 % de la mejor jugada sin veto, fijada antes de la encuesta: la encuesta la mide a ella y se puede ganar.
  if (G.lv === 3) {
    G.q3 = null;
    const base = quota(G.month), b = lvBest(0, true).ok || lvBest(1e12).any, mejor = b ? b.T : 0;
    if (G.month < 12) G.q3 = Math.max(base, Math.round(mejor * (LV3.mes + LV3.sube * (G.month - 1)) / 10) * 10);   // del 45 % al 70 %
    else G.q3 = Math.max(100, Math.round(mejor * LV3.urnas / 100) * 100);   // sin suelo: siempre se puede ganar
    G.q3m = G.month;
    if (G.month === 12) G.elecQ = G.q3;
  }
  if (G.lv === 2 && G.month === 4) {
    G.q4 = null;
    const base = quota(4), best = lvBest(1e12).any;
    G.q4max = best ? best.T : 0;
    G.q4 = Math.max(base, Math.ceil(G.q4max * 1.35 / 100) * 100);
  }
}
function lvQuota(m, q) {
  const L = LV[G.lv];
  if (G.lv === 1) return L.quotas[m - 1] || q;
  if (G.lv === 2 && m === 4 && G.month === 4 && G.q4) return G.q4;
  if (G.lv === 3 && G.q3 && m === G.q3m) return G.q3;
  return Math.round(q * (L.qMul || 1) / 10) * 10;
}
function lvLastMonth() { return G.month >= LV[G.lv].months; }

/* ---------- búsqueda de jugadas (pistas, misericordia, cuota imposible) ---------- */
function lvPlays(hand, open, maxN) {
  const out = [], n = hand.length, ds = open || [0, 1, 2, 3, 4, 5];
  const rec = (start, cur) => {
    if (cur.length) out.push(cur.slice());
    if (cur.length >= maxN) return;
    for (let i = start; i < n; i++) for (const d of ds) { cur.push({ card: hand[i], d }); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
}
function lvEval(placed) {
  const R = turnScore(placed);
  const touched = new Set(R.ev.map(e => e.d));
  const odio = G.odio.slice();
  R.ev.forEach(e => { odio[e.d] += e.o; });
  for (let i = 0; i < odio.length; i++) if (!touched.has(i)) odio[i] = Math.max(0, odio[i] - 1);
  const veto = odio.some(o => o >= VETO);
  return { T: R.T, veto, odio, placed };
}
// byT: entre las jugadas sin veto, la de más habla (para las elecciones); si no, la que menos odio quema
function lvBest(q, byT) {
  let bestOk = null, bestAny = null;
  for (const p of lvPlays(G.hand, G.open, maxPlays())) {
    const r = lvEval(p);
    if (!bestAny || r.T > bestAny.T) bestAny = r;
    if (!r.veto && r.T >= q) {
      const cost = r.placed.reduce((a, x) => a + cardScore(x.card, x.d).o, 0);
      if (!bestOk || (byT ? r.T > bestOk.T : (cost < bestOk.cost || (cost === bestOk.cost && r.T > bestOk.T)))) bestOk = Object.assign(r, { cost });
    }
  }
  return { ok: bestOk, any: bestAny };
}
function playTxt(r) { return r.placed.map(x => tt('form.jugada', { meme: esc(x.card.name), d: D[x.d].n })).join(', '); }

/* ---------- lanzar: ayudas y desenlaces ---------- */
function lvCanLaunch() {
  G.mercy = false;
  const gd = G.gd, st = lvStep();
  if (st && st.k !== 'launch' && st.k !== 'free') { lvSay(tt(st.k === 'next' ? 'form.aviso.lee_primero' : 'form.aviso.sigue_paso')); return false; }
  if (G.lv === 2 && G.month === 4) return true; // la contraofensiva se lanza igual
  const q = quota(G.month), r = lvEval(G.placed), elec = isElection();
  if (G.lv === 1 && G.month === 3 && r.T < q) {
    lvSay(tt('form.aviso.falta_n1', { x: q - r.T, q }), 'warn', 'quota');
    return false;
  }
  let mercy = false;
  if (!elec && r.T < q) {
    if (lvBest(q).ok) {
      lvSay(tt('form.aviso.falta', { x: q - r.T }), 'warn', 'quota');
      return false;
    }
    mercy = true; // no hay jugada que llegue sin veto: el Régimen deja pasar el mes
  }
  if (r.veto) {
    const d = r.odio.findIndex(o => o >= VETO);
    if (G.lv === 1 && G.month === 3) {
      if (gd.vetoOk) return true;
      gd.vetoOk = true; gd.tries++;
      lvSay(tt('form.aviso.veto_n1', { d: D[d].n, o: r.odio[d] }), 'warn', 'dist:' + d);
      return false;
    }
    if (lvBest(elec ? 0 : q).ok) {
      lvSay(tt('form.aviso.veto', { d: D[d].n, o: r.odio[d] }), 'warn', 'dist:' + d);
      return false;
    }
    mercy = true;
  }
  G.mercy = mercy && G.lv !== 1;
  return true;
}
// Devuelve una función que termina el mes a su manera, o null para seguir el curso normal.
function lvOutcome(T, q, vetoF) {
  // Nivel 2: la contraofensiva del mes 4 cierra el nivel siempre (por cuota o, si alguien se pasa de odio, por veto)
  if (G.lv === 2 && G.month >= 4) { G.mercy = false; return vetoF >= 0 ? null : () => { sfx.lose(); endRun('cuota'); }; }
  if (G.mercy && (vetoF >= 0 || (T < q && !isElection()))) {
    G.mercy = false;
    G.odio = G.odio.map(o => Math.min(VETO - 1, o));
    if (isElection()) return () => runElection(T, lvElectionQ(T, q)); // a las urnas igual
    G.gd.note = tt('form.misericordia');
    return () => { const g = G; G.phase = 'between'; sfx.win(); banner(tt('form.banner_pasar'), 'var(--warn)'); setTimeout(() => { if (G !== g) return; tutHit('launch'); if (G.lv === 1) nextMonth(); else openReward(); renderCoach(); }, 700); };
  }
  G.mercy = false;
  // Nivel 1: si alguien aguanta el mes 3 sin veto (las pruebas dicen que no se puede), el nivel termina igual.
  if (G.lv === 1 && vetoF < 0 && lvLastMonth()) return () => { sfx.win(); endRun('lvok'); };
  return null;
}
// Tras cumplir el mes. El nivel 1 no tiene premios entre meses.
function lvAfterMonth(T, q, before) {
  G.gd.note = lvMonthNote(T, q, before);
  if (G.lv === 1) { const g = G; setTimeout(() => { if (G === g) nextMonth(); }, 200); return true; }
  return false;
}
function lvMonthNote(T, q, before) {
  const ch = G.odio.map((o, i) => ({ i, a: before[i], b: o })).filter(x => x.a !== x.b && (!G.open || G.open.includes(x.i)));
  const od = ch.length ? ' ' + tt('form.nota.odio', { lista: ch.map(x => `${D[x.i].n} ${nf(x.a)}→<b>${nf(x.b)}</b>`).join(', ') }) : '';
  return tt(T >= q * 2 ? 'form.nota.arrasaste' : 'form.nota.cumplida', { t: T, q }) + od;
}
function lvSplashExtra(kind, extra) {
  if (G.lv === 2 && kind === 'mid') return `${extra} ${tt('form.splash_q4', { q: G.q4 })}`;
  return extra;
}
// Nivel 3: la cuota secreta ya quedó fijada al repartir el mes 12 (lvAfterDeal); quota(12) la devuelve.
// Antes del 12 dic 2026 se calculaba después, un 10 % por encima de lo logrado: la derrota era segura y la encuesta mentía.
function lvElectionQ(T, q) { const Q = G.lv === 3 && G.elecQ ? G.elecQ : q; G.elecQ = Q; G.elecT = T; return Q; }

/* ---------- final de cada nivel ----------
 * Los textos viven en los catálogos (form.fin.<nivel>.*); aquí solo cuántos hay de cada lista. */
const LV_END = { 1: { learn: 3, opens: 5 }, 2: { learn: 3, opens: 3 }, 3: { learn: 3, opens: 4 } };
const lvLista = (n, k, cuantos) => Array.from({ length: cuantos }, (_, i) => tt(`form.fin.${n}.${k}.${i + 1}`)); // i18n: no
function lvEndSub(n) {
  if (n === 2) return tt('form.fin.2.sub', { boss: G.boss.n, q: G.q4 || 0, max: G.q4max || 0 });
  if (n === 3) return !G.elec ? tt('form.fin.3.sub_antes') : tt(G.elec.win ? 'form.fin.3.sub_gano' : 'form.fin.3.sub_urnas', { q: G.elecQ || 0, t: G.elecT || 0 });
  return tt('form.fin.1.sub');
}
function lvTrack(done) {
  return `<div class="lvtrack">${[1, 2, 3, 4].map(n => `<span class="${n <= done ? 'ok' : n === done + 1 ? 'now' : ''}"><b><em>${n <= done ? '✓' : n}</em></b>${n === 4 ? tt('form.track_libre') : tt('form.nivel_n', { n })}</span>`).join('<i></i>')}</div>`;
}
function lvEnd(kind) {
  const n = G.lv, E = LV_END[n];
  const first = (S.camp | 0) < n;
  if (n === 3 && (S.camp | 0) < 3) S.galNext4 = 1; // la primera partida libre la recibe Galturn
  S.camp = Math.max(S.camp | 0, n); save();
  $('#e-eye').textContent = tt('form.fin.eye', { n });
  $('#e-sub').textContent += ' ' + lvEndSub(n);
  $('#e-extra').innerHTML = `<div class="lvlearn"><div class="eyebrow">${tt('form.fin.aprendiste')}</div>${lvLista(n, 'learn', E.learn).map(t => `<div class="li">▸ ${t}</div>`).join('')}</div>`;
  $('#e-file').innerHTML = `<div class="eyebrow">${n < 3 ? tt('form.fin.se_abre_en', { n: n + 1 }) : tt('form.fin.se_abre_libre')}</div>
    <h3 style="font-size:24px">${n < 3 ? tt('form.nivel_n', { n: n + 1 }) : tt('form.campana_libre')}</h3>
    <div class="lvopens">${lvLista(n, 'open', E.opens).map(t => `<div>🔓 ${t}</div>`).join('')}</div>
    ${lvTrack(Math.max(S.camp | 0, n))}
    <div class="hint">${tt(first ? 'form.fin.completado' : 'form.fin.repetido')}</div>`;
  $('#b-again').textContent = n < 3 ? tt('form.btn_nivel', { n: n + 1 }) : tt('form.btn_libre');
  if ($('#e-enter')) $('#e-enter').textContent = n < 3 ? tt('form.enter_nivel', { n: n + 1 }) : tt('form.enter_libre');
  ['#b-share', '#b-same', '#b-rank2'].forEach(s => { const b = $(s); if (b) b.hidden = true; });
}
function lvEndSay(n) { const g = G; setTimeout(() => { if (G === g && curScreen === 'end') galSay(galTxt('nivel.' + n), 'end'); }, 900); }
function lvEndRestore() {
  $('#b-again').textContent = tt('ui.end.una-mas');
  if ($('#e-enter')) $('#e-enter').textContent = tt('ui.end.enter-una-mas');
  ['#b-share', '#b-same', '#b-rank2'].forEach(s => { const b = $(s); if (b) b.hidden = false; });
}
function lvNext() { const n = G && G.lv; if (n && n < 3) startLevel(n + 1); else newRun(); }
// JUGAR de la portada: mientras sea nivel 1, 2 o 3, la formación es obligatoria (también con semilla de un amigo:
// la semilla se queda guardada y se juega al llegar al nivel 4)
function playMain() {
  if (!campDone()) return startLevel((S.camp | 0) + 1);
  newRun();
}
function openLvPick() {
  const o = $('#lvpick'); if (!o) return;
  $('#lvpick-list').innerHTML = [1, 2, 3].map(n => `<button class="mbtn" data-lv="${n}"><span><span class="ml">${tt('form.nivel_n', { n })}</span><span class="ms">${tt('form.pick.' + n)}</span></span><span class="mk">▸</span></button>`).join('');
  o.hidden = false;
}

/* ---------- guía: pasos por nivel y mes ----------
 * t: texto del paso (se pide al dibujarlo); h: pista si el jugador se queda parado.
 * Los nombres de memes y distritos salen del paquete, nunca escritos aquí. */
function lvScript(n, m) {
  const A = 'casta', B = 'troll';
  const meme = id => esc((rowOf(id) || [])[1] || id);
  if (n === 1) {
    const [d1, d2] = LV[1].open;
    if (m === 1) return [
      { k: 'next', t: c => tt('form.n1.m1.hola', { cand: esc(G.cand.name) }) },
      { k: 'next', at: 'quota', t: c => tt('form.n1.m1.cuota', { q: quota(1) }) },
      { k: 'next', at: 'map', t: c => tt('form.n1.m1.mapa', { a: D[d1].n, b: D[d2].n }) },
      { k: 'sel', id: A, at: 'card:' + A, t: c => tt('form.n1.m1.sel_a', { meme: meme(A) }), h: tt('form.n1.m1.sel_a_h', { meme: meme(A) }) },
      { k: 'place', id: A, d: d1, at: 'dist:' + d1, t: c => tt('form.n1.m1.place_a', { d: D[d1].n }), h: tt('form.n1.m1.place_a_h', { d: D[d1].n }) },
      { k: 'sel', id: B, at: 'card:' + B, t: c => tt('form.n1.m1.sel_b', { meme: meme(B) }), h: tt('form.n1.m1.sel_b_h', { meme: meme(B) }) },
      { k: 'place', id: B, d: d2, at: 'dist:' + d2, t: c => tt('form.n1.m1.place_b', { d: D[d2].n }), h: tt('form.n1.m1.place_b_h', { d: D[d2].n }) },
      { k: 'launch', at: 'launch', t: c => tt('form.n1.m1.lanzar', { t: turnScore(G.placed).T, q: quota(1) }), h: tt('form.n1.m1.lanzar_h') }
    ];
    if (m === 2) return [
      { k: 'next', at: 'map', t: c => tt('form.n1.m2.odio') },
      { k: 'free', at: 'quota', t: c => tt('form.n1.m2.libre', { q: quota(2) }) }
    ];
    return [
      { k: 'next', at: 'map', t: c => tt('form.n1.m3.mapa', { q: quota(3) }) },
      { k: 'free', t: c => tt('form.n1.m3.libre') }
    ];
  }
  if (n === 2) {
    if (m === 1) return [
      { k: 'next', t: c => tt('form.n2.m1.intro') },
      { k: 'next', at: 'swap', t: c => tt('form.n2.m1.cambiar') },
      { k: 'next', at: 'rival', t: c => tt('form.n2.m1.rival', { boss: esc(G.boss.n) }) },
      { k: 'free', at: 'quota', t: c => tt('form.n2.m1.libre', { q: quota(1) }) },
      { k: 'reward', at: 'offers', t: c => tt('form.n2.m1.premio') }
    ];
    if (m === 2 || m === 3) {
      const s = [];
      if (G.justOpened != null) s.push({ k: 'next', at: 'dist:' + G.justOpened, t: c => tt('form.n2.abre', { d: D[G.justOpened].n }) });
      if (m === 3) {
        s.push({ k: 'event', at: 'qq', t: c => tt('form.n2.m3.evento'), h: tt('form.evento_h') });
        s.push({ k: 'free', t: c => tt('form.cuota_mes', { q: quota(3) }) });
      } else s.push({ k: 'free', t: c => tt('form.cuota_mes', { q: quota(2) }) });
      s.push({ k: 'reward', at: 'offers', t: c => tt('form.n2.premio') });
      return s;
    }
    return [
      { k: 'next', at: 'quota', t: c => tt('form.n2.m4.contra', { boss: esc(G.boss.n), q: G.q4, max: G.q4max }) },
      { k: 'free', at: 'launch', t: c => tt('form.n2.m4.lanza') }
    ];
  }
  // nivel 3: avisos solo en los momentos clave
  const s = [];
  if (m === 1) s.push({ k: 'next', t: c => tt('form.n3.intro') });
  if (ruleOn() && m < 12) s.push({ k: 'next', at: 'rival', t: c => tt('form.n3.regla', { t: esc(G.boss.t), regla: esc(G.boss.rule) }) });
  if (m === 11) s.push({ k: 'next', at: 'quota', t: c => tt('form.n3.m11') });
  if (m === 12) s.push({ k: 'next', at: 'quota', t: c => tt('form.n3.m12') });
  if (G.qq && !G.gdSeenQQ) {
    G.gdSeenQQ = true;
    s.push({ k: 'event', at: 'qq', t: c => tt('form.n3.evento'), h: tt('form.evento_h') });
  } else if (G.qq) s.push({ k: 'next', at: 'qq', t: c => tt('form.n3.evento_otra') });
  s.push({ k: 'free', t: c => '' });
  return s;
}
function lvAllowEvent() { const st = lvStep(); if (!st || st.k === 'event' || st.k === 'free') return true; lvSay(tt(st.k === 'next' ? 'form.aviso.lee_primero' : 'form.aviso.sigue_paso'), 'hint'); return false; }
function lvStep() { const gd = G && G.lv && G.gd; if (!gd || !gd.steps) return null; return gd.steps[gd.i] || null; }
function lvAdvance() { const gd = G.gd; if (window.MEDIR) { const st = lvStep() || {}; MEDIR('formacion_paso', { nivel: G.lv, mes: G.month, paso: gd.i, k: st.k || '', seg: G.t0 ? Math.round((Date.now() - G.t0) / 1000) : 0 }); } gd.i++; gd.key = ''; gd.warn = ''; gd.miss = 0; renderCoach(); }
function lvSay(t, kind, at) { if (!G || !G.lv) return; G.gd.warn = t; G.gd.warnKind = kind || 'warn'; G.gd.warnAt = at || null; G.gd.key = ''; renderCoach(); }

// Ganchos que usa el motor (mismo nombre que el tutorial anterior)
function tutAllowSel(card) {
  const st = lvStep(); if (!st) return true;
  if ((st.k === 'sel' || st.k === 'place') && st.id) {
    if (card.id === st.id) return true;
    G.gd.miss++; lvSay(G.gd.miss > 1 ? tt('form.aviso.esa_no_meme', { meme: esc(rowOf(st.id)[1]) }) : (st.h || tt('form.aviso.esa_no_carta')), 'hint');
    return false;
  }
  if (st.k === 'next') { lvSay(tt('form.aviso.lee_primero'), 'hint'); return false; }
  if (st.k === 'reward' || st.k === 'event') return false;
  return true;
}
function tutAllowPlace(card, d) {
  const st = lvStep(); if (!st) return true;
  if (st.k === 'place') {
    if (d === st.d && (!st.id || card.id === st.id)) return true;
    G.gd.miss++; lvSay(G.gd.miss > 1 ? tt('form.aviso.ese_no_dist', { d: D[st.d].n }) : (st.h || tt('form.aviso.ese_no_dist0')), 'hint');
    return false;
  }
  return st.k === 'free';
}
function tutAllowUnplace() { const st = lvStep(); return !st || st.k === 'free'; }
function tutHit(kind, arg) {
  if (!G || !G.lv) return;
  const st = lvStep();
  if (kind === 'place' && arg) {
    // La explicación tras cada jugada se retira cuando ya se entendió (seis jugadas sin avisos),
    // salvo que la jugada sea arriesgada o choque con el distrito.
    if (!G.gd.warn) G.gd.good = (G.gd.good || 0) + 1;
    const sc = cardScore(arg.card, arg.d), after = G.odio[arg.d] + pendOdio()[arg.d];
    const risky = after >= 9 || encaje(arg.card, arg.d) < 0;
    G.gd.note = (G.lv === 1 || (G.lv === 2 && G.gd.good <= 6) || risky) ? placeNote(arg.card, arg.d) : '';
  }
  if (kind === 'sel') G.gd.note = '';
  if (kind === 'unplace') G.gd.note = '';
  if (kind === 'event') {
    const ev = G.ev, d = G.evD, opt = ev ? (arg ? ev.si : ev.no) : null;
    G.gd.noteTalk = true; G.gd.ack = -1; G.gd.idle = 0; // la explicación del evento se cuenta en primer plano
    G.gd.note = opt ? tt('form.evento.elegiste', { op: esc(opt[0]), d: D[d].n, efecto: esc(evText(opt[1], d)) }) : tt('form.evento.hecho');
    if (arg && ev && APOLOGY[ev.id]) G.gd.note += ' ' + tt('form.evento.perdon');
    else if (opt && !/nada cambia/i.test(opt[1])) G.gd.note += ' ' + tt('form.evento.mira');
  }
  if (st && (st.k === kind || (kind === 'launch' && st.k === 'free')) && (kind !== 'sel' || arg === st.id)) { lvAdvance(); return; }
  if (kind === 'place' || kind === 'sel') { G.gd.warn = ''; G.gd.key = ''; renderCoach(); }
}
function placeNote(card, d) {
  const sc = cardScore(card, d), m = encaje(card, d);
  const pend = G.placed.filter(p => p.d === d).reduce((a, p) => a + cardScore(p.card, p.d).o, 0);
  const now = G.odio[d] + pend;
  const v = { fam: LIN[card.lin], d: D[d].n, m };
  const fit = tt(m > 0 ? 'form.nota.encaja' : m < 0 ? 'form.nota.choca' : 'form.nota.neutro', v);
  return tt('form.nota.jugada', {
    meme: esc(card.name), d: D[d].n, fit, o: sc.o,
    h: `<b class="c-habla">${nf(sc.h)}</b>`, v: `<b class="c-viral">${nf(sc.v)}</b>`,
    odio: `<b class="${now >= 9 ? 'c-odio' : ''}">${nf(now)}/12</b>`,
  });
}

/* ---------- guía: dibujo (bocadillo + foco) ---------- */
function frameRect(el) {
  const fr = $('#frame'), k = +fr.dataset.k || 1, f0 = fr.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: (r.left - f0.left) / k, y: (r.top - f0.top) / k, w: r.width / k, h: r.height / k };
}
// Lo que señala un paso (para iluminar) y lo que se puede tocar en él
function lvTargets(at) {
  if (!at) return [];
  const one = e => (e ? [e] : []);
  if (at === 'quota') return one($('#s-run .tb.quota'));
  if (at === 'map') return one($('#map'));
  if (at === 'launch') return one($('#b-launch'));
  if (at === 'swap') return one($('#b-swap'));
  if (at === 'rival') return one($('#rivalpanel'));
  if (at === 'offers') return one($('#offers'));
  if (at === 'qq') return Array.from(document.querySelectorAll('#city .qq'));
  if (at.startsWith('card:')) { const id = at.slice(5); const i = G.hand.findIndex(c => c.id === id); return i >= 0 ? one($(`.card[data-i="${i}"]`)) : []; }
  if (at.startsWith('dist:')) return one($(`#city [data-d="${at.slice(5)}"] .shape`));
  return [];
}
function lvAllowEls(st) {
  if (st.k === 'place') return [$(`#city [data-d="${st.d}"]`)];
  if (st.k === 'event') return Array.from(document.querySelectorAll('#city [data-qq]'));
  return lvTargets(st.at);
}
const LV_TAG = new Set(['sel', 'place', 'launch', 'event', 'reward']); // la etiqueta sobre lo señalado (form.tag.*)
function lvHide() {
  const c = $('#coach');
  if (c && !c.hidden) { c.hidden = true; c._galLast = null; if (window.NAN) NAN.callar(); }
  vnHide('coach');
}
// Modo del cuadro: 'talk' (primer plano, solo leer), 'act' (primer plano, solo lo marcado) o 'mini' (juego libre)
function lvMode(st, gd, txt) {
  if (st.k === 'next') return 'talk';
  if (st.k === 'free') return (txt || gd.noteTalk) && gd.ack !== gd.i && !gd.idle ? 'talk' : 'mini';
  return 'act';
}
function renderCoach() {
  const el = $('#coach'); if (!el) return;
  if (!G || !G.lv || curScreen !== 'run') { lvHide(); return; }
  const st = lvStep(), gd = G.gd;
  if (BUSY || G.phase === 'event' || G.phase === 'end' || G.phase === 'elec' || !st) { lvHide(); return; }
  if (st.k === 'reward' && G.phase !== 'reward') { lvHide(); return; }
  if (G.phase === 'reward' && st.k !== 'reward') { lvHide(); return; }
  let txt = st.t ? st.t() : '';
  if (gd.idle >= 1 && st.h) txt = st.h;
  if (st.k === 'free' && gd.idle >= 1) { const hint = lvHintFree(); if (hint) txt = hint; }
  const warn = gd.warn, mode = lvMode(st, gd, txt);
  // en juego libre, tras «Vamos», el cuadro solo vuelve para avisos, notas o pistas
  if (mode === 'mini' && st.k === 'free' && gd.ack === gd.i && !gd.idle) txt = '';
  if (mode === 'mini' && !txt && !warn && !gd.note) { lvHide(); return; }
  const at = (warn && gd.warnAt) || st.at;
  const marks = mode === 'mini' ? [] : lvTargets(at);
  const key = [gd.i, G.month, warn, gd.note, gd.idle, at, G.phase, G.placed.length, gd.quit, mode, txt].join('|');
  if (mode === 'mini') vnHide('coach');
  else vnShow('coach', { el, mode, marks, allow: mode === 'act' ? lvAllowEls(st) : [], tag: LV_TAG.has(st.k) ? tt('form.tag.' + st.k) : '', onBlocked: k => lvBlocked(k) });
  if (key === gd.key && !el.hidden) return;
  gd.key = key;
  let btn = '';
  if (mode === 'talk') btn = `<span class="more">${tt('gal.toca_seguir')}</span><button class="go" data-tn>${tt(st.k === 'free' ? 'gal.vamos' : 'gal.seguir')}</button>`;
  el.className = 'coach gal' + (mode === 'mini' ? '' : ' vn') + (warn ? ' ' + (gd.warnKind || 'warn') : ''); // i18n: no
  el.innerHTML = galDialog(tt('form.coach_sub', { n: G.lv, m: G.month }), { note: gd.note || '', warn, txt },
    `${btn}<button data-tend="casa">${tt(gd.quit ? 'form.salir_otra' : 'ui.run.salir')}</button>`);
  el.hidden = false;
  if (mode === 'mini') placeCoach(el, null); else vnDock(el, marks);
  galType(el);
  clearTimeout(gd.timer);
  if (gd.idle < 2 && mode !== 'talk') gd.timer = setTimeout(() => { if (G && G.gd === gd && lvStep() === st && !BUSY) { gd.idle++; gd.key = ''; renderCoach(); } }, gd.idle ? 9000 : 8000);
}
// Toque fuera de lo permitido (o Enter/Espacio mientras habla)
function lvBlocked(fromKey) {
  if (!G || !G.lv) return;
  const st = lvStep(), gd = G.gd; if (!st) return;
  if (VN.mode === 'talk') { if (!vnTyped()) vnFinishTyping(); else lvTalkNext(); return; }
  if (fromKey) return;
  gd.miss++; vnNudge();
  lvSay(gd.miss > 1 && st.k === 'sel' ? tt('form.aviso.esa_no_meme', { meme: esc(rowOf(st.id)[1]) }) : gd.miss > 1 && st.k === 'place' ? tt('form.aviso.ese_no_dist', { d: D[st.d].n }) : (st.h || tt('form.aviso.toca_marcado')), 'hint');
}
function lvTalkNext() {
  const st = lvStep(), gd = G.gd; if (!st) return;
  if (st.k === 'free') { gd.ack = gd.i; gd.note = ''; gd.noteTalk = false; gd.key = ''; renderCoach(); return; }
  gd.note = ''; lvAdvance();
}
// Coloca el bocadillo cerca de su objetivo sin tapar lo que hay que tocar:
// los distritos abiertos, la mano y el botón LANZAR (cada uno con su peso).
function placeCoach(el, tgt) {
  const fr = $('#frame'), port = fr.classList.contains('port'), W = port ? 600 : 1600, H = port ? (fr.offsetHeight || 1100) : 900;
  el.style.left = el.style.top = el.style.right = el.style.bottom = '';
  const w = el.offsetWidth, h = el.offsetHeight, m = 14;
  const R = e => (e ? frameRect(e) : null);
  const avoid = [];
  const add = (r, wt) => { if (r && r.w && r.h) avoid.push([r, wt]); };
  const st = lvStep() || {};
  const t = R(tgt);
  if (t) add(t, 12);
  if (G.phase === 'play') {
    D.forEach((_, i) => { if (!G.open || G.open.includes(i)) add(R($(`#city [data-d="${i}"] .shape`)), st.k === 'free' || st.k === 'place' ? 4 : 1.5); });
    add(R($('#s-run .hand .cards')), st.k === 'free' || st.k === 'sel' ? 3 : 1);
    add(R($('#b-launch')), 3);
    add(R($('#s-run .tb.quota')), 1);
    add(R($('#s-run .tb.scorebox')), 1);
  }
  if (G.phase === 'reward') add(R($('#offers')), 6);
  const cands = [];
  if (t) cands.push([t.x + t.w / 2 - w / 2, t.y + t.h + m], [t.x + t.w / 2 - w / 2, t.y - h - m], [t.x + t.w + m, t.y + t.h / 2 - h / 2], [t.x - w - m, t.y + t.h / 2 - h / 2], [t.x + t.w + m, t.y], [t.x - w - m, t.y]);
  // anclajes fijos: sobre la columna derecha, esquinas del mapa, centro
  const side = R($('#rivalpanel')), mp = R($('#map'));
  if (port) { const sr = R($('#s-run .side')); if (sr) cands.push([8, sr.y + sr.h - h], [8, sr.y]); cands.push([8, 8]); }
  else if (side) cands.push([side.x + side.w - w, side.y], [side.x + side.w - w, side.y + side.h + 8]);
  if (mp) cands.push([mp.x + 10, mp.y + 10], [mp.x + mp.w - w - 10, mp.y + 10], [mp.x + 10, mp.y + mp.h - h - 10], [mp.x + mp.w - w - 10, mp.y + mp.h - h - 10]);
  cands.push([(W - w) / 2, (H - h) / 2]);
  const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  let best = null;
  for (let [x, y] of cands) {
    x = Math.max(8, Math.min(W - w - 8, x)); y = Math.max(8, Math.min(H - h - 8, y));
    const box = { x, y, w, h };
    let cost = avoid.reduce((a, [r, wt]) => a + wt * ov(box, r), 0);
    if (t) cost += 0.6 * Math.hypot(x + w / 2 - (t.x + t.w / 2), y + h / 2 - (t.y + t.h / 2));
    if (!best || cost < best.cost) best = { x, y, cost };
  }
  el.style.left = best.x + 'px'; el.style.top = best.y + 'px';
}
function lvHintFree() {
  if (G.lv === 2 && G.month === 4) return null;
  const elec = isElection(), q = elec ? 0 : quota(G.month);
  const b = lvBest(q, elec);
  if (b.ok && elec) return tt('form.pista.fuerte', { jugada: playTxt(b.ok) });
  if (b.ok) return tt('form.pista.cuota', { jugada: playTxt(b.ok), n: b.ok.placed.length });
  if (G.lv === 1 && G.month === 3) return tt('form.pista.n1');
  return null;
}
function lvCoachClick(e) {
  if (e.target.closest('[data-tn]')) { lvTalkNext(); return; }
  if (VN.on && VN.owner === 'coach' && VN.mode === 'talk' && !e.target.closest('button') && e.target.closest('.gal-box')) {
    if (!vnTyped()) vnFinishTyping(); else lvTalkNext(); return;
  }
  const en = e.target.closest('[data-tend]');
  if (!en) return;
  // salir pide un segundo toque: en el móvil es fácil tocarlo sin querer
  if (!G.gd.quit) { G.gd.quit = true; G.gd.key = ''; renderCoach(); clearTimeout(G.gd.quitT); const gd = G.gd; gd.quitT = setTimeout(() => { gd.quit = false; gd.key = ''; if (G && G.gd === gd) renderCoach(); }, 3000); return; }
  if (window.MEDIR) MEDIR('formacion_salir', { nivel: G.lv, mes: G.month, paso: G.gd.i, seg: G.t0 ? Math.round((Date.now() - G.t0) / 1000) : 0 });
  lvHide(); G = null; music.stop(); renderCasa(); show('casa');
}

/* ---------- portada de diario entre meses (todas las partidas) ---------- */
function showPortada() {
  const el = $('#portada'); if (!el || !G || G.phase === 'end') return;
  const last = G.hist[G.hist.length - 1];
  const hot = G.odio.map((o, i) => ({ o, i })).filter(x => !G.open || G.open.includes(x.i)).sort((a, b) => b.o - a.o)[0];
  const mast = DIARIOS[(G.month + G.seed.length) % DIARIOS.length];
  const gen = G.titular && G.titular.m === G.month - 1 ? G.titular : null;
  let head = gen && gen.head ? gen.head : last ? (last.T >= last.q * 2 ? tt('form.portada.arrasa', { nombre: G.cand.name.split(' ')[0], t: last.T }) : tt('form.portada.aguanta', { t: last.T })) : '';
  let sub = hot && hot.o >= 8 ? tt('form.portada.estallar', { d: D[hot.i].n, o: hot.o }) : `${D[G.leak.d].n}: ${G.leak.t}`;
  if (gen && gen.sub) sub = gen.sub;
  if (G.justOpened != null) sub = tt('form.portada.abre', { d: D[G.justOpened].n });
  const q = isElection() ? tt('form.portada.elecciones') : tt('form.portada.cuota', { q: quota(G.month) });
  el.innerHTML = `<div class="pp"><div class="mast">${esc(mast)}</div><div class="date">${tt('form.portada.fecha', { mes: MONTHS[G.month - 1] })}</div><h2>${esc(head)}</h2><p>${esc(sub)}</p><div class="foot"><span>${q}</span>${ruleOn() ? `<span class="c-odio">${tt('form.portada.regla', { t: esc(G.boss.t) })}</span>` : ''}</div></div>`;
  el.hidden = false; el.classList.remove('out'); void el.offsetWidth; el.classList.add('in');
  clearTimeout(showPortada.t); showPortada.t = setTimeout(hidePortada, gen ? 2800 : 1700);
}
function hidePortada() { const el = $('#portada'); if (el && !el.hidden) { el.hidden = true; renderCoach(); setTimeout(galFlush, 60); } }

/* ---------- respuesta visual al lanzar ---------- */
function flyCard(e) {
  return new Promise(res => {
    const idx = G.hand.findIndex(c => c.uid === e.card.uid);
    const src = $(`.card[data-i="${idx}"]`), dst = $(`#city [data-d="${e.d}"] .shape`);
    if (!src || !dst || (typeof PRISA !== 'undefined' && PRISA)) return res();
    const a = frameRect(src), b = frameRect(dst);
    const g = document.createElement('div'); g.className = 'flycard'; g.style.setProperty('--lc', LC[e.card.lin]);
    g.innerHTML = memeSVG(e.card);
    const w = 120; g.style.width = w + 'px';
    g.style.left = a.x + a.w / 2 - w / 2 + 'px'; g.style.top = a.y + 10 + 'px';
    $('#frame').appendChild(g);
    requestAnimationFrame(() => {
      g.style.transform = `translate(${b.x + b.w / 2 - (a.x + a.w / 2)}px,${b.y + b.h / 2 - (a.y + 10) - 40}px) rotate(${(e.d % 2 ? 1 : -1) * 6}deg) scale(.7)`;
    });
    setTimeout(() => { g.classList.add('stamp'); }, 300);
    setTimeout(() => { g.remove(); const p = $(`#city [data-d="${e.d}"] .shape`); if (p) { p.classList.remove('hit'); void p.getBoundingClientRect(); p.classList.add('hit'); } res(); }, 520);
  });
}

/* ---------- texto de memes que no cabe ---------- */
function fitMemeText(root) {
  (root || document).querySelectorAll('.meme svg text, .bgcard svg text, #peek svg text, .flycard svg text').forEach(t => {
    if (t.dataset.fit) return;
    let bb; try { bb = t.getBBox(); } catch (e) { return; }
    if (!bb || !bb.width) return;
    t.dataset.fit = 1;
    if (bb.x >= 2 && bb.x + bb.width <= 158) return;
    const anchor = t.getAttribute('text-anchor') || 'start', x = +(t.getAttribute('x') || 0);
    const room = anchor === 'middle' ? 2 * Math.min(x - 3, 157 - x) : anchor === 'end' ? x - 3 : 157 - x;
    if (room > 20) { t.setAttribute('textLength', Math.floor(room)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
  });
}
(function () {
  let pend = false;
  const run = () => { pend = false; try { fitMemeText(); } catch (e) {} };
  const obs = new MutationObserver(() => { if (!pend) { pend = true; requestAnimationFrame(run); } });
  document.addEventListener('DOMContentLoaded', () => { const f = document.getElementById('frame'); if (f) obs.observe(f, { childList: true, subtree: true }); run(); });
})();
