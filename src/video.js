/* Corruptópolis · video de una partida (de una persona o de un agente)
 * Arma un video con la partida mes a mes: qué memes cayeron en qué distrito, el impacto contra la cuota y
 * el odio de cada distrito. Se graba en el navegador (canvas + MediaRecorder): MP4 donde se pueda, WebM si no.
 * - Formatos: PC 1920×1080 y móvil 1080×1920.
 * - Duración: completo (un ritmo fijo por mes) o acelerado para que todo dure 60 segundos.
 * Entrada: un «guion» (CORRUPTO_VIDEO.guion(G) desde una partida, o el que trae el informe de un agente).
 * Usa lo que haya del paquete del país (nombres de distritos, dibujos de memes); si falta algo, se arregla solo.
 */
(function (root) {
  'use strict'; // i18n: no
  const TXT = {
    es: { titulo: 'Video de la partida', formato: 'Formato', pc: 'PC · horizontal', movil: 'Móvil · vertical', duracion: 'Duración', completo: 'Completo · {s} s', corto: 'En 60 segundos', grabar: 'Grabar y descargar', grabando: 'Grabando… {p} % · no cambies de pestaña', listo: 'Listo: {f}', otra: 'Descargar otra vez', cerrar: 'Cerrar', nosoporta: 'Este navegador no puede grabar video. Prueba con Chrome, Edge o Firefox.', mes: 'Mes {m} de 12', cuota: 'Cuota', impacto: 'Impacto', reto: 'Reto del día nº {n}', semilla: 'Semilla {s}', contra: 'contra', total: 'Habla total', leak: 'LEAK', ok: 'CUOTA ✓', no: 'CUOTA ✗', win: 'GANÓ LAS ELECCIONES', perdio: 'PERDIÓ LAS ELECCIONES', cuotaFin: 'NO LLEGÓ A LA CUOTA', veto: 'VETADO', purpura: 'GANÓ, PERO LA PÚRPURA…', sinjugadas: 'sin memes este mes', aviso: 'Se graba en tiempo real: tarda lo mismo que dura.' }, // i18n: no
    'es-AR': { grabando: 'Grabando… {p} % · no cambiés de pestaña', nosoporta: 'Este navegador no puede grabar video. Probá con Chrome, Edge o Firefox.' }, // i18n: no
    en: { titulo: 'Run video', formato: 'Format', pc: 'Desktop · landscape', movil: 'Phone · portrait', duracion: 'Length', completo: 'Full · {s} s', corto: 'In 60 seconds', grabar: 'Record and download', grabando: 'Recording… {p} % · stay on this tab', listo: 'Done: {f}', otra: 'Download again', cerrar: 'Close', nosoporta: 'This browser can\'t record video. Try Chrome, Edge or Firefox.', mes: 'Month {m} of 12', cuota: 'Quota', impacto: 'Impact', reto: 'Daily challenge #{n}', semilla: 'Seed {s}', contra: 'vs', total: 'Total talk', leak: 'LEAK', ok: 'QUOTA ✓', no: 'QUOTA ✗', win: 'WON THE ELECTION', perdio: 'LOST THE ELECTION', cuotaFin: 'MISSED THE QUOTA', veto: 'VETOED', purpura: 'WON, BUT THE PURPLE…', sinjugadas: 'no memes this month', aviso: 'It records in real time: it takes as long as it lasts.' }, // i18n: no
  };
  const I18N = () => root.CORRUPTO_I18N || null;
  function idioma() {
    const l = (I18N() && I18N().actual) || (root.document && document.documentElement.lang) || 'es';
    return /^es-AR/i.test(l) ? 'es-AR' : /^es/i.test(l) ? 'es' : 'en';
  }
  // Primero el catálogo del juego (ui.video.*, traducible como todo lo demás); si la página no lo carga, este diccionario
  function T(k, v) {
    const i = I18N(); if (i) { const r = i.t('ui.video.' + k, v); if (r !== 'ui.video.' + k) return r; }
    const l = idioma();
    let s = (TXT[l] && TXT[l][k]) || (l === 'es-AR' && TXT.es[k]) || TXT.en[k] || k;
    for (const x in v || {}) s = s.split('{' + x + '}').join(v[x]);
    return s;
  }
  // Lo del paquete del país vive en constantes globales de otros scripts (no en window): se leen así
  const pk = {
    D: () => typeof D !== 'undefined' ? D : null, POLY: () => typeof POLY !== 'undefined' ? POLY : null,
    MONTHS: () => typeof MONTHS !== 'undefined' ? MONTHS : null, POOL: () => typeof POOL !== 'undefined' ? POOL : [],
    EVO: () => typeof EVO !== 'undefined' ? EVO : [], CAP: () => typeof CAP !== 'undefined' ? CAP : {},
    PAPER: () => typeof PAPER !== 'undefined' ? PAPER : '#f2eee3', MEME_IMG: () => typeof MEME_IMG !== 'undefined' ? MEME_IMG : {},
    memeArt: () => typeof memeArt === 'function' ? memeArt : null, capText: () => typeof capText === 'function' ? capText : null,
    faceSVG: () => typeof faceSVG === 'function' ? faceSVG : null,
  };

  // ---------- el guion: lo que hace falta de una partida ----------
  function guion(G) {
    const hist = G.hist || [];
    const meses = (G.vid && G.vid.length ? G.vid : hist.map((h, i) => ({ m: i + 1, j: [], T: h.T, q: h.q, ok: h.T >= h.q }))).map(x => ({ ...x }));
    return {
      seed: G.seed, daily: G.daily || 0,
      boss: G.boss ? { id: G.boss.id, n: G.boss.n, t: G.boss.t, face: G.boss.face } : null,
      cand: G.cand ? { name: G.cand.name, party: G.cand.party, face: G.cand.face } : null,
      meses, fin: { kind: G.endKind === 'purpura' ? 'anulada' : (G.endKind || ''), total: G.total || 0, puntos: G.puntos || 0, v: (G.veredicto && G.veredicto.v) || '', s: (G.veredicto && G.veredicto.s) || '' },
    };
  }

  // ---------- tiempos ----------
  const BASE = { intro: 3.5, mes: 7, fin: 5 };
  function duraciones(g, modo) {
    const n = Math.max(1, g.meses.length);
    const full = BASE.intro + n * BASE.mes + BASE.fin;
    const k = modo === '60' ? 60 / full : 1;
    return { intro: BASE.intro * k, mes: BASE.mes * k, fin: BASE.fin * k, total: full * k, full };
  }

  // ---------- recursos: dibujos de memes y caras, como imágenes ----------
  const cargar = (src, cors) => new Promise(res => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const svgImg = svg => cargar('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  // El dibujo del meme, sin depender de la página: imagen subida (memes de la comunidad) o dibujo del paquete
  async function memeImg(id, lin) {
    const sub = (root.UIMG && root.UIMG[id]) || pk.MEME_IMG()[id];
    if (sub) { const im = await cargar(sub, true); if (im) return im; }
    const art = pk.memeArt(); if (!art) return null;
    try {
      const cap = pk.CAP()[id] || ['', '']; const ct = pk.capText() || (() => '');
      return await svgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="${pk.PAPER()}"/>${art({ id, lin })}${ct(cap[0], 20)}${ct(cap[1], 113)}</svg>`);
    } catch (e) { return null; }   // sin dibujo: se usa la tarjeta lisa
  }
  const conNs = s => s && !/xmlns=/.test(s) ? s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"') : s;
  const cache = new WeakMap();
  function recursos(g) {
    if (cache.has(g)) return cache.get(g);
    const p = (async () => {
      const R = { memes: {}, caras: {} };
      const ids = new Set(); g.meses.forEach(x => (x.j || []).forEach(j => ids.add(j[0])));
      const linDe = id => { const r = pk.POOL().find(x => x[0] === id) || ((pk.EVO().find(e => e.c[0] === id) || {}).c); return r ? r[2] : 0; };
      await Promise.all([...ids].map(async id => { const im = await memeImg(id, linDe(id)); if (im) R.memes[id] = im; }));
      const fs = pk.faceSVG();
      if (fs) for (const [k, p] of [['cand', g.cand], ['boss', g.boss]]) if (p && p.face) { try { R.caras[k] = await svgImg(conNs(fs(p.face, 320))); } catch (e) { /* sin cara */ } }
      return R;
    })();
    cache.set(g, p); return p;
  }

  // ---------- dibujo ----------
  const C = { ink: '#0c1020', panel: '#141a2c', line: '#2a3352', dim: '#8690b0', fg: '#ece8da', sodium: '#ffb547', viral: '#ff6fb0', habla: '#5fd4e0', odio: '#ff4f6a', ok: '#7be08a', river: '#16324a' };
  const FD = '"Chakra Petch","Arial Narrow",Impact,sans-serif', FM = '"IBM Plex Mono",ui-monospace,monospace', FS = '"IBM Plex Sans",system-ui,sans-serif'; // i18n: no
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = x => 1 - Math.pow(1 - clamp(x), 3);
  const nf = n => (I18N() ? I18N().num(Math.round(n)) : Math.round(n).toLocaleString(idioma() === 'en' ? 'en-US' : 'es-ES'));
  const distritos = () => (pk.D() && pk.D().length === 6 ? pk.D().map(d => d.n) : ['Puerto', 'Cabildo', 'Iglesia', 'Polideportivo', 'Universidad', 'Marina']); // i18n: no
  const POLY0 = [[[628, 205], [850, 225], [856, 440], [632, 422]], [[336, 214], [592, 200], [612, 392], [322, 408]], [[40, 190], [232, 160], [318, 210], [302, 420], [62, 432]], [[310, 432], [620, 436], [652, 582], [280, 586]], [[250, 30], [562, 20], [582, 172], [330, 198], [240, 150]], [[592, 20], [842, 30], [852, 210], [604, 190]]];
  const poly = () => (pk.POLY() && pk.POLY().length === 6 ? pk.POLY() : POLY0);
  const centro = p => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
  function texto(ctx, s, x, y, { size = 32, font = FS, color = C.fg, align = 'left', weight = 400, max = 0 } = {}) {
    ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    if (max) { let w = ctx.measureText(s).width; let sz = size; while (w > max && sz > 10) { sz -= 2; ctx.font = `${weight} ${sz}px ${font}`; w = ctx.measureText(s).width; } }
    ctx.fillText(s, x, y);
  }
  function layout(W, H) {
    const port = H > W;
    if (!port) return { port, head: [60, 50, W - 120, 120], map: [60, 210, 1150, 690], side: [1260, 210, 600, 690], foot: [60, H - 110, W - 120, 70] };
    return { port, head: [50, 60, W - 100, 190], map: [40, 300, W - 80, 640], side: [50, 990, W - 100, 690], foot: [50, H - 140, W - 100, 90] };
  }
  function mapa(ctx, L, g, i, u, R) {
    const [mx, my, mw, mh] = L.map; const k = Math.min(mw / 1000, mh / 600); const ox = mx + (mw - 1000 * k) / 2, oy = my + (mh - 600 * k) / 2;
    const P = poly(); const N = distritos(); const mes = g.meses[i] || {};
    const antes = i > 0 ? (g.meses[i - 1].od || [0, 0, 0, 0, 0, 0]) : [0, 0, 0, 0, 0, 0]; const despues = mes.od || antes;
    const f = ease((u - .78) / .14);
    ctx.fillStyle = C.panel; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = C.river; ctx.beginPath(); ctx.moveTo(ox + 880 * k, oy); ctx.lineTo(ox + 1000 * k, oy); ctx.lineTo(ox + 1000 * k, oy + 600 * k); ctx.lineTo(ox + 862 * k, oy + 600 * k); ctx.quadraticCurveTo(ox + 850 * k, oy + 430 * k, ox + 884 * k, oy + 300 * k); ctx.quadraticCurveTo(ox + 900 * k, oy + 150 * k, ox + 880 * k, oy); ctx.fill();
    P.forEach((p, d) => {
      const o = antes[d] + (despues[d] - antes[d]) * f; const heat = clamp(o / 12);
      ctx.beginPath(); p.forEach(([x, y], n) => n ? ctx.lineTo(ox + x * k, oy + y * k) : ctx.moveTo(ox + x * k, oy + y * k)); ctx.closePath();
      ctx.fillStyle = `rgba(${Math.round(40 + 215 * heat)},${Math.round(52 + 27 * heat)},${Math.round(82 + 24 * heat)},.92)`; ctx.fill(); // i18n: no
      const leak = mes.lk === d; ctx.lineWidth = leak ? 6 : 2; ctx.strokeStyle = leak ? C.odio : C.line; ctx.stroke();
    });
    // las cartas caen en su distrito (varias en el mismo distrito se abren en abanico)
    const js = mes.j || []; const cw = 140 * k, ch = cw * .75; const porD = {}, idx = js.map(j => (porD[j[1]] = (porD[j[1]] || 0) + 1) - 1);
    js.forEach((j, n) => {
      const t0 = .14 + n * (.4 / Math.max(1, js.length)); const a = ease((u - t0) / .12); if (a <= 0) return;
      const cnt = porD[j[1]], off = (idx[n] - (cnt - 1) / 2);
      const [cx, cy] = centro(P[j[1]]); const tx = ox + cx * k - cw / 2 + off * 60 * k, ty = oy + cy * k - 4 * k + Math.abs(off) * 8 * k;
      const sx = L.port ? tx : mx + mw, sy = L.port ? my + mh + 60 : ty;
      const x = sx + (tx - sx) * a, y = sy + (ty - sy) * a;
      ctx.save(); ctx.globalAlpha = clamp(a * 1.4); ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate(off * .07); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 16;
      const im = R.memes[j[0]]; if (im) ctx.drawImage(im, -cw / 2, -ch / 2, cw, ch); else { ctx.fillStyle = '#f2eee3'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.shadowBlur = 0; texto(ctx, String(j[4] || j[0]).slice(0, 18), 0, 6, { size: 16, color: C.ink, align: 'center', weight: 600, max: cw - 10 }); }
      ctx.restore();
    });
    // los nombres y el odio, siempre encima de las cartas
    const sz = Math.round(36 * k), halo = (fn) => { ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(12,16,32,.85)'; ctx.lineWidth = Math.max(4, sz * .22); fn(true); ctx.restore(); fn(false); };
    P.forEach((p, d) => {
      const o = antes[d] + (despues[d] - antes[d]) * f; const [cx, cy] = centro(p); const X = ox + cx * k, Y = oy + cy * k;
      const linea = (s, y, opt) => halo(st => { ctx.font = `${opt.weight || 400} ${opt.size}px ${opt.font}`; ctx.textAlign = 'center'; if (st) ctx.strokeText(s, X, y); else { ctx.fillStyle = opt.color; ctx.fillText(s, X, y); } });
      const lk = mes.lk === d;
      linea(N[d], Y - 44 * k, { size: sz, font: FD, weight: 700, color: C.fg });
      linea((o >= 12 ? '⛔ ' : '') + Math.round(o) + '/12' + (lk ? ' · ' + T('leak') : ''), Y - 14 * k, { size: Math.round(sz * .62), font: FM, weight: 600, color: o >= 9 || lk ? C.odio : '#b8c0dc' });
    });
  }
  function lateral(ctx, L, g, i, u) {
    const [x, y, w, h] = L.side; const mes = g.meses[i] || {}; const js = mes.j || [];
    ctx.fillStyle = C.panel; ctx.fillRect(x, y, w, h); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    const N = distritos(); const fila = L.port ? 92 : 100; let yy = y + 70;
    if (!js.length) texto(ctx, T('sinjugadas'), x + 30, yy, { size: 30, color: C.dim });
    js.forEach((j, n) => {
      const t0 = .14 + n * (.4 / Math.max(1, js.length)); const a = clamp((u - t0) / .1); if (a <= 0) return;
      ctx.globalAlpha = a; texto(ctx, String(j[4] || j[0]), x + 30, yy, { size: 34, font: FD, weight: 700, max: w - 60 });
      texto(ctx, `→ ${N[j[1]]}   `, x + 30, yy + 38, { size: 26, font: FM, color: C.dim });
      texto(ctx, `${nf(j[2])} × ${j[3]}`, x + w - 30, yy + 38, { size: 28, font: FM, color: C.habla, align: 'right', weight: 600 });
      ctx.globalAlpha = 1; yy += fila;
    });
    // impacto contra la cuota
    const q = mes.q || 1, Tt = mes.T || 0; const a = ease((u - .6) / .2); const val = Tt * a;
    const by = y + h - (L.port ? 210 : 230);
    texto(ctx, T('impacto'), x + 30, by, { size: 26, font: FM, color: C.dim });
    texto(ctx, nf(val), x + 30, by + 74, { size: 76, font: FD, weight: 700, color: val >= q ? C.ok : C.fg });
    texto(ctx, `${T('cuota')} ${nf(q)}`, x + w - 30, by + 74, { size: 30, font: FM, color: C.sodium, align: 'right' });
    const bw = w - 60; ctx.fillStyle = C.line; ctx.fillRect(x + 30, by + 100, bw, 18); ctx.fillStyle = val >= q ? C.ok : C.sodium; ctx.fillRect(x + 30, by + 100, bw * clamp(val / q), 18);
    if (u > .82) { const s = ease((u - .82) / .1); ctx.save(); ctx.globalAlpha = s; texto(ctx, mes.ok ? T('ok') : T('no'), x + w / 2, by - 40, { size: 54, font: FD, weight: 700, color: mes.ok ? C.ok : C.odio, align: 'center' }); ctx.restore(); }
  }
  function cabecera(ctx, L, g, i) {
    const [x, y, w] = L.head; const mes = g.meses[i] || { m: i + 1 }; const meses = pk.MONTHS() && pk.MONTHS().length === 12 ? pk.MONTHS() : null;
    texto(ctx, 'CORRUPTÓPOLIS', x, y + 56, { size: L.port ? 64 : 60, font: FD, weight: 700, color: C.sodium });
    const sub = `${T('mes', { m: mes.m })}${meses ? ' · ' + meses[mes.m - 1] : ''}`;
    if (L.port) texto(ctx, sub, x, y + 120, { size: 40, font: FM, color: C.fg });
    else texto(ctx, sub, x + w, y + 56, { size: 40, font: FM, color: C.fg, align: 'right' });
    const quien = g.cand ? `${g.cand.name}${g.boss ? ` ${T('contra')} ${g.boss.n}` : ''}` : '';
    texto(ctx, quien, x, y + (L.port ? 170 : 104), { size: 30, color: C.dim, max: w });
  }
  function pie(ctx, L, g) {
    const [x, y, w] = L.foot; const etiqueta = g.daily ? T('reto', { n: g.daily }) : T('semilla', { s: g.seed });
    texto(ctx, etiqueta, x, y + 44, { size: 28, font: FM, color: C.dim });
    texto(ctx, 'corruptopolis.world', x + w, y + 44, { size: 30, font: FM, color: C.sodium, align: 'right', weight: 600 });
  }
  function intro(ctx, W, H, L, g, u, R) {
    const a = ease(u / .3);
    ctx.globalAlpha = a;
    texto(ctx, 'CORRUPTÓPOLIS', W / 2, H * (L.port ? .22 : .2), { size: L.port ? 120 : 130, font: FD, weight: 700, color: C.sodium, align: 'center', max: W - 80 });
    texto(ctx, g.daily ? T('reto', { n: g.daily }) : T('semilla', { s: g.seed }), W / 2, H * (L.port ? .27 : .29), { size: 40, font: FM, color: C.dim, align: 'center' });
    const fila = (who, img, nombre, sub, cx, cy) => {
      const r = L.port ? 170 : 150;
      if (img) ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2); else { ctx.fillStyle = C.panel; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
      texto(ctx, nombre || '', cx, cy + r + 66, { size: 52, font: FD, weight: 700, align: 'center', max: L.port ? W - 100 : W / 2 - 80 });
      texto(ctx, sub || '', cx, cy + r + 112, { size: 30, color: C.dim, align: 'center', max: L.port ? W - 100 : W / 2 - 80 });
    };
    if (L.port) { fila('cand', R.caras.cand, g.cand && g.cand.name, g.cand && g.cand.party, W / 2, H * .42); texto(ctx, T('contra').toUpperCase(), W / 2, H * .6, { size: 48, font: FM, color: C.viral, align: 'center' }); fila('boss', R.caras.boss, g.boss && g.boss.n, g.boss && g.boss.t, W / 2, H * .72); }
    else { fila('cand', R.caras.cand, g.cand && g.cand.name, g.cand && g.cand.party, W * .27, H * .55); texto(ctx, T('contra').toUpperCase(), W / 2, H * .57, { size: 56, font: FM, color: C.viral, align: 'center' }); fila('boss', R.caras.boss, g.boss && g.boss.n, g.boss && g.boss.t, W * .73, H * .55); }
    ctx.globalAlpha = 1;
  }
  // Varias líneas que entran en un ancho (para la frase del veredicto)
  function parrafo(ctx, s, x, y, w, { size = 30, color = C.dim, font = FS, lh = 1.35, max = 3 } = {}) {
    ctx.font = `400 ${size}px ${font}`; const pal = String(s || '').split(/\s+/); const lin = []; let cur = '';
    for (const p of pal) { const t = cur ? cur + ' ' + p : p; if (ctx.measureText(t).width > w && cur) { lin.push(cur); cur = p; } else cur = t; }
    if (cur) lin.push(cur); if (lin.length > max) { lin.length = max; lin[max - 1] += '…'; }
    lin.forEach((l, n) => texto(ctx, l, x, y + n * size * lh, { size, color, font, align: 'center' }));
  }
  function final(ctx, W, H, L, g, u) {
    const k = g.fin.kind, ult = g.meses[g.meses.length - 1] || {};
    const t = (g.fin.v || (k === 'win' ? T('win') : k === 'anulada' || k === 'purpura' ? T('purpura') : k === 'veto' ? T('veto') : ult.m === 12 ? T('perdio') : T('cuotaFin'))).toUpperCase();
    const col = k === 'win' || k === 'lvok' ? C.ok : k === 'anulada' || k === 'purpura' ? '#c98bff' : C.odio;
    const a = ease(u / .25);
    ctx.globalAlpha = a;
    texto(ctx, t, W / 2, H * (L.port ? .3 : .27), { size: L.port ? 92 : 110, font: FD, weight: 700, color: col, align: 'center', max: W - 100 });
    if (g.fin.s) parrafo(ctx, g.fin.s, W / 2, H * (L.port ? .36 : .37), L.port ? W - 140 : W * .62, { size: L.port ? 34 : 32, max: L.port ? 6 : 4 });
    texto(ctx, T('total'), W / 2, H * (L.port ? .55 : .6), { size: 36, font: FM, color: C.dim, align: 'center' });
    texto(ctx, nf(g.fin.total * ease(u / .6)), W / 2, H * (L.port ? .55 : .6) + (L.port ? 130 : 120), { size: L.port ? 130 : 120, font: FD, weight: 700, color: C.habla, align: 'center' });
    // la tira de los doce meses, como la que se comparte
    const n = 12, cw = Math.min(70, (W - 160) / n), gap = 10, x0 = W / 2 - (n * cw + (n - 1) * gap) / 2, yy = H * (L.port ? .7 : .8);
    for (let i = 0; i < n; i++) { const m = g.meses[i]; ctx.fillStyle = !m ? C.line : !m.ok ? C.odio : m.T >= m.q * 2 ? C.ok : C.habla; ctx.globalAlpha = a * clamp((u - .15 - i * .02) / .1); ctx.fillRect(x0 + i * (cw + gap), yy, cw, cw); }
    ctx.globalAlpha = a;
    texto(ctx, 'corruptopolis.world', W / 2, H * (L.port ? .86 : .93), { size: 48, font: FM, color: C.sodium, align: 'center', weight: 600 });
    ctx.globalAlpha = 1;
  }
  function frame(ctx, W, H, g, R, t, dur) {
    const L = layout(W, H);
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
    if (t < dur.intro) return intro(ctx, W, H, L, g, t / dur.intro, R);
    const tm = t - dur.intro, n = g.meses.length;
    if (tm < n * dur.mes) {
      const i = Math.min(n - 1, Math.floor(tm / dur.mes)), u = (tm - i * dur.mes) / dur.mes;
      cabecera(ctx, L, g, i); mapa(ctx, L, g, i, u, R); lateral(ctx, L, g, i, u); pie(ctx, L, g); return;
    }
    final(ctx, W, H, L, g, clamp((tm - n * dur.mes) / dur.fin));
  }

  // ---------- grabar ----------
  // El canvas solo usa una fuente web si ya está cargada: se piden antes de dibujar (si no hay, se usa la del sistema)
  function fuentes() { try { return Promise.race([Promise.all(['700 40px "Chakra Petch"', '400 30px "IBM Plex Mono"', '600 30px "IBM Plex Mono"', '400 30px "IBM Plex Sans"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]); } catch (e) { return Promise.resolve(); } }
  const TIPOS = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']; // i18n: no
  function tipo() { if (typeof MediaRecorder === 'undefined') return null; return TIPOS.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || null; }
  async function grabar(g, { formato = 'pc', duracion = 'completo', canvas, onProgress } = {}) {
    const mime = tipo(); if (!mime) throw new Error('nosoporta');
    const [W, H] = formato === 'movil' ? [1080, 1920] : [1920, 1080];
    const cv = canvas || document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    await fuentes(); const R = await recursos(g); const dur = duraciones(g, duracion === '60' ? '60' : 'completo');
    frame(ctx, W, H, g, R, 0, dur);
    const rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 8e6 });
    const trozos = []; rec.ondataavailable = e => { if (e.data && e.data.size) trozos.push(e.data); };
    const fin = new Promise(res => { rec.onstop = res; });
    rec.start(500);
    const t0 = performance.now();
    await new Promise(res => {
      const paso = () => { const t = (performance.now() - t0) / 1000; frame(ctx, W, H, g, R, Math.min(t, dur.total), dur); if (onProgress) onProgress(Math.min(1, t / dur.total)); if (t >= dur.total) return res(); setTimeout(paso, 1000 / 30); };
      paso();
    });
    rec.stop(); await fin;
    const ext = /mp4/.test(mime) ? 'mp4' : 'webm';
    return { blob: new Blob(trozos, { type: mime.split(';')[0] }), ext, nombre: `corruptopolis-${g.daily ? 'reto-' + g.daily : String(g.seed || 'partida').toLowerCase()}-${formato}${duracion === '60' ? '-60s' : ''}.${ext}` }; // i18n: no
  }

  // ---------- la ventana ----------
  function estilos() {
    if (document.getElementById('cv-estilos')) return;
    const s = document.createElement('style'); s.id = 'cv-estilos';
    s.textContent = '.cv-fondo{position:fixed;inset:0;background:rgba(6,8,16,.86);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}.cv-caja{background:#141a2c;border:1px solid #2a3352;color:#ece8da;max-width:760px;width:100%;max-height:100%;overflow:auto;padding:18px 20px;font:15px/1.5 "IBM Plex Sans",system-ui,sans-serif}.cv-caja h3{margin:0 0 10px;font:700 24px "Chakra Petch",sans-serif}.cv-op{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}.cv-op button,.cv-acc button,.cv-acc a{background:transparent;color:#ece8da;border:1px solid #2a3352;padding:8px 12px;font:12px "IBM Plex Mono",monospace;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;text-decoration:none}.cv-op button[aria-pressed=true]{background:#ffb547;color:#0c1020;border-color:#ffb547}.cv-acc{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}.cv-acc .pri{background:#ffb547;color:#0c1020;border-color:#ffb547}.cv-lbl{font:11px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#8690b0}.cv-prev{width:100%;max-height:46vh;object-fit:contain;background:#0c1020;border:1px solid #2a3352;display:block;margin-top:8px}.cv-msg{color:#8690b0;font-size:13px}';
    document.head.appendChild(s);
  }
  function abrir(g) {
    if (!g || !g.meses) return;
    estilos();
    const op = { formato: 'pc', duracion: 'completo' }; let ocupado = false, url = null;
    const fondo = document.createElement('div'); fondo.className = 'cv-fondo';
    fondo.innerHTML = `<div class="cv-caja" role="dialog" aria-modal="true"><h3></h3><div class="cv-lbl" data-l="formato"></div><div class="cv-op" data-g="formato"><button data-v="pc"></button><button data-v="movil"></button></div><div class="cv-lbl" data-l="duracion"></div><div class="cv-op" data-g="duracion"><button data-v="completo"></button><button data-v="60"></button></div><canvas class="cv-prev"></canvas><div class="cv-acc"><button class="pri" data-a="grabar"></button><a data-a="bajar" hidden></a><button data-a="cerrar"></button><span class="cv-msg"></span></div></div>`;
    document.body.appendChild(fondo);
    const $ = s => fondo.querySelector(s); const cv = $('canvas'); const msg = $('.cv-msg');
    const pintar = async () => {
      $('h3').textContent = T('titulo'); $('[data-l=formato]').textContent = T('formato'); $('[data-l=duracion]').textContent = T('duracion');
      $('[data-v=pc]').textContent = T('pc'); $('[data-v=movil]').textContent = T('movil');
      $('[data-v=completo]').textContent = T('completo', { s: Math.round(duraciones(g, 'completo').total) }); $('[data-v="60"]').textContent = T('corto');
      $('[data-a=grabar]').textContent = T('grabar'); $('[data-a=cerrar]').textContent = T('cerrar');
      fondo.querySelectorAll('.cv-op').forEach(o => o.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(op[o.dataset.g] === b.dataset.v))));
      if (!ocupado) { const [W, H] = op.formato === 'movil' ? [1080, 1920] : [1920, 1080]; cv.width = W; cv.height = H; await fuentes(); const R = await recursos(g); frame(cv.getContext('2d'), W, H, g, R, duraciones(g, op.duracion).intro + duraciones(g, op.duracion).mes * .7, duraciones(g, op.duracion)); }
      if (!tipo()) { msg.textContent = T('nosoporta'); $('[data-a=grabar]').disabled = true; } else if (!ocupado && !url) msg.textContent = T('aviso');
    };
    const cerrar = () => { if (ocupado) return; if (url) URL.revokeObjectURL(url); fondo.remove(); };
    fondo.addEventListener('click', async e => {
      if (e.target === fondo) return cerrar();
      const b = e.target.closest('button'); if (!b || ocupado) return;
      const grupo = b.parentElement.dataset.g;
      if (grupo) { op[grupo] = b.dataset.v; return pintar(); }
      if (b.dataset.a === 'cerrar') return cerrar();
      if (b.dataset.a === 'grabar') {
        ocupado = true; b.disabled = true; const a = $('[data-a=bajar]'); a.hidden = true;
        try {
          const r = await grabar(g, { ...op, canvas: cv, onProgress: p => { msg.textContent = T('grabando', { p: Math.round(p * 100) }); } });
          if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(r.blob);
          a.href = url; a.download = r.nombre; a.textContent = T('otra'); a.hidden = false; a.click();
          msg.textContent = T('listo', { f: r.nombre });
        } catch (err) { msg.textContent = err && err.message === 'nosoporta' ? T('nosoporta') : String(err && err.message || err); }
        ocupado = false; b.disabled = false;
      }
    });
    pintar();
  }

  root.CORRUPTO_VIDEO = { guion, abrir, grabar, duraciones, frame, recursos };
})(typeof window !== 'undefined' ? window : globalThis);
