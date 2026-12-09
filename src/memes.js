/* Corruptópolis · tu corpus de memes (nivel 7+)
 * Desde el nivel 7, cada victoria te deja subir un meme (12 como máximo). La aduana (IA de NaN,
 * en el servidor) decide si entra y qué carta es: familia, modo y cifras con una fórmula fija.
 * Tus memes viven en tu corpus: uno empieza en tu mazo en cada partida libre y aparecen como premio.
 * Cuantas más victorias logres jugándolos, más Resonancia ganan (+1 a las 3 y a las 8).
 * El reto del día, la formación y las partidas de agentes no los usan.
 * Usa del motor: UPOOL (corpus como filas de carta), y del juego: S, G, LIN, MODO_ES, memeSVG, esc.
 */
(function () {
  'use strict'; // i18n: no
  // textos para personas: catálogos de /i18n (claves memes.*), en el idioma del jugador
  const T = (k, v) => (window.CORRUPTO_I18N ? CORRUPTO_I18N.t(k, v) : k);
  const MAX = 12;
  const C = { memes: [], cupo: null, cargado: false, cargando: null };
  window.UIMG = window.UIMG || {};
  const $ = s => document.querySelector(s);
  const net = () => window.NET && NET.configured;

  function filas() {
    // R ya llega con el bonus de victorias calculado en el servidor
    UPOOL = C.memes.filter(m => m.estado !== 'retirado').map(m => ['u:' + m.id, m.titulo, m.ficha.familia | 0, m.ficha.R | 0, m.ficha.N | 0, m.ficha.Q | 0, 'jugador', m.ficha.modo | 0, m.ficha.frase || '']);
    window.UIMG = {}; C.memes.forEach(m => { if (m.img) UIMG['u:' + m.id] = m.img; });
  }
  async function api(accion, opts) {
    const tok = await NET.token();
    if (!tok) return { error: 'cuenta', mensaje: T('memes.entra') };
    const desde = encodeURIComponent((GAME.getS().lv7) || 0);
    const r = await fetch(`/api/memes?accion=${accion}&desde=${desde}`, Object.assign({ headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' } }, opts || {})); // i18n: no (petición)
    let j = {}; try { j = await r.json(); } catch (e) {}
    return j;
  }
  async function cargar() {
    if (!net() || !NET.real()) { C.memes = []; C.cupo = null; C.cargado = false; filas(); return; }
    if (C.cargando) return C.cargando;
    C.cargando = api('mios').then(j => { if (j && j.memes) { C.memes = j.memes; C.cupo = j.cupo; C.cargado = true; filas(); } })
      .catch(() => {}).finally(() => { C.cargando = null; });
    return C.cargando;
  }
  addEventListener('corrupto:cuenta', () => setTimeout(cargar, 50));

  // Al acabar una partida: cuenta jugadas y victorias de tus memes
  function uso(ids, gano) {
    if (!ids.length || !net() || !NET.real()) return;
    api('uso', { method: 'POST', body: JSON.stringify({ ids, gano: !!gano }) }).then(() => cargar()).catch(() => {});
  }

  /* ---------- pantalla final: ofrecer la subida ---------- */
  function puedeSubir() { return typeof gLevel === 'function' && gLevel() >= LV_GATE && campDone(); }
  function lineaFinal(gano) {
    if (!gano || !puedeSubir() || !G || G.lv) return;
    const box = $('#e-extra'); if (!box) return;
    const line = document.createElement('div'); line.className = 'netline memeline'; // i18n: no
    if (!net()) return;
    if (!NET.real()) {
      line.innerHTML = `<span class="c-sod">🎴 ${T('memes.nivel7', { n: dispLv(LV_GATE) })}</span><button class="btn" data-acct data-auth="register">${T('memes.crea_cuenta')}</button>`;
      box.prepend(line); return;
    }
    const n = C.memes.length;
    if (n >= MAX) { line.innerHTML = `<span class="hint">${T('memes.completo', { max: MAX })}</span><button class="btn" data-memever>${T('memes.ver_corpus')}</button>`; box.prepend(line); return; }
    G.memeVictoria = true;
    line.innerHTML = `<span class="c-sod">🎴 ${T('memes.victoria', { lv: dispLv(gLevel()), n, max: MAX })}</span><button class="btn primary" data-memeup>${T('memes.subir_btn')}</button>`;
    box.prepend(line);
  }

  /* ---------- ventana de subida ---------- */
  let imgData = '';
  function cartaHTML(m) {
    const f = m.ficha, c = { id: 'u:' + m.id, name: m.titulo, lin: f.familia, modo: f.modo };
    return `<div class="mu-card" style="--lc:${LC[f.familia]}"><div class="mu-art">${memeSVG(c)}</div><div class="mu-body"><div class="eyebrow" style="color:${LC[f.familia]}">${esc(LIN[f.familia])} · ${esc(MODO_ES[f.modo])}</div><b>${esc(m.titulo)}</b><div class="hint">${esc(f.frase || '')}</div>
      <div class="mu-stats"><span title="Resonancia: cuánto habla genera">R ${f.R}${f.bonus ? `<em>+${f.bonus}</em>` : ''}</span><span title="Duración: meses que la ciudad lo recuerda">N ${f.N}</span><span title="Quemadura: odio que genera">Q ${f.Q}</span></div>
      ${f.ancestro ? `<div class="hint mono" style="font-size:11px">${T(f.variante ? 'memes.variante' : 'memes.pariente', { m: esc(f.ancestro.nombre), pct: Math.round((f.novedad || 0) * 100) })}</div>` : ''}
      ${m.jugadas ? `<div class="hint mono" style="font-size:11px">${T('memes.jugado', { n: m.jugadas, v: m.victorias })}</div>` : ''}</div></div>`;
  }
  function corpusHTML() {
    if (!C.memes.length) return `<div class="hint">${T('memes.ninguno')}</div>`;
    return `<div class="mu-grid">${C.memes.map(cartaHTML).join('')}</div>`;
  }
  function abrir(modo) {
    const ov = $('#memeup'); if (!ov) return;
    imgData = '';
    const subir = modo === 'subir' && G && G.memeVictoria && !G.memeHecho;
    $('#mu-title').textContent = T(subir ? 'memes.sube_titulo' : 'memes.tu_corpus');
    $('#mu-count').textContent = `${C.memes.length}/${MAX}`;
    $('#mu-form').hidden = !subir;
    $('#mu-res').innerHTML = '';
    $('#mu-prev').innerHTML = `<span class="hint">${T('memes.elige')}</span>`;
    ['#mu-titulo', '#mu-texto'].forEach(s => { $(s).value = ''; });
    $('#mu-ok').checked = false;
    $('#mu-list').innerHTML = corpusHTML();
    ov.hidden = false;
    if (!C.cargado) cargar().then(() => { $('#mu-list').innerHTML = corpusHTML(); $('#mu-count').textContent = `${C.memes.length}/${MAX}`; });
  }
  function cerrar() { const ov = $('#memeup'); if (ov) ov.hidden = true; }

  // Reduce la imagen a 720 px como mucho y la pasa a JPEG: pesa menos y pierde los metadatos (GPS, cámara…)
  function preparar(file) {
    return new Promise((res, rej) => {
      if (!file || !/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return rej(new Error(T('memes.err.formato')));
      if (file.size > 12 * 1024 * 1024) return rej(new Error(T('memes.err.grande')));
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, 720 / Math.max(im.width, im.height));
        const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        let q = 0.86, d = cv.toDataURL('image/jpeg', q);
        while (d.length > 1.3e6 && q > 0.4) { q -= 0.12; d = cv.toDataURL('image/jpeg', q); }
        res(d);
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error(T('memes.err.leer'))); };
      im.src = url;
    });
  }
  async function enviar() {
    const res = $('#mu-res'), btn = $('#mu-send');
    const titulo = $('#mu-titulo').value.trim(), texto = $('#mu-texto').value.trim();
    if (!imgData) { res.innerHTML = `<span class="c-odio">${T('memes.err.falta')}</span>`; return; }
    if (titulo.length < 2) { res.innerHTML = `<span class="c-odio">${T('memes.err.titulo')}</span>`; return; }
    if (!$('#mu-ok').checked) { res.innerHTML = `<span class="c-odio">${T('memes.err.confirma')}</span>`; return; }
    btn.disabled = true; res.innerHTML = `<span class="hint">${T('memes.aduana_mira')}</span>`;
    try {
      if (G && G.netP) await Promise.race([G.netP, new Promise(r => setTimeout(r, 8000))]); // que la victoria ya esté guardada
      const j = await api('subir', { method: 'POST', body: JSON.stringify({ imagen: imgData, titulo, texto, desde: GAME.getS().lv7 || 0 }) });
      if (j.ok && j.meme) {
        G.memeHecho = true;
        C.memes.push(j.meme); C.cupo = j.cupo || C.cupo; filas();
        $('#mu-form').hidden = true;
        res.innerHTML = `<div class="c-ok" style="font-weight:600">${T('memes.entra_corpus')}</div>${cartaHTML(j.meme)}<div class="hint">${T('memes.desde_proxima')}</div>`;
        $('#mu-list').innerHTML = corpusHTML(); $('#mu-count').textContent = `${C.memes.length}/${MAX}`;
        document.querySelectorAll('.memeline').forEach(l => { l.innerHTML = `<span class="c-ok">${T('memes.entro', { m: esc(j.meme.titulo), n: C.memes.length, max: MAX })}</span><button class="btn" data-memever>${T('memes.ver_corpus')}</button>`; });
        if (window.MEDIR) MEDIR('meme_subido', { familia: j.meme.ficha.familia, modo: j.meme.ficha.modo, R: j.meme.ficha.R, novedad: j.meme.ficha.novedad || 0, variante: !!j.meme.ficha.variante });
      } else if (j.ok === false) {
        res.innerHTML = `<span class="c-odio">${T('memes.rechazo', { motivo: esc(j.motivo || '') })}</span><div class="hint">${T('memes.no_cuenta')}</div>`;
        if (window.MEDIR) MEDIR('meme_rechazado', {});
      } else res.innerHTML = `<span class="c-odio">${esc(j.mensaje || T('memes.err.subir'))}</span>`;
    } catch (e) { res.innerHTML = `<span class="c-odio">${T('memes.err.conexion')}</span>`; }
    btn.disabled = false;
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-memeup]')) { e.preventDefault(); abrir('subir'); return; }
    if (e.target.closest('[data-memever]')) { e.preventDefault(); abrir('ver'); return; }
    if (e.target.closest('[data-muclose]')) { e.preventDefault(); cerrar(); return; }
    if (e.target.closest('#mu-send')) { e.preventDefault(); enviar(); }
  });
  document.addEventListener('change', async e => {
    if (e.target.id !== 'mu-file') return;
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { imgData = await preparar(f); $('#mu-prev').innerHTML = `<img src="${imgData}" alt="Vista previa del meme">`; $('#mu-res').innerHTML = ''; }
    catch (err) { imgData = ''; $('#mu-prev').innerHTML = `<span class="c-odio">${esc(err.message)}</span>`; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#memeup') && !$('#memeup').hidden) { e.stopPropagation(); cerrar(); } }, true);

  window.MEMES = { cargar, uso, lineaFinal, abrir, estado: () => C };
})();
