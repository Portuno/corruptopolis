/* Corruptópolis · Joaquín K. Galturn
 * La figura que guía al MCC desde las sombras. Nadie sabe qué significa la K.
 * - Retrato 2D, cuadro de diálogo que se escribe solo y voz (NaN, si está disponible).
 * - Guía los niveles de formación (formacion.js usa galDialog/galType)
 *   y aparece en momentos clave de las partidas libres: inicio, primer ???, jefes,
 *   elecciones y final (con comentario generado por NaN o escrito a mano).
 * Usa variables del motor (G, S, D…) solo dentro de funciones.
 */

/* ---------- retrato ---------- */
function galturnSVG(size) {
  const w = size || 120, h = Math.round(w * 1.375);
  return `<svg class="gal-svg" viewBox="0 0 160 220" width="${w}" height="${h}" aria-hidden="true">
  <defs>
    <linearGradient id="galShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070d" stop-opacity=".92"/><stop offset=".55" stop-color="#05070d" stop-opacity=".35"/><stop offset="1" stop-color="#05070d" stop-opacity="0"/></linearGradient>
    <linearGradient id="galCoat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0d1222"/><stop offset=".7" stop-color="#18203a"/><stop offset="1" stop-color="#2a2a3a"/></linearGradient>
    <clipPath id="galFace"><ellipse cx="80" cy="104" rx="25" ry="31"/></clipPath>
  </defs>
  <g class="gal-body">
    <path d="M6 220 Q14 156 80 146 Q146 156 154 220 Z" fill="url(#galCoat)"/>
    <path d="M146 220 Q142 166 104 152" fill="none" stroke="#ffb547" stroke-width="2" opacity=".75"/>
    <path d="M80 148 L80 220" stroke="#05070d" stroke-width="2" opacity=".6"/>
    <circle cx="112" cy="186" r="9" fill="#ff6fb0"/><text x="112" y="190.5" text-anchor="middle" font-family="Chakra Petch,sans-serif" font-weight="700" font-size="12" fill="#0c1020">K</text>
    <ellipse cx="80" cy="104" rx="25" ry="31" fill="#c9a07c"/>
    <g clip-path="url(#galFace)"><rect x="40" y="60" width="80" height="80" fill="url(#galShade)"/><path d="M98 80 L110 80 L110 140 L100 140 Z" fill="#ffb547" opacity=".16"/></g>
    <g class="gal-glasses"><circle cx="69" cy="101" r="8.5" fill="#05070d" stroke="#2c3350" stroke-width="1.5"/><circle cx="91" cy="101" r="8.5" fill="#05070d" stroke="#2c3350" stroke-width="1.5"/><path d="M77.5 101 L82.5 101" stroke="#2c3350" stroke-width="2"/>
      <rect class="gal-glint" x="86" y="96" width="5" height="2" rx="1" fill="#ffe3b0" transform="rotate(-30 88 97)"/></g>
    <path class="gal-collar" d="M40 158 L78 116 L76 178 Z" fill="#141a30" stroke="#2c3350" stroke-width="1.5"/>
    <path class="gal-collar r" d="M120 158 L82 116 L84 178 Z" fill="#1a2140" stroke="#ffb547" stroke-width="1.5" stroke-opacity=".6"/>
    <ellipse cx="80" cy="76" rx="60" ry="12" fill="#0b0f1c" stroke="#ffb547" stroke-width="1.5" stroke-opacity=".5"/>
    <path d="M45 76 Q45 36 80 34 Q115 36 115 76 Z" fill="#11162a"/>
    <path d="M80 36 Q78 52 80 60" stroke="#05070d" stroke-width="3" fill="none" opacity=".7"/>
    <rect x="46" y="64" width="68" height="8" fill="#ffb547"/>
    <path d="M114 40 Q118 56 115 76" fill="none" stroke="#ffb547" stroke-width="1.5" opacity=".55"/>
  </g>
  <g class="gal-wave" transform="translate(58 192)"><rect x="0" width="4" height="10" rx="2"/><rect x="8" width="4" height="10" rx="2"/><rect x="16" width="4" height="10" rx="2"/></g>
</svg>`;
}

/* ---------- cuadro de diálogo ---------- */
// sub: línea pequeña bajo el nombre; parts: {note, warn, txt}; buttons: HTML
function galDialog(sub, parts, buttons) {
  const p = parts || {};
  return `<div class="gal-pic">${galturnSVG(150)}</div>
  <div class="gal-box">
    <div class="gal-name">JOAQUÍN K. GALTURN${sub ? `<span> · ${sub}</span>` : ''}</div>
    <div class="gbody" title="Toca para leerlo entero">${p.note ? `<div class="note">${p.note}</div>` : ''}${p.warn ? `<div class="wtxt">${p.warn}</div>` : ''}${p.txt ? `<div class="txt">${p.txt}</div>` : ''}</div>
    ${buttons ? `<div class="cb">${buttons}</div>` : ''}
  </div>`;
}

