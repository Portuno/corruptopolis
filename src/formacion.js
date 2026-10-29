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
  $('#cand-eye').textContent = n === 2
    ? 'Nivel 2 · Elige candidato: su base suma +25 de habla en un distrito; cada uno trae una virtud y un defecto'
    : 'Nivel 3 · La campaña entera: elige con quién vas hasta las urnas';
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
function playTxt(r) { return r.placed.map(x => `«${esc(x.card.name)}» en ${D[x.d].n}`).join(', '); }

/* ---------- lanzar: ayudas y desenlaces ---------- */
function lvCanLaunch() {
  G.mercy = false;
  const gd = G.gd, st = lvStep();
  if (st && st.k !== 'launch' && st.k !== 'free') { lvSay(st.k === 'next' ? 'Primero lee y pulsa «Seguir».' : 'Sigue el paso marcado.'); return false; }
  if (G.lv === 2 && G.month === 4) return true; // la contraofensiva se lanza igual
  const q = quota(G.month), r = lvEval(G.placed), elec = isElection();
  if (G.lv === 1 && G.month === 3 && r.T < q) {
    lvSay(`Te faltan <b>${(q - r.T).toLocaleString('es-ES')}</b> para la cuota de ${q.toLocaleString('es-ES')}. Con dos distritos y estos cinco memes, solo se llega <b>cargando una facción</b>: suma memes y mira el odio que anticipa el mapa.`, 'warn', 'quota');
    return false;
  }
  let mercy = false;
  if (!elec && r.T < q) {
    if (lvBest(q).ok) {
      lvSay(`Te faltan <b>${(q - r.T).toLocaleString('es-ES')}</b> para la cuota. Suma otro meme o prueba otro distrito.`, 'warn', 'quota');
      return false;
    }
    mercy = true; // no hay jugada que llegue sin veto: el Régimen deja pasar el mes
  }
  if (r.veto) {
    const d = r.odio.findIndex(o => o >= VETO);
    if (G.lv === 1 && G.month === 3) {
      if (gd.vetoOk) return true;
      gd.vetoOk = true; gd.tries++;
      lvSay(`Ya lo ves: con estos cinco memes y dos distritos, <b>cualquier jugada que llegue a la cuota satura una facción</b>. ${D[d].n} llegaría a ${r.odio[d]}/12. Pulsa LANZAR y mira qué pasa.`, 'warn', 'dist:' + d);
      return false;
    }
    if (lvBest(elec ? 0 : q).ok) {
      lvSay(`Esto te veta: ${D[d].n} llegaría a <b>${r.odio[d]}/12</b>. Mueve algún meme a otro distrito o juega menos.`, 'warn', 'dist:' + d);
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
    G.gd.note = 'Este mes no había jugada buena posible. El Régimen te deja pasar: <b>quiere verte en las urnas</b>.';
    return () => { const g = G; G.phase = 'between'; sfx.win(); banner('TE DEJAN PASAR', 'var(--warn)'); setTimeout(() => { if (G !== g) return; tutHit('launch'); if (G.lv === 1) nextMonth(); else openReward(); renderCoach(); }, 700); };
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
  const od = ch.length ? ' Odio: ' + ch.map(x => `${D[x.i].n} ${x.a}→<b>${x.b}</b>`).join(', ') + '.' : '';
  return `${T >= q * 2 ? '¡Arrasaste!' : 'Cuota cumplida:'} ${T.toLocaleString('es-ES')} de ${q.toLocaleString('es-ES')}.${od}`;
}
function lvSplashExtra(kind, extra) {
  if (G.lv === 2 && kind === 'mid') return `${extra} Además compra toda la conversación de la ciudad: este mes la cuota salta a ${G.q4.toLocaleString('es-ES')}.`;
  return extra;
}
// Nivel 3: la cuota secreta queda un 10 % por encima de lo que logres. El Régimen gana el recuento por poco.
function lvElectionQ(T, q) { const Q = G.lv === 3 ? Math.max(q, Math.ceil(T / 0.9)) : q; G.elecQ = Q; G.elecT = T; return Q; }

/* ---------- final de cada nivel ---------- */
const LV_END = {
  1: {
    learn: ['El impacto de un meme es <b>habla × viral</b>: si su familia encaja con el distrito, el viral se multiplica.',
            'Cada meme <b>quema odio</b> en la facción de su distrito. Si una llega a 12, te vetan.',
            'Con pocos distritos y siempre los mismos memes, el odio solo sube. <b>Repartir y alternar</b> es lo que lo enfría.'],
    opens: ['Más distritos: empiezas con tres y se abre uno por mes', 'Memes nuevos entre mes y mes', 'Cambiar la mano', 'Los eventos ???', 'El primer jefe del Régimen'],
    sub: k => `Es lo que pasa cuando se satura una facción. No había forma de evitarlo: dos distritos, cinco memes fijos y una cuota que sube.`
  },
  2: {
    learn: ['La cuota sube cada mes, y en los meses <b>4, 8 y 12</b> el jefe del Régimen aprieta con su regla.',
            'Para aguantar al jefe hay que llegar <b>preparado</b>: memes que encajen, asesores, combos y evoluciones.',
            'Los eventos ??? cambian odio, viral o tu mazo. Atiendes uno y el otro se pierde.'],
    opens: ['La campaña entera: doce meses', 'Los tres asaltos del jefe', 'Las elecciones y el escrutinio en directo'],
    sub: k => `En el mes 4, ${G.boss.n} lanzó su contraofensiva: la cuota saltó a ${(G.q4 || 0).toLocaleString('es-ES')} y tu mejor jugada daba ${(G.q4max || 0).toLocaleString('es-ES')}. Así cae una campaña que llega al jefe sin prepararse.`
  },
  3: {
    learn: ['Cumplir cada mes no basta: las elecciones se deciden <b>distrito a distrito</b>.',
            'En el recuento cuenta lo que encendiste en cada distrito, lo que dejaste pegado y el odio que acumulaste.',
            'El mes 12 no enseña la cuota: solo una encuesta con margen de error.'],
    opens: ['La campaña libre, sin guía', 'Ranking universal y del día', 'XP, reliquias y colección', 'Los tres jefes del Régimen'],
    sub: k => G.elec ? `La cuota secreta de las urnas pedía ${(G.elecQ || 0).toLocaleString('es-ES')}. En una primera campaña, el voto cautivo del Régimen pesa más que tu ruido. La próxima la preparas tú.` : `Esta vez la campaña cayó antes de las urnas. La próxima la preparas tú.`
  }
};
function lvTrack(done) {
  return `<div class="lvtrack">${[1, 2, 3, 4].map(n => `<span class="${n <= done ? 'ok' : n === done + 1 ? 'now' : ''}"><b><em>${n <= done ? '✓' : n}</em></b>${n === 4 ? 'Libre' : 'Nivel ' + n}</span>`).join('<i></i>')}</div>`;
}
function lvEnd(kind) {
  const n = G.lv, E = LV_END[n];
  const first = (S.camp | 0) < n;
  if (n === 3 && (S.camp | 0) < 3) S.galNext4 = 1; // la primera partida libre la recibe Galturn
  S.camp = Math.max(S.camp | 0, n); save();
  $('#e-eye').textContent = `Nivel ${n} · Formación del MCC · no cuenta para el ranking`;
  $('#e-sub').textContent += ' ' + E.sub(kind);
  $('#e-extra').innerHTML = `<div class="lvlearn"><div class="eyebrow">Lo que aprendiste</div>${E.learn.map(t => `<div class="li">▸ ${t}</div>`).join('')}</div>`;
  $('#e-file').innerHTML = `<div class="eyebrow">${n < 3 ? 'Se abre en el nivel ' + (n + 1) : 'Se abre el nivel 4'}</div>
    <h3 style="font-size:24px">${n < 3 ? 'Nivel ' + (n + 1) : 'Campaña libre'}</h3>
    <div class="lvopens">${E.opens.map(t => `<div>🔓 ${t}</div>`).join('')}</div>
    ${lvTrack(Math.max(S.camp | 0, n))}
    <div class="hint">${first ? 'Nivel completado.' : 'Repetiste un nivel de la formación.'}</div>`;
  $('#b-again').textContent = n < 3 ? `Nivel ${n + 1} ▸` : 'Campaña libre ▸';
  if ($('#e-enter')) $('#e-enter').textContent = n < 3 ? `Enter = nivel ${n + 1}` : 'Enter = campaña libre';
  ['#b-share', '#b-same', '#b-rank2'].forEach(s => { const b = $(s); if (b) b.hidden = true; });
}
function lvEndSay(n) { const g = G; setTimeout(() => { if (G === g && curScreen === 'end') galSay(GAL.nivel[n], 'end'); }, 900); }
function lvEndRestore() {
  $('#b-again').textContent = 'Una más ▸';
  if ($('#e-enter')) $('#e-enter').textContent = 'Enter = una más';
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
  $('#lvpick-list').innerHTML = [1, 2, 3].map(n => `<button class="mbtn" data-lv="${n}"><span><span class="ml">Nivel ${n}</span><span class="ms">${['', 'Tres meses, dos distritos: el odio', 'Hasta el primer jefe', 'La campaña entera y las elecciones'][n]}</span></span><span class="mk">▸</span></button>`).join('');
  o.hidden = false;
}

/* ---------- guía: pasos por nivel y mes ---------- */
function lvScript(n, m) {
  const A = 'casta', B = 'troll';
  if (n === 1) {
    if (m === 1) return [
      { k: 'next', t: c => `Me llamo <b>Joaquín K. Galturn</b>. No preguntes por la K. La resistencia ha elegido a <b>${esc(G.cand.name)}</b> y tú vas a ser su MCC: quien mueve los memes. Te doy tres meses para aprender el oficio.` },
      { k: 'next', at: 'quota', t: c => `Esta es la <b>cuota de habla</b> del mes: ${quota(1)}. Si no llegas, se acaba la campaña. Cada mes sube.` },
      { k: 'next', at: 'map', t: c => 'De momento solo te conocen en dos distritos: el <b>Cabildo</b> y la <b>Universidad</b>. El resto de la ciudad está cerrado.' },
      { k: 'sel', id: A, at: 'card:' + A, t: c => 'Abajo tienes tu mano: cinco memes, siempre los mismos. Toca <b>«La Casta»</b>.', h: 'Toca la carta marcada, abajo: «La Casta».' },
      { k: 'place', id: A, d: 1, at: 'dist:1', t: c => 'Encima de cada distrito ves lo que haría: <b>habla × viral</b> y el <b>odio</b> que genera. Toca el <b>Cabildo</b>.', h: 'Toca el distrito marcado: el Cabildo.' },
      { k: 'sel', id: B, at: 'card:' + B, t: c => 'Ahora <b>«Cara de Troll»</b>.', h: 'Toca «Cara de Troll», abajo.' },
      { k: 'place', id: B, d: 4, at: 'dist:4', t: c => 'Juégalo en la <b>Universidad</b>.', h: 'Toca la Universidad.' },
      { k: 'launch', at: 'launch', t: c => `Con eso pasas la cuota: ${turnScore(G.placed).T.toLocaleString('es-ES')} de ${quota(1)}. Pulsa <b>LANZAR</b>.`, h: 'Pulsa el botón LANZAR, abajo a la derecha.' }
    ];
    if (m === 2) return [
      { k: 'next', at: 'map', t: c => 'Mira las rayitas bajo cada distrito: es el <b>odio de su facción</b>. Si llega a <b>12</b>, te vetan y pierdes. Solo se enfría 1 al mes en los distritos que no tocas.' },
      { k: 'free', at: 'quota', t: c => `Mes 2: la cuota sube a <b>${quota(2)}</b>. Juega como quieras con tus cinco memes, hasta tres. Antes de lanzar, mira el odio que anticipa el mapa.` }
    ];
    return [
      { k: 'next', at: 'map', t: c => `Mes 3. La cuota pide <b>${quota(3)}</b> y sigues con dos distritos. Mira cómo están las dos facciones.` },
      { k: 'free', t: c => 'Llega a la cuota como puedas. Fíjate en lo que anticipa el mapa antes de lanzar.' }
    ];
  }
  if (n === 2) {
    if (m === 1) return [
      { k: 'next', t: c => 'Nivel 2. Tienes <b>tres distritos</b> abiertos y cada mes se abre uno más. Tu mano sale de un mazo de doce memes y cambia cada mes.' },
      { k: 'next', at: 'swap', t: c => 'Si la mano no te convence, <b>Cambiar mano</b> te da otra, una vez al mes.' },
      { k: 'next', at: 'rival', t: c => `Este es ${esc(G.boss.n)}, del Régimen. En el <b>mes 4</b> lanza su contraofensiva.` },
      { k: 'free', at: 'quota', t: c => `Llega a la cuota (<b>${quota(1)}</b>) sin saturar ninguna facción.` },
      { k: 'reward', at: 'offers', t: c => 'Entre mes y mes eliges un premio: un <b>meme nuevo</b> para el mazo o un <b>asesor</b> que cambia las reglas a tu favor.' }
    ];
    if (m === 2 || m === 3) {
      const s = [];
      if (G.justOpened != null) s.push({ k: 'next', at: 'dist:' + G.justOpened, t: c => `Se abre <b>${D[G.justOpened].n}</b>. Más sitio para repartir el odio.` });
      if (m === 3) {
        s.push({ k: 'event', at: 'qq', t: c => 'Han aparecido dos <b>???</b>: son eventos. Solo puedes atender uno; el otro se pierde. Toca uno.', h: 'Toca uno de los dos ??? del mapa.' });
        s.push({ k: 'free', t: c => `Cuota del mes: <b>${quota(3)}</b>.` });
      } else s.push({ k: 'free', t: c => `Cuota del mes: <b>${quota(2)}</b>.` });
      s.push({ k: 'reward', at: 'offers', t: c => 'Elige premio. Fíjate si algún meme trae ⚡: evoluciona con otro de tu mazo.' });
      return s;
    }
    return [
      { k: 'next', at: 'quota', t: c => `Contraofensiva. ${esc(G.boss.n)} compra toda la conversación: la cuota salta a <b>${G.q4.toLocaleString('es-ES')}</b>. Con tu mejor jugada llegas a <b>${G.q4max.toLocaleString('es-ES')}</b>.` },
      { k: 'free', at: 'launch', t: c => 'No hay jugada que llegue. Lanza lo mejor que tengas y mira por qué cae una campaña.' }
    ];
  }
  // nivel 3: avisos solo en los momentos clave
  const s = [];
  if (m === 1) s.push({ k: 'next', t: c => 'Nivel 3: la campaña entera. Doce meses, el jefe aprieta en los meses <b>4, 8 y 12</b> y al final hay elecciones. Solo intervengo cuando haga falta.' });
  if (ruleOn() && m < 12) s.push({ k: 'next', at: 'rival', t: c => `Mes de regla. ${esc(G.boss.t)}: ${esc(G.boss.rule)}` });
  if (m === 11) s.push({ k: 'next', at: 'quota', t: c => 'El mes que viene son las <b>elecciones</b>. No verás la cuota: solo una encuesta con margen de error.' });
  if (m === 12) s.push({ k: 'next', at: 'quota', t: c => 'Elecciones. Arriba ves la <b>encuesta</b>: estima tu voto con lo que pongas en el mapa. Juega lo mejor que tengas.' });
  if (G.qq && !G.gdSeenQQ) {
    G.gdSeenQQ = true;
    s.push({ k: 'event', at: 'qq', t: c => 'Dos <b>???</b> en el mapa: son <b>eventos</b>. Atiendes uno y el otro se pierde. Lo que respondas cambia el odio, el viral o tu mazo, y hay respuestas que se cobran más tarde. Toca uno.', h: 'Toca uno de los dos ??? del mapa.' });
  } else if (G.qq) s.push({ k: 'next', at: 'qq', t: c => 'Otro par de <b>???</b>. Ya sabes cómo va: atiende uno antes de lanzar, o ignóralos.' });
  s.push({ k: 'free', t: c => '' });
  return s;
}
function lvAllowEvent() { const st = lvStep(); if (!st || st.k === 'event' || st.k === 'free') return true; lvSay(st.k === 'next' ? 'Primero lee y pulsa «Seguir».' : 'Sigue el paso marcado.', 'hint'); return false; }
function lvStep() { const gd = G && G.lv && G.gd; if (!gd || !gd.steps) return null; return gd.steps[gd.i] || null; }
function lvAdvance() { const gd = G.gd; if (window.MEDIR) { const st = lvStep() || {}; MEDIR('formacion_paso', { nivel: G.lv, mes: G.month, paso: gd.i, k: st.k || '', seg: G.t0 ? Math.round((Date.now() - G.t0) / 1000) : 0 }); } gd.i++; gd.key = ''; gd.warn = ''; gd.miss = 0; renderCoach(); }
function lvSay(t, kind, at) { if (!G || !G.lv) return; G.gd.warn = t; G.gd.warnKind = kind || 'warn'; G.gd.warnAt = at || null; G.gd.key = ''; renderCoach(); }

// Ganchos que usa el motor (mismo nombre que el tutorial anterior)
function tutAllowSel(card) {
  const st = lvStep(); if (!st) return true;
  if ((st.k === 'sel' || st.k === 'place') && st.id) {
    if (card.id === st.id) return true;
    G.gd.miss++; lvSay(G.gd.miss > 1 ? `Esa no. La marcada, <b>«${esc(rowOf(st.id)[1])}»</b>.` : (st.h || 'Esa no: la carta marcada.'), 'hint');
    return false;
  }
  if (st.k === 'next') { lvSay('Primero lee y pulsa «Seguir».', 'hint'); return false; }
  if (st.k === 'reward' || st.k === 'event') return false;
  return true;
}
function tutAllowPlace(card, d) {
  const st = lvStep(); if (!st) return true;
  if (st.k === 'place') {
    if (d === st.d && (!st.id || card.id === st.id)) return true;
    G.gd.miss++; lvSay(G.gd.miss > 1 ? `Ese no: <b>${D[st.d].n}</b>, el distrito marcado.` : (st.h || 'Ese distrito no: el marcado.'), 'hint');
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
    G.gd.note = opt ? `Elegiste <b>«${esc(opt[0])}»</b> en ${D[d].n}: ${esc(evText(opt[1], d))}.` : 'Hecho.';
    if (arg && ev && APOLOGY[ev.id]) G.gd.note += ' Has pedido perdón. En esta ciudad eso se apunta en algún sitio.';
    else if (opt && !/nada cambia/i.test(opt[1])) G.gd.note += ' Míralo en el mapa antes de jugar.';
  }
  if (st && (st.k === kind || (kind === 'launch' && st.k === 'free')) && (kind !== 'sel' || arg === st.id)) { lvAdvance(); return; }
  if (kind === 'place' || kind === 'sel') { G.gd.warn = ''; G.gd.key = ''; renderCoach(); }
}
function placeNote(card, d) {
  const sc = cardScore(card, d), m = encaje(card, d);
  const pend = G.placed.filter(p => p.d === d).reduce((a, p) => a + cardScore(p.card, p.d).o, 0);
  const now = G.odio[d] + pend;
  const fit = m > 0 ? `${LIN[card.lin]} encaja con ${D[d].n}: +${m} viral` : m < 0 ? `${LIN[card.lin]} choca con ${D[d].n}` : `${LIN[card.lin]} ni suma ni resta en ${D[d].n}`;
  return `«${esc(card.name)}» en ${D[d].n}: <b class="c-habla">${sc.h}</b> × <b class="c-viral">${sc.v}</b>. ${fit}. Odio +${sc.o}: ${D[d].n} quedará en <b class="${now >= 9 ? 'c-odio' : ''}">${now}/12</b>.`;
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
const LV_TAG = { sel: 'Toca esta', place: 'Aquí', launch: 'Lanza', event: 'Elige uno', reward: 'Elige uno' };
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
  else vnShow('coach', { el, mode, marks, allow: mode === 'act' ? lvAllowEls(st) : [], tag: LV_TAG[st.k] || '', onBlocked: k => lvBlocked(k) });
  if (key === gd.key && !el.hidden) return;
  gd.key = key;
  let btn = '';
  if (mode === 'talk') btn = `<span class="more">▼ toca para seguir</span><button class="go" data-tn>${st.k === 'free' ? 'Vamos ▸' : 'Seguir ▸'}</button>`;
  el.className = 'coach gal' + (mode === 'mini' ? '' : ' vn') + (warn ? ' ' + (gd.warnKind || 'warn') : '');
  el.innerHTML = galDialog(`nivel ${G.lv} · mes ${G.month}`, { note: gd.note || '', warn, txt },
    `${btn}<button data-tend="casa">${gd.quit ? '¿Salir? Toca otra vez' : 'Salir'}</button>`);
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
  lvSay(gd.miss > 1 && st.k === 'sel' ? `Esa no. La marcada, <b>«${esc(rowOf(st.id)[1])}»</b>.` : gd.miss > 1 && st.k === 'place' ? `Ese no: <b>${D[st.d].n}</b>, el distrito marcado.` : (st.h || 'Toca lo marcado.'), 'hint');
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
  if (b.ok && elec) return `Pista: tu jugada más fuerte sin veto es ${playTxt(b.ok)}.`;
  if (b.ok) return `Pista: ${playTxt(b.ok)} llega${b.ok.placed.length > 1 ? 'n' : ''} a la cuota sin vetarte.`;
  if (G.lv === 1 && G.month === 3) return 'Pista: busca cualquier jugada que llegue a la cuota y mira el odio que anticipa el mapa. Ninguna se salva.';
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
  let head = gen && gen.head ? gen.head : last ? (last.T >= last.q * 2 ? `${G.cand.name.split(' ')[0]} arrasa: ${last.T.toLocaleString('es-ES')} de habla` : `La resistencia aguanta: ${last.T.toLocaleString('es-ES')} de habla`) : '';
  let sub = hot && hot.o >= 8 ? `${D[hot.i].n}, a punto de estallar: su facción ya va por ${hot.o} de odio` : `${D[G.leak.d].n}: ${G.leak.t}`;
  if (gen && gen.sub) sub = gen.sub;
  if (G.justOpened != null) sub = `Se abre ${D[G.justOpened].n}: la campaña llega a un distrito nuevo`;
  const q = isElection() ? 'Este mes: elecciones' : `Este mes: cuota de ${quota(G.month).toLocaleString('es-ES')}`;
  el.innerHTML = `<div class="pp"><div class="mast">${esc(mast)}</div><div class="date">${MONTHS[G.month - 1]} · edición de madrugada</div><h2>${esc(head)}</h2><p>${esc(sub)}</p><div class="foot"><span>${q}</span>${ruleOn() ? `<span class="c-odio">${esc(G.boss.t)} activa su regla</span>` : ''}</div></div>`;
  el.hidden = false; el.classList.remove('out'); void el.offsetWidth; el.classList.add('in');
  clearTimeout(showPortada.t); showPortada.t = setTimeout(hidePortada, gen ? 2800 : 1700);
}
function hidePortada() { const el = $('#portada'); if (el && !el.hidden) { el.hidden = true; renderCoach(); setTimeout(galFlush, 60); } }

/* ---------- respuesta visual al lanzar ---------- */
function flyCard(e) {
  return new Promise(res => {
    const idx = G.hand.findIndex(c => c.uid === e.card.uid);
    const src = $(`.card[data-i="${idx}"]`), dst = $(`#city [data-d="${e.d}"] .shape`);
    if (!src || !dst) return res();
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
