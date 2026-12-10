/* Corruptópolis · el foro dentro del juego: una sala para todo el mundo y otra por bandera.
 *
 * - Leer: cualquiera, sin cuenta. Escribir: una cuenta del juego con alias (las anónimas no escriben).
 * - La sala de tu bandera es la de la bandera con la que juegas (el chip de la portada). Al escribir,
 *   la cuenta se une a esa bandera en la base (sql/008); se puede cambiar una vez cada 7 días.
 * - Las reglas (largo, enlaces, ritmo, denuncias, silencios) viven en la base: sql/009_foro.sql.
 *   Aquí solo se traducen sus códigos de error (claves foro.error.*).
 * - Mensajes nuevos en tiempo real (Supabase Realtime) y, por si acaso, se repasa la sala cada 45 s.
 */
(function () {
  'use strict'; // i18n: no
  const I = window.CORRUPTO_I18N, B = window.CORRUPTO_BANDERAS;
  const frame = document.getElementById('frame');
  const dash = document.querySelector('#s-casa .casa-dash');
  if (!I || !frame || !dash) return;
  const t = (k, v) => I.t(k, v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NET = () => window.NET || null;
  const red = () => !!(NET() && NET().configured && NET().foro);

  // ------------------------------------------------------------ estilos
  const css = document.createElement('style');
  css.textContent = `
.forobar{display:flex;align-items:center;gap:14px;width:100%;margin-top:10px;padding:12px 14px;background:var(--panel2);border:1px solid var(--line);color:var(--fg);cursor:pointer;text-align:start;transition:border-color .12s}
.forobar:hover{border-color:var(--sodium)}
.forobar svg{width:40px;height:40px;flex-shrink:0}
.forobar .tt{font-family:var(--f-display);font-size:20px;display:block}
.forobar .ts{font-size:12px;color:var(--dim);display:block}
.forobar .k{margin-inline-start:auto;font-family:var(--f-mono);font-size:12px;letter-spacing:.12em;color:var(--sodium);white-space:nowrap}
.port .forobar{padding:8px 10px;gap:10px}.port .forobar svg{width:30px;height:30px}.port .forobar .tt{font-size:16px}
#foro .fo-modal{width:900px;height:760px;max-width:100%;max-height:100%;min-height:0;gap:10px;overflow:hidden}
.port #foro .fo-modal{width:100%;height:1060px}
.fo-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.fo-head h2{font-size:30px;margin-top:2px}.fo-head p{margin:6px 0 0;color:var(--dim)}
.fo-tabs{display:flex;gap:6px;border-bottom:1px solid var(--line);align-items:flex-end}
.fo-tab{background:none;border:0;border-bottom:2px solid transparent;padding:8px 14px;cursor:pointer;font-family:var(--f-mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);display:flex;align-items:center;gap:8px;max-width:50%}
.fo-tab span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fo-tab[aria-selected="true"]{color:var(--fg);border-bottom-color:var(--sodium)}
.fo-tab .fl{font-size:20px;letter-spacing:0}
.fo-vivo{margin-inline-start:auto;font-family:var(--f-mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--ok);padding-bottom:10px}
.fo-vivo::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--ok);margin-inline-end:6px;vertical-align:1px}
.fo-lista{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:8px;padding-inline-end:4px}
.fo-msg{background:var(--panel2);border:1px solid var(--line);padding:9px 12px}
.fo-msg.mio{border-color:rgba(255,181,71,.45)}
.fo-msg header{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--dim)}
.fo-msg header b{color:var(--fg);font-weight:600}
.fo-msg header .fl{font-size:18px}
.fo-msg header .acc{margin-inline-start:auto;display:flex;gap:6px}
.fo-msg p{margin:4px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;line-height:1.45}
.fo-mini{background:none;border:1px solid transparent;color:var(--dim);font-family:var(--f-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;padding:2px 6px;cursor:pointer}
.fo-mini:hover{border-color:var(--line);color:var(--fg)}.fo-mini.ojo{color:var(--odio);border-color:var(--odio)}
.fo-nota{color:var(--dim);padding:18px 4px;text-align:center}
.fo-mas{align-self:center}
.fo-escribir{display:flex;flex-direction:column;gap:6px}
.fo-escribir textarea{width:100%;min-height:64px;max-height:160px;resize:vertical;background:var(--ink);border:1px solid var(--line);color:var(--fg);padding:9px 10px;font:15px/1.4 var(--f-body);box-sizing:border-box}
.fo-escribir textarea:focus{border-color:var(--sodium);outline:none}
.fo-fila{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.fo-fila .grow{flex:1;min-width:0}
.fo-cuenta{font-family:var(--f-mono);font-size:11px;color:var(--dim)}
.fo-msgbox{font-size:13px;min-height:1.4em}.fo-msgbox.err{color:var(--odio)}.fo-msgbox.ok{color:var(--ok)}
.fo-reglas{font-size:12px;color:var(--dim);border-top:1px solid var(--line);padding-top:8px}
.fo-aviso{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 12px;background:var(--panel2);border:1px solid var(--line)}
.fo-aviso span{flex:1;min-width:200px}
#foro:is(:lang(ar),:lang(fa),:lang(ur),:lang(he),:lang(ja),:lang(zh),:lang(ko),:lang(th),:lang(hi)) *{letter-spacing:0!important;text-transform:none!important}
`;
  document.head.appendChild(css);

  // ------------------------------------------------------------ la entrada en la portada
  const bar = document.createElement('button');
  bar.type = 'button'; bar.className = 'forobar'; bar.id = 'b-foro';
  const tiles = dash.querySelector('.tiles');
  tiles ? tiles.insertAdjacentElement('afterend', bar) : dash.appendChild(bar);
  const ICONO = '<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M6 10 H40 V32 H20 L10 40 V32 H6Z" fill="none" stroke="#ff6fb0" stroke-width="3" stroke-linejoin="round"/><path d="M44 18 H50 V40 H46 V47 L38 40 H24 V36" fill="none" stroke="#5fd4e0" stroke-width="3" stroke-linejoin="round"/><circle cx="16" cy="21" r="2.4" fill="#ff6fb0"/><circle cx="23" cy="21" r="2.4" fill="#ff6fb0"/><circle cx="30" cy="21" r="2.4" fill="#ff6fb0"/></svg>';

  // ------------------------------------------------------------ banderas
  const miBanderaJuego = () => (B && B.leer && B.leer()) || null;
  // La sala de la bandera con la que juegas: el id del grupo, o '' (sin bandera, o diseñada sin publicar)
  function salaBandera() {
    const b = miBanderaJuego(); if (!b) return '';
    if (b.tipo === 'pais') return b.codigo;
    return /^b_[a-z0-9]{8,24}$/.test(b.id || '') && !/^b_local_/.test(b.id) && !b.pendiente ? b.id : '';
  }
  const nombreDe = g => !g ? '' : /^[A-Z]{2}$/.test(g) ? (B ? B.nombre(g, I.actual) : g) : (salaBandera() === g && miBanderaJuego() ? miBanderaJuego().diseno.nombre : t('foro.bandera_propia'));
  function icono(g) {
    if (!g) return '<span class="fl">🌍</span>';
    if (/^[A-Z]{2}$/.test(g) && B) return `<span class="fl" title="${esc(nombreDe(g))}">${B.emoji(g)}</span>`;
    const b = miBanderaJuego();
    if (b && b.tipo === 'propia' && b.id === g && B) return B.svgDiseno(b.diseno, { ancho: 27, titulo: b.diseno.nombre });
    return '<span class="fl">🏳</span>';
  }

  // ------------------------------------------------------------ la ventana
  const ov = document.createElement('div');
  ov.className = 'overlay'; ov.id = 'foro'; ov.hidden = true;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'fo-title');
  ov.innerHTML = `<div class="modal fo-modal">
  <div class="fo-head"><div><div class="eyebrow" data-i18n="foro.eyebrow"></div><h2 id="fo-title" data-i18n="foro.titulo"></h2><p data-i18n="foro.explica"></p></div>
    <button class="btn" type="button" data-fo="cerrar" data-i18n="foro.cerrar"></button></div>
  <div class="fo-tabs" role="tablist"></div>
  <div class="fo-lista" id="fo-lista" aria-live="polite"></div>
  <div class="fo-escribir" id="fo-escribir"></div>
  <div class="fo-reglas" data-i18n="foro.reglas"></div>
</div>`;
  frame.appendChild(ov);
  const $ = s => ov.querySelector(s);

  let sala = 'mundo', mensajes = [], hayMas = false, conAnteriores = false, dejar = () => {}, repaso = null, ultimoError = '', aviso = { txt: '', tipo: '' };
  let borrador = '', confirmar = null, denunciados = new Set();

  function abrir(s) {
    sala = s || sala; if (sala !== 'mundo' && sala !== salaBandera()) sala = 'mundo';
    ov.hidden = false; aviso = { txt: '', tipo: '' };
    if (window.MEDIR) MEDIR('pantalla', { p: 'foro' });
    pintar(); cargar();
    clearInterval(repaso); repaso = setInterval(() => { if (!ov.hidden && !document.hidden) cargar(true); }, 45000);
  }
  function cerrar() { ov.hidden = true; dejar(); dejar = () => {}; clearInterval(repaso); bar.focus(); }

  // ------------------------------------------------------------ datos
  async function cargar(repasar) {
    const s = sala;
    if (!red()) { mensajes = []; ultimoError = 'foro_sin_red'; pintarLista(); return; }
    if (!repasar) { mensajes = []; conAnteriores = false; ultimoError = ''; pintarLista(true); }
    try {
      const filas = await NET().foro.leer(s);
      if (s !== sala) return;
      ultimoError = '';
      if (repasar && conAnteriores) { const max = mensajes.length ? mensajes[mensajes.length - 1].id : 0; mensajes = mensajes.concat(filas.filter(m => m.id > max).reverse()); }
      else { mensajes = filas.slice().reverse(); hayMas = filas.length >= 40; }
      pintarLista();
      if (!repasar) escuchar(s);
    } catch (e) { if (s !== sala) return; ultimoError = (e && e.message) || 'foro_error'; pintarLista(); }
  }
  async function anteriores() {
    if (!mensajes.length) return;
    const s = sala, lista = $('#fo-lista'), alto = lista.scrollHeight;
    try {
      const filas = await NET().foro.leer(s, mensajes[0].id);
      if (s !== sala) return;
      mensajes = filas.slice().reverse().concat(mensajes); hayMas = filas.length >= 40; conAnteriores = true;
      pintarLista(false, true); lista.scrollTop = lista.scrollHeight - alto;
    } catch (e) { avisar('error', e); }
  }
  function escuchar(s) {
    dejar();
    dejar = NET().foro.escuchar(s, m => { if (m.sala === sala && !mensajes.some(x => x.id === m.id)) { mensajes.push(m); pintarLista(); } });
  }
  function avisar(tipo, e) { aviso = { tipo: tipo === 'ok' ? 'ok' : 'err', txt: tipo === 'ok' ? e : texto(e && e.message) }; pintarAviso(); }
  const texto = cod => { const c = /^foro_[a-z_]+$/.test(cod || '') ? cod : 'foro_error'; const k = 'foro.error.' + c; const r = t(k); return r === k ? t('foro.error.foro_error') : r; };

  // ------------------------------------------------------------ pintar
  function pintar() {
    ov.lang = I.actual; ov.dir = I.direccion ? I.direccion(I.actual) : 'ltr';
    I.aplicar && I.aplicar(ov);
    const sb = salaBandera(), jb = miBanderaJuego();
    $('.fo-tabs').innerHTML =
      `<button class="fo-tab" role="tab" type="button" data-sala="mundo" aria-selected="${sala === 'mundo'}">${icono('')}<span>${esc(t('foro.sala.mundo'))}</span></button>` +
      (sb ? `<button class="fo-tab" role="tab" type="button" data-sala="${esc(sb)}" aria-selected="${sala === sb}">${icono(sb)}<span>${esc(nombreDe(sb))}</span></button>`
          : `<button class="fo-tab" type="button" data-fo="bandera">${icono(jb && jb.tipo === 'propia' ? 'b_?' : '')}<span>${esc(t(jb ? 'foro.sala.pendiente' : 'foro.sala.elige'))}</span></button>`) +
      (red() ? `<span class="fo-vivo">${esc(t('foro.en_vivo'))}</span>` : '');
    pintarEscribir(); pintarLista();
  }
  const relativo = (() => {
    let rtf = null;
    return iso => {
      const s = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
      try { rtf = rtf && rtf.l === I.actual ? rtf : Object.assign(new Intl.RelativeTimeFormat(I.actual, { numeric: 'auto', style: 'short' }), { l: I.actual }); } catch (e) { return ''; }
      const a = Math.abs(s);
      if (a < 45) return rtf.format(0, 'second');
      if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
      if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
      if (a < 86400 * 30) return rtf.format(Math.round(s / 86400), 'day');
      try { return new Date(iso).toLocaleDateString(I.actual, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
    };
  })();
  function pintarLista(cargando, quieta) {
    const lista = $('#fo-lista'); if (!lista) return;
    const abajo = lista.scrollTop + lista.clientHeight >= lista.scrollHeight - 40;
    const yo = NET() && NET().userId ? NET().userId() : null;
    if (cargando) { lista.innerHTML = `<div class="fo-nota">${esc(t('foro.cargando'))}</div>`; return; }
    if (ultimoError && !mensajes.length) { lista.innerHTML = `<div class="fo-nota">${esc(texto(ultimoError))}</div>`; return; }
    if (!mensajes.length) { lista.innerHTML = `<div class="fo-nota">${esc(t('foro.vacio'))}</div>`; return; }
    lista.innerHTML = (hayMas ? `<button class="btn fo-mas" type="button" data-fo="anteriores">${esc(t('foro.anteriores'))}</button>` : '') + mensajes.map(m => {
      const mio = yo && m.user_id === yo;
      const acc = mio ? `<button class="fo-mini${confirmar === 'b' + m.id ? ' ojo' : ''}" type="button" data-fo="borrar" data-id="${m.id}">${esc(t(confirmar === 'b' + m.id ? 'foro.seguro' : 'foro.borrar'))}</button>`
        : denunciados.has(m.id) ? `<span class="fo-mini">${esc(t('foro.denunciado'))}</span>`
        : `<button class="fo-mini${confirmar === 'd' + m.id ? ' ojo' : ''}" type="button" data-fo="denunciar" data-id="${m.id}">${esc(t(confirmar === 'd' + m.id ? 'foro.seguro' : 'foro.denunciar'))}</button>`;
      return `<article class="fo-msg${mio ? ' mio' : ''}" data-id="${m.id}"><header>${sala === 'mundo' && m.bandera ? icono(m.bandera) : ''}<b>${esc(m.alias)}</b><time datetime="${esc(m.creado)}">${esc(relativo(m.creado))}</time><span class="acc">${acc}</span></header><p>${esc(m.texto)}</p></article>`;
    }).join('');
    if (!quieta && (abajo || cargando === false || mensajes.length <= 40)) lista.scrollTop = lista.scrollHeight;
  }
  function pintarEscribir() {
    const box = $('#fo-escribir'); if (!box) return;
    const n = NET();
    if (!red()) { box.innerHTML = ''; return; }
    if (!(n.real && n.real())) {
      box.innerHTML = `<div class="fo-aviso"><span>${esc(t('foro.necesitas_cuenta'))}</span><button class="btn primary" type="button" data-fo="entrar">${esc(t('foro.entrar'))}</button><button class="btn" type="button" data-fo="registro">${esc(t('foro.registrarse'))}</button></div>`;
      return;
    }
    if (sala !== 'mundo' && !salaBandera()) { box.innerHTML = ''; return; }
    box.innerHTML = `<textarea id="fo-txt" maxlength="500" rows="2" aria-label="${esc(t('foro.placeholder'))}" placeholder="${esc(t('foro.placeholder'))}"></textarea>
      <div class="fo-fila"><span class="fo-msgbox grow" id="fo-aviso" role="status"></span><span class="fo-cuenta" id="fo-cuenta"></span><button class="btn primary" type="button" data-fo="publicar">${esc(t('foro.publicar'))}</button></div>`;
    const ta = $('#fo-txt'); ta.value = borrador; contar(); pintarAviso();
    ta.addEventListener('input', () => { borrador = ta.value; contar(); });
  }
  function contar() { const ta = $('#fo-txt'), c = $('#fo-cuenta'); if (ta && c) c.textContent = `${ta.value.length}/500`; }
  function pintarAviso() { const a = $('#fo-aviso'); if (a) { a.textContent = aviso.txt; a.className = 'fo-msgbox grow ' + (aviso.tipo || ''); } } // i18n: no

  // ------------------------------------------------------------ acciones
  let enviando = false;
  async function publicar() {
    const ta = $('#fo-txt'); if (!ta || enviando) return;
    const txt = ta.value.trim(); if (!txt) { avisar('err', { message: 'foro_vacio' }); return; }
    enviando = true; const s = sala;
    try {
      const r = await NET().foro.publicar(s, txt, salaBandera() || null);
      borrador = ''; ta.value = ''; contar(); aviso = { txt: '', tipo: '' }; pintarAviso();
      if (r && r.id && s === sala && !mensajes.some(x => x.id === r.id)) {
        mensajes.push({ id: r.id, sala: s, user_id: NET().userId(), alias: NET().alias(), bandera: r.bandera, texto: txt.replace(/\n{3,}/g, '\n\n'), creado: r.creado || new Date().toISOString() });
        pintarLista();
      }
      if (window.MEDIR) MEDIR('evento', { foro: s === 'mundo' ? 'mundo' : 'bandera' });
    } catch (e) {
      if (e && e.message === 'foro_otra_bandera') {
        const g = await NET().foro.miBandera();
        aviso = { tipo: 'err', txt: g && g !== s ? t('foro.cuenta_sigue', { bandera: nombreDe(g) }) : texto('foro_otra_bandera') }; pintarAviso();
      } else avisar('err', e);
    }
    enviando = false;
  }
  async function borrar(id) {
    if (confirmar !== 'b' + id) { confirmar = 'b' + id; pintarLista(false, true); return; }
    confirmar = null;
    try { await NET().foro.borrar(id); mensajes = mensajes.filter(m => m.id !== id); } catch (e) { avisar('err', e); }
    pintarLista(false, true);
  }
  async function denunciar(id) {
    if (confirmar !== 'd' + id) { confirmar = 'd' + id; pintarLista(false, true); return; }
    confirmar = null;
    try { const n = await NET().foro.denunciar(id); denunciados.add(id); if (n >= 3) mensajes = mensajes.filter(m => m.id !== id); } catch (e) { avisar('err', e); }
    pintarLista(false, true);
  }

  ov.addEventListener('click', e => {
    if (e.target === ov) return cerrar();
    const b = e.target.closest('[data-fo],[data-sala]'); if (!b) { if (confirmar) { confirmar = null; pintarLista(false, true); } return; }
    if (b.dataset.sala) { if (b.dataset.sala !== sala) { sala = b.dataset.sala; aviso = { txt: '', tipo: '' }; pintar(); cargar(); } return; }
    const a = b.dataset.fo, id = +b.dataset.id;
    if (a === 'cerrar') cerrar();
    else if (a === 'publicar') publicar();
    else if (a === 'anteriores') anteriores();
    else if (a === 'borrar') borrar(id);
    else if (a === 'denunciar') { if (!(NET().real && NET().real())) return avisar('err', { message: 'foro_solo_cuentas' }); denunciar(id); }
    else if (a === 'entrar' || a === 'registro') { if (NET().openAccount) NET().openAccount(a === 'registro' ? 'register' : 'login'); }
    else if (a === 'bandera') { if (window.CORRUPTO_BANDERA_UI) CORRUPTO_BANDERA_UI.abrir('pais'); }
  });
  // Con el foro abierto, las teclas no llegan al juego (Enter no empieza una partida mientras escribes)
  document.addEventListener('keydown', e => {
    if (ov.hidden) return;
    const cuenta = document.getElementById('acct'), bd = document.getElementById('bandera');
    if ((cuenta && !cuenta.hidden) || (bd && !bd.hidden)) return;   // encima del foro puede abrirse la cuenta o la bandera
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target && e.target.id === 'fo-txt') { e.preventDefault(); publicar(); }
  }, true);

  function pintarBarra() {
    const sb = salaBandera();
    bar.innerHTML = `${ICONO}<span><span class="tt">${esc(t('foro.tile'))}</span><span class="ts">${esc(sb ? t('foro.tile_sub', { bandera: nombreDe(sb) }) : t('foro.tile_sub_mundo'))}</span></span><span class="k">${esc(t('foro.entrar_k'))} ▸</span>`;
    bar.lang = I.actual;
  }
  bar.addEventListener('click', () => abrir());
  // Cambios de cuenta, de bandera o de idioma: se repinta lo que esté a la vista
  const repintar = () => { pintarBarra(); if (!ov.hidden) pintar(); };
  window.addEventListener('corrupto:cuenta', repintar);
  window.addEventListener('corrupto:bandera', () => { repintar(); if (!ov.hidden && sala !== 'mundo' && sala !== salaBandera()) { sala = 'mundo'; pintar(); cargar(); } });
  window.addEventListener('corrupto:idioma', repintar);
  (async () => { await (window.CORRUPTO_I18N_LISTO || Promise.resolve()); pintarBarra(); })();
  pintarBarra();

  window.CORRUPTO_FORO = { abrir, cerrar, get sala() { return sala; } };
})();