// Escribe el texto letra a letra y lo lee en voz alta. Si es el mismo texto que ya estaba, no lo repite.
const GAL_CPS = 52;
function galType(box) {
  const body = box && box.querySelector('.gbody'); if (!body) return;
  const plain = Array.from(body.children).map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim();
  if (box._galLast === plain) { box.classList.add('typed'); return; }
  box._galLast = plain;
  if (box._galAnim) cancelAnimationFrame(box._galAnim);
  const nodes = [], walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let n; while ((n = walker.nextNode())) { nodes.push([n, n.nodeValue]); n.nodeValue = ''; }
  const total = nodes.reduce((a, x) => a + x[1].length, 0);
  box.classList.remove('typed'); box.classList.add('talking');
  const finish = () => { if (box._galAnim) cancelAnimationFrame(box._galAnim); box._galAnim = null; nodes.forEach(([nd, v]) => { nd.nodeValue = v; }); box.classList.add('typed'); setTimeout(() => box.classList.remove('talking'), 600); };
  body.onclick = ev => { if (!box.classList.contains('typed')) { finish(); ev.stopPropagation(); } };
  box._galFinish = finish;
  let reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (window.NAN) NAN.hablar(plain);
  if (reduce || !total) return finish();
  const t0 = performance.now();
  const step = now => {
    let k = Math.floor((now - t0) / 1000 * GAL_CPS);
    if (k >= total) return finish();
    for (const [nd, v] of nodes) { const c = Math.min(v.length, Math.max(0, k)); nd.nodeValue = v.slice(0, c); k -= v.length; }
    box._galAnim = requestAnimationFrame(step);
  };
  box._galAnim = requestAnimationFrame(step);
}

/* ---------- primer plano (estilo novela visual) ----------
 * Cuando Galturn habla, la ciudad se apaga: un velo oscuro cubre todo salvo lo que él señala.
 * - modo 'talk': solo se lee. Tocar en cualquier sitio completa el texto y después avanza.
 * - modo 'act' : solo se puede tocar lo señalado (carta, distrito, ???, LANZAR, premio).
 * Los clics fuera se paran en captura, antes de que lleguen al motor.
 */
