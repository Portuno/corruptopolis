/* Corruptópolis · tu corpus de memes (nivel 7+)
 * Desde el nivel 7, cada victoria te deja subir un meme (12 como máximo). La aduana (IA de NaN,
 * en el servidor) decide si entra y qué carta es: familia, modo y cifras con una fórmula fija.
 * Tus memes viven en tu corpus: uno empieza en tu mazo en cada partida libre y aparecen como premio.
 * Cuantas más victorias logres jugándolos, más Resonancia ganan (+1 a las 3 y a las 8).
 * El reto del día, la formación y las partidas de agentes no los usan.
 * Usa del motor: UPOOL (corpus como filas de carta), y del juego: S, G, LIN, MODO_ES, memeSVG, esc.
 */
(function () {
  'use strict';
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
    if (!tok) return { error: 'cuenta', mensaje: 'Entra con tu cuenta para usar tus memes.' };
    const desde = encodeURIComponent((GAME.getS().lv7) || 0);
    const r = await fetch(`/api/memes?accion=${accion}&desde=${desde}`, Object.assign({ headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' } }, opts || {}));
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
    const line = document.createElement('div'); line.className = 'netline memeline';
    if (!net()) return;
    if (!NET.real()) {
      line.innerHTML = '<span class="c-sod">🎴 Nivel 7: cada victoria te deja subir un meme a tu corpus.</span><button class="btn" data-acct data-auth="register">Crea tu cuenta para subirlo ▸</button>';
      box.prepend(line); return;
    }
    const n = C.memes.length;
    if (n >= MAX) { line.innerHTML = `<span class="hint">Tu corpus está completo (${MAX}/${MAX}).</span><button class="btn" data-memever>Ver tu corpus</button>`; box.prepend(line); return; }
    G.memeVictoria = true;
    line.innerHTML = `<span class="c-sod">🎴 Victoria en nivel ${dispLv(gLevel())}: puedes subir un meme a tu corpus (${n}/${MAX}).</span><button class="btn primary" data-memeup>Subir un meme ▸</button>`;
    box.prepend(line);
  }

  /* ---------- ventana de subida ---------- */
  let imgData = '';
  function cartaHTML(m) {
    const f = m.ficha, c = { id: 'u:' + m.id, name: m.titulo, lin: f.familia, modo: f.modo };
    return `<div class="mu-card" style="--lc:${LC[f.familia]}"><div class="mu-art">${memeSVG(c)}</div><div class="mu-body"><div class="eyebrow" style="color:${LC[f.familia]}">${esc(LIN[f.familia])} · ${esc(MODO_ES[f.modo])}</div><b>${esc(m.titulo)}</b><div class="hint">${esc(f.frase || '')}</div>
      <div class="mu-stats"><span title="Resonancia: cuánto habla genera">R ${f.R}${f.bonus ? `<em>+${f.bonus}</em>` : ''}</span><span title="Duración: meses que la ciudad lo recuerda">N ${f.N}</span><span title="Quemadura: odio que genera">Q ${f.Q}</span></div>
      ${f.ancestro ? `<div class="hint mono" style="font-size:11px">${f.variante ? 'Variante de' : 'Pariente de'} «${esc(f.ancestro.nombre)}» · novedad ${Math.round((f.novedad || 0) * 100)} %</div>` : ''}
      ${m.jugadas ? `<div class="hint mono" style="font-size:11px">Jugado ${m.jugadas} ${m.jugadas === 1 ? 'vez' : 'veces'} · ${m.victorias} en victorias</div>` : ''}</div></div>`;
  }
  function corpusHTML() {
    if (!C.memes.length) return '<div class="hint">Todavía no has subido ningún meme.</div>';
    return `<div class="mu-grid">${C.memes.map(cartaHTML).join('')}</div>`;
  }
  function abrir(modo) {
    const ov = $('#memeup'); if (!ov) return;
    imgData = '';
    const subir = modo === 'subir' && G && G.memeVictoria && !G.memeHecho;
    $('#mu-title').textContent = subir ? 'Sube un meme a tu corpus' : 'Tu corpus';
    $('#mu-count').textContent = `${C.memes.length}/${MAX}`;
    $('#mu-form').hidden = !subir;
    $('#mu-res').innerHTML = '';
    $('#mu-prev').innerHTML = '<span class="hint">Elige una imagen (JPG, PNG o WebP)</span>';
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
      if (!file || !/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return rej(new Error('Formato no válido: usa JPG, PNG o WebP.'));
      if (file.size > 12 * 1024 * 1024) return rej(new Error('La imagen es demasiado grande (máximo 12 MB).'));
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
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen.')); };
      im.src = url;
    });
  }
  async function enviar() {
    const res = $('#mu-res'), btn = $('#mu-send');
    const titulo = $('#mu-titulo').value.trim(), texto = $('#mu-texto').value.trim();
    if (!imgData) { res.innerHTML = '<span class="c-odio">Falta la imagen.</span>'; return; }
    if (titulo.length < 2) { res.innerHTML = '<span class="c-odio">Ponle un título.</span>'; return; }
    if (!$('#mu-ok').checked) { res.innerHTML = '<span class="c-odio">Confirma que puedes usar la imagen y que no sale nadie real.</span>'; return; }
    btn.disabled = true; res.innerHTML = '<span class="hint">La aduana está mirando tu meme…</span>';
    try {
      if (G && G.netP) await Promise.race([G.netP, new Promise(r => setTimeout(r, 8000))]); // que la victoria ya esté guardada
      const j = await api('subir', { method: 'POST', body: JSON.stringify({ imagen: imgData, titulo, texto, desde: GAME.getS().lv7 || 0 }) });
      if (j.ok && j.meme) {
        G.memeHecho = true;
        C.memes.push(j.meme); C.cupo = j.cupo || C.cupo; filas();
        $('#mu-form').hidden = true;
        res.innerHTML = `<div class="c-ok" style="font-weight:600">Entra en tu corpus.</div>${cartaHTML(j.meme)}<div class="hint">Desde tu próxima partida libre puede salir en tu mazo y entre los premios.</div>`;
        $('#mu-list').innerHTML = corpusHTML(); $('#mu-count').textContent = `${C.memes.length}/${MAX}`;
        document.querySelectorAll('.memeline').forEach(l => { l.innerHTML = `<span class="c-ok">✓ «${esc(j.meme.titulo)}» entra en tu corpus (${C.memes.length}/${MAX}).</span><button class="btn" data-memever>Ver tu corpus</button>`; });
        if (window.MEDIR) MEDIR('meme_subido', { familia: j.meme.ficha.familia, modo: j.meme.ficha.modo, R: j.meme.ficha.R, novedad: j.meme.ficha.novedad || 0, variante: !!j.meme.ficha.variante });
      } else if (j.ok === false) {
        res.innerHTML = `<span class="c-odio">La aduana no lo deja pasar: ${esc(j.motivo || '')}</span><div class="hint">No cuenta: puedes probar con otro.</div>`;
        if (window.MEDIR) MEDIR('meme_rechazado', {});
      } else res.innerHTML = `<span class="c-odio">${esc(j.mensaje || 'No se pudo subir. Prueba otra vez.')}</span>`;
    } catch (e) { res.innerHTML = '<span class="c-odio">No se pudo subir. Revisa la conexión y prueba otra vez.</span>'; }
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
