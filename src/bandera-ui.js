/* Corruptópolis · bandera e idioma en la portada (versión internacional, fase I1)
 *
 * - Chip en la portada: «Juegas por 🇦🇷 Argentina · Cambiar».
 * - Primera visita: propone la bandera del país que detecta la conexión (/api/pais), sin abrir nada encima
 *   (la formación de los niveles 1–3 no se interrumpe).
 * - Selector con tres pestañas: País (los 250 de Unicode/CLDR, con buscador en el idioma del jugador),
 *   Diseñar (fundar una bandera propia = un grupo nuevo) e Idioma (el registro de 72 + variantes).
 * Todo su texto pasa por CORRUPTO_I18N; el resto del juego se traduce en la fase I2.
 */
(function () {
  'use strict'; // i18n: no
  const B = window.CORRUPTO_BANDERAS, I = window.CORRUPTO_I18N;
  const frame = document.getElementById('frame');
  const cabecera = document.querySelector('#s-casa .casa-menu > div');
  if (!B || !I || !frame || !cabecera) return;

  const t = (k, v) => I.t(k, v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ------------------------------------------------------------ estilos
  const css = document.createElement('style');
  css.textContent = `
@font-face{font-family:"Twemoji Country Flags";font-display:swap;
  unicode-range:U+1F1E6-1F1FF,U+1F3F4,U+E0062-E0063,U+E0065,U+E0067,U+E006C,U+E006E,U+E0073-E0074,U+E0077,U+E007F;
  src:url("/fuentes/TwemojiCountryFlags.woff2") format("woff2"),url("https://cdn.jsdelivr.net/npm/country-flag-emoji-polyfill@0.1/dist/TwemojiCountryFlags.woff2") format("woff2")}
.fl{font-family:"Twemoji Country Flags","Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;line-height:1;font-style:normal}
.flagchip{--cut:8px;display:inline-flex;align-items:center;gap:12px;align-self:flex-start;margin-top:16px;padding:8px 14px 8px 10px;cursor:pointer;
  background:var(--panel2);border:1px solid var(--line);color:var(--fg);font-family:var(--f-mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;
  clip-path:polygon(0 0,calc(100% - var(--cut)) 0,100% var(--cut),100% 100%,0 100%);transition:border-color .15s,background .15s;max-width:100%}
.flagchip:hover{border-color:var(--sodium);background:#222a44}
.flagchip .fl{font-size:28px}
.flagchip svg{width:39px;height:26px;display:block}
.flagchip .fc-k{color:var(--dim)} .flagchip b{font-weight:500;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px}
.flagchip .fc-go{color:var(--sodium)}
.flagchip.nuevo{animation:fcpulse 1.6s ease-in-out 3}
@keyframes fcpulse{50%{border-color:var(--sodium);box-shadow:0 0 0 4px rgba(255,181,71,.18)}}
.port .flagchip{margin-top:10px;font-size:11px;gap:9px}.port .flagchip .fl{font-size:22px}
#bandera .bd-modal{width:1120px;height:780px;max-width:100%;max-height:100%;min-height:0;gap:12px;overflow:hidden}
.port #bandera .bd-modal{width:100%;height:1040px}
.bd-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.bd-head h2{font-size:30px;margin-top:2px}.bd-head p{margin:6px 0 0;color:var(--dim);max-width:760px}
.bd-tabs{display:flex;gap:6px;border-bottom:1px solid var(--line)}
.bd-tab{background:none;border:0;border-bottom:2px solid transparent;padding:8px 16px;cursor:pointer;font-family:var(--f-mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim)}
.bd-tab[aria-selected="true"]{color:var(--fg);border-bottom-color:var(--sodium)}
.bd-pane{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px}
.bd-det{display:flex;align-items:center;gap:14px;padding:10px 14px;background:var(--panel2);border:1px solid var(--line)}
.bd-det .fl{font-size:40px}.bd-det .grow{flex:1;min-width:0}.bd-det b{font-family:var(--f-display);font-size:20px}
.bd-search{display:flex;gap:12px;align-items:center}
.bd-search input{flex:1;background:var(--ink);border:1px solid var(--line);color:var(--fg);padding:10px 12px;font:inherit}
.bd-search input:focus{border-color:var(--sodium);outline:none}
.bd-grid{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;align-content:start;padding-right:4px}
.port .bd-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.bd-pais{display:flex;align-items:center;gap:10px;padding:7px 10px;background:var(--panel2);border:1px solid transparent;cursor:pointer;text-align:start;min-width:0}
.bd-pais:hover{border-color:var(--line)} .bd-pais[aria-pressed="true"]{border-color:var(--sodium);background:#2a2a3a}
.bd-pais .fl{font-size:24px}.bd-pais span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-vacio{color:var(--dim);padding:20px 4px}
.bd-dis{display:grid;grid-template-columns:350px 1fr;gap:22px;flex:1;min-height:0}
/* En vertical: la bandera queda fija arriba mientras se eligen patrón y colores; nombre y lema van al final */
.port .bd-dis{display:flex;flex-direction:column;gap:10px;overflow:auto}
.port .bd-prev{display:contents}.port .bd-prev>*{order:3;flex-shrink:0}.port .bd-opts{flex-shrink:0;min-height:auto}
.port .bd-prev>.eyebrow{order:0}.port .bd-opts{order:2}
.port .bd-prev>.grande{order:1;position:sticky;top:0;z-index:2;background:var(--panel);padding:2px 0 8px}
.bd-prev{display:flex;flex-direction:column;gap:10px}
.bd-prev .grande svg{width:350px;height:233px;display:block;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.port .bd-prev .grande svg{width:240px;height:160px}
.bd-prev label{display:flex;flex-direction:column;gap:4px;font-family:var(--f-mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim)}
.bd-prev input{background:var(--ink);border:1px solid var(--line);color:var(--fg);padding:9px 10px;font:15px var(--f-body);text-transform:none;letter-spacing:0}
.bd-prev .acts{display:flex;gap:8px}.bd-msg{font-size:13px;min-height:2.6em}.bd-msg.err{color:var(--odio)}.bd-msg.ok{color:var(--ok)}
.bd-opts{display:flex;flex-direction:column;gap:9px;min-height:0}
.bd-opts h4{margin:0;font-family:var(--f-mono);font-weight:500;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim)}
.bd-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.bd-opt{padding:3px;background:var(--panel2);border:1px solid var(--line);cursor:pointer;line-height:0}
.bd-opt svg{width:72px;height:48px;display:block}.bd-opt.em svg{width:57px;height:38px}
.bd-opt[aria-pressed="true"]{border-color:var(--sodium);box-shadow:0 0 0 2px rgba(255,181,71,.35)}
.bd-sw{width:30px;height:30px;border:1px solid rgba(255,255,255,.18);cursor:pointer;padding:0}
.bd-sw[aria-pressed="true"]{outline:2px solid var(--sodium);outline-offset:2px}
.bd-slot{width:44px;height:30px;border:1px solid rgba(255,255,255,.25);cursor:pointer;padding:0;position:relative}
.bd-slot[aria-pressed="true"]{outline:2px solid var(--sodium);outline-offset:2px}
.bd-mini{font-family:var(--f-mono);font-size:12px;padding:5px 9px;background:var(--panel2);border:1px solid var(--line);cursor:pointer;color:var(--fg)}
.bd-mini[aria-pressed="true"]{border-color:var(--sodium);color:var(--sodium)}
.bd-mini:disabled{opacity:.35;cursor:default}
.bd-langs{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;align-content:start}
.port .bd-langs{grid-template-columns:repeat(2,minmax(0,1fr))}
.bd-lang{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 10px;background:var(--panel2);border:1px solid transparent;cursor:pointer;text-align:start;min-width:0}
.bd-lang b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.bd-lang small{color:var(--dim);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.bd-lang i{font-style:normal;font-family:var(--f-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--ok)}
.bd-lang:disabled{cursor:default;opacity:.5}.bd-lang:disabled i{color:var(--dim)}
.bd-lang[aria-pressed="true"]{border-color:var(--sodium)}
.bd-nota{font-size:13px;color:var(--warn)}
.bd-grid6{display:grid;grid-template-columns:repeat(6,max-content);gap:6px}
/* Escrituras cursivas o sin mayúsculas: sin espaciado entre letras, versalitas ni la mono (sin glifos árabes: las letras salen sueltas) */
#bandera:is(:lang(ar),:lang(fa),:lang(ur),:lang(he),:lang(ps),:lang(ja),:lang(zh),:lang(ko),:lang(th),:lang(hi),:lang(bn)) *,
.flagchip:is(:lang(ar),:lang(fa),:lang(ur),:lang(he),:lang(ps),:lang(ja),:lang(zh),:lang(ko),:lang(th),:lang(hi),:lang(bn)) *{letter-spacing:0!important;text-transform:none!important;font-family:var(--f-body)!important}
`;
  document.head.appendChild(css);

  // ------------------------------------------------------------ estado
  let det = { pais: '', fuente: 'ninguna' };
  let bandera = B.leer();
  let pestana = 'pais', busqueda = '';
  let diseno = null, slot = 0;

  const PAD = ['blanco', 'rojo', 'azul', 'amarillo', 'verde', 'negro'];
  function ajustarColores(colores, patron) {
    const [mn, mx] = B.PATRONES[patron];
    const c = colores.slice(0, mx);
    let i = 0;
    while (c.length < mn) { const k = PAD[i++ % PAD.length]; if (c[c.length - 1] !== k) c.push(k); }
    return c;
  }

  // ------------------------------------------------------------ chip
  const chip = document.createElement('button');
  chip.type = 'button'; chip.className = 'flagchip'; chip.id = 'b-bandera';
  const sub = cabecera.querySelector('.subt');
  (sub && sub.nextSibling) ? cabecera.insertBefore(chip, sub.nextSibling) : cabecera.appendChild(chip);

  function nombreBandera(b) { return !b ? '' : b.tipo === 'pais' ? B.nombre(b.codigo, I.actual) : b.diseno.nombre; }
  function iconoBandera(b, grande) {
    if (!b) return '<span class="fl">🏳</span>';
    if (b.tipo === 'pais') return `<span class="fl"${grande ? ' style="font-size:40px"' : ''}>${B.emoji(b.codigo)}</span>`;
    return B.svgDiseno(b.diseno, { ancho: grande ? 60 : 39, titulo: b.diseno.nombre });
  }
  function pintarChip() {
    chip.lang = I.actual; chip.dir = I.direccion(I.actual);
    chip.innerHTML = bandera
      ? `${iconoBandera(bandera)}<span class="fc-k">${esc(t('bandera.chip.juegas_por'))}</span><b>${esc(nombreBandera(bandera))}</b><span class="fc-go">${esc(t('bandera.chip.cambiar'))} ▸</span>`
      : `<span class="fl">🏳</span><b>${esc(t('bandera.chip.sin'))}</b><span class="fc-go">▸</span>`;
    chip.setAttribute('aria-label', bandera ? `${t('bandera.chip.juegas_por')} ${nombreBandera(bandera)}. ${t('bandera.chip.cambiar')}` : t('bandera.chip.sin'));
  }

  // ------------------------------------------------------------ selector
  const ov = document.createElement('div');
  ov.className = 'overlay'; ov.id = 'bandera'; ov.hidden = true;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'bd-title');
  ov.innerHTML = `<div class="modal bd-modal">
  <div class="bd-head"><div><div class="eyebrow" data-i18n="bandera.eyebrow"></div><h2 id="bd-title" data-i18n="bandera.titulo"></h2><p data-i18n="bandera.explica"></p></div>
    <button class="btn" type="button" data-bd-cerrar data-i18n="bandera.cerrar"></button></div>
  <div class="bd-tabs" role="tablist">
    <button class="bd-tab" role="tab" type="button" data-tab="pais" data-i18n="bandera.tab.pais"></button>
    <button class="bd-tab" role="tab" type="button" data-tab="disenar" data-i18n="bandera.tab.disenar"></button>
    <button class="bd-tab" role="tab" type="button" data-tab="idioma" data-i18n="bandera.tab.idioma"></button>
  </div>
  <div class="bd-pane" id="bd-pane"></div>
</div>`;
  frame.appendChild(ov);
  const pane = ov.querySelector('#bd-pane');

  function abrir(tab) {
    if (tab) pestana = tab;
    ov.hidden = false;
    pintar();
    const f = ov.querySelector('.bd-search input, .bd-prev input, .bd-lang:not(:disabled)');
    if (f) setTimeout(() => f.focus(), 30);
  }
  function cerrar() { ov.hidden = true; chip.focus(); }

  function pintar() {
    ov.lang = I.actual; ov.dir = I.direccion(I.actual);
    I.aplicar(ov);
    ov.querySelectorAll('.bd-tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === pestana)));
    if (pestana === 'pais') pintarPais();
    else if (pestana === 'disenar') pintarDisenar();
    else pintarIdioma();
  }

  // --- País
  function pintarPais() {
    const lang = I.actual;
    const detTxt = det.pais
      ? `<span class="fl">${B.emoji(det.pais)}</span><div class="grow"><div class="eyebrow">${esc(t('bandera.detectada'))}</div><b>${esc(B.nombre(det.pais, lang))}</b></div>
         ${bandera && bandera.tipo === 'pais' && bandera.codigo === det.pais ? `<span class="eyebrow" style="color:var(--sodium)">${esc(t('bandera.elegida'))} ✓</span>` : `<button class="btn primary" type="button" data-pais="${det.pais}">${esc(t('bandera.jugar_por', { pais: B.nombre(det.pais, lang) }))}</button>`}`
      : `<span class="fl">🏳</span><div class="grow">${esc(t('bandera.detectada.nada'))}</div>`;
    pane.innerHTML = `<div class="bd-det">${detTxt}</div>
      <div class="bd-search"><input type="search" id="bd-q" autocomplete="off" spellcheck="false" value="${esc(busqueda)}" placeholder="${esc(t('bandera.buscar'))}" aria-label="${esc(t('bandera.buscar'))}"><span class="eyebrow" id="bd-n"></span></div>
      <div class="bd-grid" id="bd-grid" role="list"></div>`;
    pintarLista();
    pane.querySelector('#bd-q').addEventListener('input', e => { busqueda = e.target.value; pintarLista(); });
  }
  function pintarLista() {
    const grid = pane.querySelector('#bd-grid'); if (!grid) return;
    const res = B.buscar(busqueda, I.actual);
    pane.querySelector('#bd-n').textContent = t('bandera.paises_total', { n: res.length });
    const sel = bandera && bandera.tipo === 'pais' ? bandera.codigo : '';
    grid.innerHTML = res.length
      ? res.map(p => `<button type="button" role="listitem" class="bd-pais" data-pais="${p.codigo}" aria-pressed="${p.codigo === sel}" title="${p.codigo}"><span class="fl">${p.emoji}</span><span>${esc(p.nombre)}</span></button>`).join('')
      : `<div class="bd-vacio">${esc(t('bandera.sin_resultados'))}</div>`;
  }

  // --- Diseñar
  function pintarDisenar() {
    if (!diseno) diseno = bandera && bandera.tipo === 'propia' ? JSON.parse(JSON.stringify(bandera.diseno)) : B.disenoAzar();
    diseno.colores = ajustarColores(diseno.colores, diseno.patron);
    if (slot >= diseno.colores.length) slot = 0;
    const [mn, mx] = B.PATRONES[diseno.patron];
    const muestra = (cambios, ancho) => B.svgDiseno(Object.assign({}, diseno, { nombre: 'x' }, cambios), { ancho });
    const sw = (sel, attr) => B.PALETA.map(p => `<button type="button" class="bd-sw" style="background:${p.hex}" ${attr}="${p.id}" aria-pressed="${p.id === sel}" title="${esc(t('bandera.color.' + p.id))}" aria-label="${esc(t('bandera.color.' + p.id))}"></button>`).join('');
    pane.innerHTML = `<div class="bd-dis">
      <div class="bd-prev">
        <div class="eyebrow" style="color:var(--sodium)">${esc(t('bandera.disenar.titulo'))}</div>
        <div class="grande" id="bd-grande">${B.svgDiseno(diseno, { ancho: 350, titulo: diseno.nombre })}</div>
        <div class="hint" style="font-size:13px;color:var(--dim)">${esc(t('bandera.disenar.explica'))}</div>
        <label>${esc(t('bandera.disenar.nombre'))}<input id="bd-nom" maxlength="32" value="${esc(diseno.nombre)}" placeholder="${esc(t('bandera.disenar.nombre_ph'))}"></label>
        <label>${esc(t('bandera.disenar.lema'))}<input id="bd-lema" maxlength="48" value="${esc(diseno.lema)}" placeholder="${esc(t('bandera.disenar.lema_ph'))}"></label>
        <div class="acts"><button class="btn" type="button" data-bd-azar>⚄ ${esc(t('bandera.disenar.azar'))}</button><button class="btn primary" type="button" data-bd-fundar>${esc(t('bandera.disenar.fundar'))}</button></div>
        <div class="bd-msg" id="bd-msg" role="status"></div>
      </div>
      <div class="bd-opts">
        <h4>${esc(t('bandera.disenar.patron'))}</h4>
        <div class="bd-grid6">${Object.keys(B.PATRONES).map(p => `<button type="button" class="bd-opt" data-patron="${p}" aria-pressed="${p === diseno.patron}" title="${esc(t('bandera.patron.' + p))}" aria-label="${esc(t('bandera.patron.' + p))}">${muestra({ patron: p, colores: ajustarColores(diseno.colores, p), emblema: 'ninguno' }, 66)}</button>`).join('')}</div>
        <h4>${esc(t('bandera.disenar.colores'))}</h4>
        <div class="bd-row">${diseno.colores.map((c, i) => `<button type="button" class="bd-slot" data-slot="${i}" style="background:${B.HEX[c]}" aria-pressed="${i === slot}" aria-label="${esc(t('bandera.disenar.colores'))} ${i + 1}: ${esc(t('bandera.color.' + c))}"></button>`).join('')}
          <button type="button" class="bd-mini" data-bd-menos ${diseno.colores.length <= mn ? 'disabled' : ''}>−</button><button type="button" class="bd-mini" data-bd-mas ${diseno.colores.length >= mx ? 'disabled' : ''}>+</button></div>
        <div class="bd-row">${sw(diseno.colores[slot], 'data-color')}</div>
        <h4>${esc(t('bandera.disenar.emblema'))}</h4>
        <div class="bd-grid6">${B.EMBLEMAS.map(e => `<button type="button" class="bd-opt em" data-emblema="${e}" aria-pressed="${e === diseno.emblema}" title="${esc(t('bandera.emblema.' + e))}" aria-label="${esc(t('bandera.emblema.' + e))}">${B.svgDiseno({ patron: 'liso', colores: ['marino'], emblema: e, posEmblema: 'centro', colorEmblema: 'sodio', nombre: 'x' }, { ancho: 48 })}</button>`).join('')}</div>
        <h4>${esc(t('bandera.disenar.posicion'))}</h4>
        <div class="bd-row">${B.POSICIONES.map(p => `<button type="button" class="bd-mini" data-pos="${p}" aria-pressed="${p === diseno.posEmblema}" ${diseno.emblema === 'ninguno' ? 'disabled' : ''}>${esc(t('bandera.pos.' + p))}</button>`).join('')}</div>
        <h4>${esc(t('bandera.disenar.color_emblema'))}</h4>
        <div class="bd-row">${sw(diseno.colorEmblema, 'data-color-emblema')}</div>
      </div></div>`;
    const nom = pane.querySelector('#bd-nom'), lema = pane.querySelector('#bd-lema');
    nom.addEventListener('input', () => { diseno.nombre = nom.value; });
    lema.addEventListener('input', () => { diseno.lema = lema.value; });
  }
  function refrescarDisenar(foco) {
    const sel = foco && pane.querySelector(foco);
    pintarDisenar();
    const again = foco && pane.querySelector(foco);
    if (sel && again) again.focus();
  }

  // --- Idioma
  function pintarIdioma() {
    const todos = I.idiomas();
    const listos = todos.filter(x => x.estado === 'listo').length;
    pane.innerHTML = `<div><div class="eyebrow">${esc(t('idioma.titulo'))} · ${esc(t('idioma.total', { n: todos.length }))}</div>
      <p style="margin:6px 0 0;color:var(--dim)">${esc(t('idioma.explica'))}</p>
      <p class="bd-nota" style="margin:6px 0 0">${esc(t('idioma.parcial'))} (${listos}/${todos.length})</p></div>
      <div class="bd-langs">${todos.map(x => {
        const ok = x.estado === 'listo', act = x.codigo === I.actual || (I.actual.split('-')[0] === x.codigo && !todos.some(y => y.codigo === I.actual));
        return `<button type="button" class="bd-lang" data-idioma="${x.codigo}" lang="${x.codigo}" dir="${I.direccion(x.codigo)}" aria-pressed="${act}" ${ok ? '' : 'disabled'}>
          <b>${esc(I.nombreIdioma(x.codigo))}</b><small lang="${I.actual}">${esc(I.nombreIdioma(x.codigo, I.actual))}</small>
          <i lang="${I.actual}">${esc(act ? t('idioma.actual') : !ok ? t('idioma.pendiente') : t('idioma.nivel.' + (x.nivel === 0 ? 0 : x.revisado ? 1 : 2)))}</i></button>`;
      }).join('')}</div>`;
  }

  // ------------------------------------------------------------ acciones
  function elegirPais(cc) {
    const r = B.guardar({ tipo: 'pais', codigo: cc, fuente: cc === det.pais ? 'red' : 'elegida' });
    if (r.ok) { bandera = B.leer(); pintarChip(); pintar(); }
  }

  ov.addEventListener('click', async e => {
    const el = e.target.closest('button'); if (!el || !ov.contains(el)) { if (e.target === ov) cerrar(); return; }
    if (el.hasAttribute('data-bd-cerrar')) return cerrar();
    if (el.dataset.tab) { pestana = el.dataset.tab; return pintar(); }
    if (el.dataset.pais) return elegirPais(el.dataset.pais);
    if (el.dataset.idioma) { await I.fijar(el.dataset.idioma, { guardar: true }); pintarChip(); pintar(); return; }
    if (!diseno) return;
    if (el.dataset.patron) { diseno.patron = el.dataset.patron; diseno.colores = ajustarColores(diseno.colores, diseno.patron); return refrescarDisenar(`[data-patron="${diseno.patron}"]`); }
    if (el.dataset.slot != null) { slot = +el.dataset.slot; return refrescarDisenar(`[data-slot="${slot}"]`); }
    if (el.dataset.color) { diseno.colores[slot] = el.dataset.color; return refrescarDisenar(`[data-color="${el.dataset.color}"]`); }
    if (el.dataset.colorEmblema) { diseno.colorEmblema = el.dataset.colorEmblema; return refrescarDisenar(`[data-color-emblema="${el.dataset.colorEmblema}"]`); }
    if (el.dataset.emblema) { diseno.emblema = el.dataset.emblema; return refrescarDisenar(`[data-emblema="${diseno.emblema}"]`); }
    if (el.dataset.pos) { diseno.posEmblema = el.dataset.pos; return refrescarDisenar(`[data-pos="${diseno.posEmblema}"]`); }
    if (el.hasAttribute('data-bd-mas')) { const [, mx] = B.PATRONES[diseno.patron]; if (diseno.colores.length < mx) { diseno.colores.push(diseno.colores[diseno.colores.length - 2] || 'blanco'); slot = diseno.colores.length - 1; } return refrescarDisenar('[data-bd-mas]'); }
    if (el.hasAttribute('data-bd-menos')) { const [mn] = B.PATRONES[diseno.patron]; if (diseno.colores.length > mn) { diseno.colores.pop(); slot = Math.min(slot, diseno.colores.length - 1); } return refrescarDisenar('[data-bd-menos]'); }
    if (el.hasAttribute('data-bd-azar')) { const keep = { nombre: diseno.nombre, lema: diseno.lema }; diseno = Object.assign(B.disenoAzar(), keep); slot = 0; return refrescarDisenar('[data-bd-azar]'); }
    if (el.hasAttribute('data-bd-fundar')) {
      const v = B.validarDiseno(diseno), msg = pane.querySelector('#bd-msg');
      if (!v.ok) { msg.className = 'bd-msg err'; msg.textContent = v.errores.map(k => t(k)).join(' '); return; } // i18n: no
      const r = B.guardar({ tipo: 'propia', diseno: v.diseno });
      if (!r.ok) { msg.className = 'bd-msg err'; msg.textContent = t('bandera.error.tipo'); return; } // i18n: no
      bandera = B.leer(); pintarChip();
      msg.className = 'bd-msg ok'; msg.textContent = t('bandera.disenar.fundada');
    }
  });
  // Las teclas del juego (Enter = jugar, 1–7, Q W E A S D…) no deben dispararse con el selector abierto
  document.addEventListener('keydown', e => {
    if (ov.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
    e.stopImmediatePropagation();
  }, true);
  chip.addEventListener('click', () => abrir());

  // ------------------------------------------------------------ arranque
  pintarChip();
  (async () => {
    det = await B.detectar();
    if (!bandera && det.pais) {
      const r = B.guardar({ tipo: 'pais', codigo: det.pais, fuente: 'red' });
      if (r.ok) { bandera = B.leer(); chip.classList.add('nuevo'); }
    }
    const paisIdioma = bandera && bandera.tipo === 'pais' ? bandera.codigo : det.pais;
    // El juego ya arrancó los idiomas antes de dibujar; si no (otra página), los arranca el selector
    await (window.CORRUPTO_I18N_LISTO || I.iniciar({ pais: paisIdioma }));
    pintarChip();
    if (!ov.hidden) pintar();
  })();

  window.addEventListener('corrupto:idioma', () => { pintarChip(); });
  window.CORRUPTO_BANDERA_UI = { abrir, cerrar, get bandera() { return bandera; }, get deteccion() { return det; } };
})();