const VN = { on: false, owner: null, el: null, mode: '', allow: [], marks: [], onBlocked: null, downOk: false };
function vnFrame() {
  const fr = document.getElementById('frame'), port = fr.classList.contains('port');
  return { fr, port, W: port ? 600 : 1600, H: port ? (fr.offsetHeight || 1150) : 900 };
}
function vnRects(els) { return (els || []).filter(e => e && e.isConnected && e.getClientRects().length).map(frameRect).filter(r => r.w && r.h); }
// opts: { el, mode, marks: [elementos a iluminar], allow: [elementos tocables], tag, onBlocked }
function vnShow(owner, opts) {
  Object.assign(VN, { on: true, owner, el: opts.el, mode: opts.mode, allow: opts.allow || [], marks: opts.marks || [], tag: opts.tag || '', onBlocked: opts.onBlocked || null });
  vnPaint();
}
function vnHide(owner) {
  if (owner && VN.owner !== owner) return;
  VN.on = false; VN.owner = null; VN.el = null; VN.allow = []; VN.marks = [];
  const v = document.getElementById('veil'), m = document.getElementById('marks');
  if (v) v.hidden = true; if (m) { m.hidden = true; m.innerHTML = ''; }
}
function vnPaint() {
  const v = document.getElementById('veil'), m = document.getElementById('marks'); if (!v || !m) return;
  const { W, H } = vnFrame(), pad = 9, rs = vnRects(VN.marks);
  const holes = rs.map(r => `<rect x="${r.x - pad}" y="${r.y - pad}" width="${r.w + pad * 2}" height="${r.h + pad * 2}" rx="12" fill="#000"/>`).join('');
  const wasHidden = v.hidden;
  v.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><mask id="veilM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${holes}</mask>
    <radialGradient id="veilG" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#05070e" stop-opacity=".66"/><stop offset="1" stop-color="#020308" stop-opacity=".86"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#veilG)" mask="url(#veilM)"/></svg>`;
  v.hidden = false;
  v.style.animation = wasHidden ? '' : 'none';
  m.className = VN.mode === 'act' ? 'act' : '';
  m.innerHTML = rs.map(r => `<div class="ring" style="left:${r.x - pad}px;top:${r.y - pad}px;width:${r.w + pad * 2}px;height:${r.h + pad * 2}px"></div>`).join('');
  if (VN.mode === 'act' && VN.tag && rs.length) {
    const r = rs[0], up = r.y - pad - 52 < 8;
    const t = document.createElement('div');
    t.className = 'tag ' + (up ? 'up' : 'dn'); t.textContent = VN.tag;
    t.style.left = (rs.length > 1 ? rs.reduce((a, x) => a + x.x + x.w / 2, 0) / rs.length : r.x + r.w / 2) + 'px';
    t.style.top = (up ? r.y + r.h + pad + 14 : r.y - pad - 48) + 'px';
    m.appendChild(t);
  }
  m.hidden = false;
}
function vnNudge() {
  const m = document.getElementById('marks'); if (!m) return;
  m.classList.remove('nudge'); void m.offsetWidth; m.classList.add('nudge');
  setTimeout(() => m.classList.remove('nudge'), 1000);
}
// Coloca el cuadro grande (retrato + texto) abajo, o encima de la mano, a izquierda o derecha:
// donde menos tape lo que señala. Arriba solo si no queda otra.
function vnDock(el, marks) {
  const { fr, port, W, H } = vnFrame();
  const ts = vnRects(marks);
  const R = s => { const e = document.querySelector(s); return e && e.offsetParent ? frameRect(e) : null; };
  const hand = R('#s-run .hand'), side = port ? R('#s-run .side') : null, run = curScreen === 'run';
  const bottoms = [[H - 14, 0]];
  if (run && hand) bottoms.push([hand.y - 12, 900]);
  if (run && side) bottoms.push([side.y - 12, 1400]);
  const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  let best = null;
  for (const sideK of ['l', 'r']) {
    el.classList.toggle('r', sideK === 'r'); el.classList.remove('top');
    el.style.left = '0px'; el.style.top = '0px';
    const w = el.offsetWidth, h = el.offsetHeight;
    const pic = el.querySelector('.gal-pic'), box = el.querySelector('.gal-box');
    const parts = [pic, box].map(p => ({ x: p.offsetLeft, y: p.offsetTop, w: p.offsetWidth, h: p.offsetHeight }));
    const x = sideK === 'l' ? 14 : W - w - 14;
    const tries = bottoms.map(([yb, pen]) => [yb - h, pen, false]);
    tries.push([14, 6000, true]);
    for (const [y0, pen, top] of tries) {
      const y = Math.max(8, Math.min(H - h - 8, y0));
      let cost = pen + (sideK === 'r' ? 150 : 0);
      for (const p of parts) {
        const r = { x: x + p.x, y: y + p.y, w: p.w, h: p.h };
        for (const t of ts) cost += 4 * ov(r, { x: t.x - 12, y: t.y - 12, w: t.w + 24, h: t.h + 24 });
      }
      if (!best || cost < best.cost) best = { x, y, sideK, top, cost };
    }
  }
  el.classList.toggle('r', best.sideK === 'r'); el.classList.toggle('top', best.top);
  el.style.left = best.x + 'px'; el.style.top = best.y + 'px'; el.style.right = el.style.bottom = '';
  if (fr) void fr.offsetWidth;
}
function vnTyped() { return !VN.el || VN.el.classList.contains('typed'); }
function vnFinishTyping() { if (VN.el && VN.el._galFinish) VN.el._galFinish(); }
function vnAllowed(t) {
  if (!t || !t.closest) return true;
  if (VN.el && VN.el.contains(t)) return true;
  if (!t.closest('#s-run, #s-end')) return true;          // otras capas (portada, cuenta, compartir…)
  if (t.closest('#b-mus, #b-fs2, #b-quit, #b-again')) return true; // música, pantalla completa, salir y reintentar siempre
  return VN.mode === 'act' && VN.allow.some(a => a && a.contains(t));
}
// Bloqueo en captura: el motor nunca recibe el toque si no es lo señalado
['pointerdown', 'mousedown', 'touchstart'].forEach(type => document.addEventListener(type, e => {
  if (!VN.on) return;
  const ok = vnAllowed(e.target);
  if (type === 'pointerdown') VN.downOk = ok;
  if (!ok) e.stopPropagation();
}, { capture: true, passive: true }));
document.addEventListener('click', e => {
  if (!VN.on || vnAllowed(e.target)) return;
  e.stopPropagation(); e.preventDefault();
  if (VN.downOk) { VN.downOk = false; return; } // el toque empezó en algo permitido que ya no lo es (el paso avanzó)
  if (VN.onBlocked) VN.onBlocked();
}, true);
// Teclado: con Galturn hablando, Enter/Espacio avanzan y el resto no toca la partida
function vnKey(e) {
  if (!VN.on) return false;
  if (VN.mode === 'act') return false; // el motor y la guía deciden (1–7, QWEASD, Espacio)
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); if (VN.onBlocked) VN.onBlocked(true); }
  return true;
}
window.addEventListener('resize', () => setTimeout(() => {
  if (!VN.on) return;
  if (VN.owner === 'coach' && G && G.gd) { G.gd.key = ''; renderCoach(); }
  else if (VN.el && !VN.el.hidden) { vnPaint(); vnDock(VN.el, VN.marks); }
}, 80));

/* ---------- apariciones en partidas libres ---------- */
const GAL = {
  inicio: [
    c => `Otra campaña. ${c.cand} cree que la ha elegido el pueblo. Déjale creerlo.`,
    c => `${c.boss} lleva años en el balcón. Los balcones se caen desde abajo, nunca desde arriba.`,
    c => 'Tres memes al mes. Ni uno más. La ciudad tiene la memoria corta y el rencor largo.',
    c => 'El odio no se ve hasta que te veta. Mira las rayitas antes de lanzar, no después.',
    c => `Empieza donde menos te esperen. ${c.boss} vigila el Cabildo; el resto de la ciudad duerme.`,
  ],
  primera: [c => 'Nivel 4. Se acabó la escuela: ahora el mapa es tuyo y los errores también. Estaré mirando.'],
  qq: [
    c => 'Dos ??? en el mapa. Son puertas: abres una y la otra se cierra sola.',
    c => 'Esos ??? no son regalos, son preguntas. Y aquí las preguntas cobran intereses.',
  ],
  jefe: [
    c => `${c.boss} mueve ficha: ${c.regla}. No le mires a él; mira el mapa.`,
    c => `Mes de regla. ${c.regla}. Quien llega a este mes sin preparar el mazo, no sale de él.`,
  ],
  elec: [c => 'Mes doce. Nadie te dirá la cuota. Juega como si toda la ciudad te mirara, porque te mira.'],
  fin: {
    limpia: c => 'Has ganado sin que nadie te odie lo bastante. Es raro. Disfrútalo poco.',
    sucia: c => `Has ganado. ${c.distrito} no te lo va a perdonar, pero eso ya es otra campaña.`,
    veto: c => `Te vetaron en ${c.distrito}. El odio no avisa dos veces, y tenías el mapa delante.`,
    cuota: c => `Te quedaste corto en ${c.mes}. La ciudad cambió de tema. Siempre cambia de tema.`,
    urnas: c => `${c.boss} sigue en el balcón. La próxima vez llega al mes doce con más ruido del que puedas contar.`,
    purpura: c => 'Pediste perdón. Te lo dije sin decírtelo: aquí el que se disculpa ya ha perdido.',
  },
  // cierres de la formación
  nivel: {
    1: 'Ahí lo tienes: el odio. Nadie te veta por lo que dices, sino por cuántas veces lo dices en el mismo sitio.',
    2: 'El jefe no juega a tu juego: cambia la cuota cuando le conviene. Hay que llegar a él con el mazo hecho.',
    3: 'Has visto el recuento desde dentro. La próxima campaña la juegas tú, sin mí al lado. O casi.',
  },
};
const galPick = a => a[Math.floor(Math.random() * a.length)];
function galCtx() {
  const b = G && G.boss, c = G && G.cand;
  const hot = G ? G.odio.indexOf(Math.max(...G.odio)) : 0;
  return { cand: c ? c.name : '', boss: b ? b.n : 'El Régimen', regla: b ? String(b.rule).split(':')[0] : '', distrito: D[hot] ? D[hot].n : '', mes: G ? MONTHS[G.month - 1] : '' };
}

let galQ = [], galTimer = null;
function galEl() { return document.getElementById('gal'); }
function galHide() {
  const el = galEl(); if (!el || el.hidden) return;
  el.hidden = true; clearTimeout(galTimer); vnHide('gal'); if (window.NAN) NAN.callar();
  setTimeout(galFlush, 400);
}
// Muestra a Galturn fuera de la guía, en primer plano. marks: lo que señala mientras habla.
function galSay(text, anchor, marks) {
  const el = galEl(); if (!el || !text) return;
  el.className = 'coach gal vn free';
  el.innerHTML = galDialog(anchor === 'end' ? 'tras el recuento' : 'desde las sombras', { txt: text }, '<span class="more">▼ toca para seguir</span><button class="go" data-galx>Seguir ▸</button>');
  el._galLast = null; el.hidden = false;
  const mk = (marks || []).filter(Boolean);
  vnShow('gal', { el, mode: 'talk', marks: mk, onBlocked: () => { if (!vnTyped()) vnFinishTyping(); else galHide(); } });
  vnDock(el, mk);
  galType(el);
  clearTimeout(galTimer);
}
// Cola: los avisos de la partida esperan a que no haya portada, jefe ni animación delante.
function galLater(kind) { if (!G || G.lv) return; galQ.push(kind); }
function galFlush() {
  if (!galQ.length || !G || G.lv || G.galHold || curScreen !== 'run' || BUSY || G.phase !== 'play') return;
  const sp = document.getElementById('splash'), pp = document.getElementById('portada'), el = galEl();
  if ((sp && !sp.hidden) || (pp && !pp.hidden) || (el && !el.hidden)) return;
  const kind = galQ.shift(), c = galCtx();
  const t = kind === 'primera' ? galPick(GAL.primera)(c) : GAL[kind] ? galPick(GAL[kind])(c) : '';
  const mk = kind === 'jefe' ? [document.getElementById('rivalpanel')] : kind === 'qq' ? Array.from(document.querySelectorAll('#city .qq')) : kind === 'elec' ? [document.querySelector('#s-run .tb.quota')] : [];
  if (t) galSay(t, 'side', mk);
}
// Momentos de la partida libre (llamados desde el motor)
function galRunStart() {
  galQ = []; galHide();
  if (!G || G.lv || G.daily) return;
  G.galHold = true; // la presentación del jefe va primero; closeSplash() lo libera
  const free = (S.runs | 0);
  if (S.galNext4) { S.galNext4 = 0; galLater('primera'); return; }
  if (free < 4 || Math.random() < 0.4) galLater('inicio');
}
function galMonth() {
  if (!G || G.lv) return;
  const often = (S.runs | 0) < 6 || Math.random() < 0.4;
  if (G.qq && !G.galQQ && ((S.runs | 0) < 4 || Math.random() < 0.35)) { G.galQQ = 1; galLater('qq'); }
  if (isElection()) { if (often) galLater('elec'); }
  else if (ruleOn() && often) galLater('jefe');
}
// Final de partida libre: comentario generado por NaN (si responde a tiempo) o escrito a mano
function galRunEnd(kind) {
  galQ = []; galHide();
  if (!G || G.lv) return;
  const g = G, c = galCtx(), maxO = Math.max(...G.odio);
  const key = kind === 'purpura' ? 'purpura' : kind === 'win' ? (maxO <= 6 ? 'limpia' : 'sucia') : kind === 'veto' ? 'veto' : G.elec ? 'urnas' : 'cuota';
  const fallback = GAL.fin[key](c);
  const ctx = {
    verdict: $('#e-verdict') ? $('#e-verdict').textContent : '', cand: G.cand.name, partido: G.cand.party, jefe: G.boss.n,
    meses: G.hist.length, puntos: G.puntos || 0, odioMax: maxO, gano: kind === 'win', purpura: !!G.purpura,
    memes: Object.entries(G.used || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]),
  };
  const show = t => { if (G === g && curScreen === 'end') galSay(t ? esc(t) : fallback, 'end'); };
  if (window.NAN) NAN.texto('final', ctx, 4500).then(show, () => show(null)); else setTimeout(() => show(null), 900);
}
// Portada entre meses: titular generado (si llega antes de que se muestre)
function galAskTitular(T, q) {
  if (!window.NAN || !G || isElection()) return;
  const g = G, m = G.month, hot = G.odio.indexOf(Math.max(...G.odio));
  NAN.texto('titular', { mes: MONTHS[m - 1], cand: G.cand.name, habla: T, cuota: q, distrito: D[hot].n, odio: G.odio[hot], leak: G.leak && G.leak.t, diario: DIARIOS[(m + 1 + G.seed.length) % DIARIOS.length] }, 7000)
    .then(t => { if (t && G === g) { const [a, b] = t.split('|'); G.titular = { m, head: (a || '').trim(), sub: (b || '').trim() }; } });
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-galx]')) { e.preventDefault(); galHide(); return; }
  if (e.target.closest('#gal .gal-box') && !e.target.closest('button')) { if (!vnTyped()) vnFinishTyping(); else galHide(); } // tocar el cuadro: completa y después sigue
});
