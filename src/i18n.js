/* Corruptópolis · idiomas (versión internacional)
 *
 * El juego se escribe en español (la fuente) y se sirve en el idioma del jugador.
 * - Los textos viven en catálogos /i18n/<idioma>.json: { "clave": "texto" } o, si depende de un número,
 *   { "clave": { "one": "…", "other": "…" } } con las categorías de Intl.PluralRules de ese idioma.
 * - Las variantes solo traen lo que cambia: es-AR (voseo) hereda de es todo lo demás.
 * - Cadena de respaldo: es-AR → es; ja → en → es. Una clave que falta nunca deja un hueco en pantalla.
 * - El registro /i18n/idiomas.json dice qué idiomas hay y en qué nivel (revisado, IA, bajo demanda).
 * - Dirección de escritura (árabe, hebreo, persa, urdu…), números y nombres de idiomas: Intl.
 *
 * Elección del idioma: el que el jugador eligió > los del navegador > el del país de su bandera > inglés > español.
 * Sin dependencias. Navegador: window.CORRUPTO_I18N. Node (pruebas): globalThis.CORRUPTO_I18N.
 */
(function (root) {
  'use strict';
  const FUENTE = 'es';
  const COMODIN = 'en';                         // segundo respaldo: lo entiende más gente que el español
  const CLAVE = 'corruptopolis.idioma';
  const RTL = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb', 'syr', 'nqo', 'arc']);
  const HANT = new Set(['TW', 'HK', 'MO']);

  const cats = {};                              // idioma → catálogo
  let registro = null;                          // contenido de idiomas.json
  let actual = FUENTE, cadena = [FUENTE];

  function canon(tag) {
    try { return Intl.getCanonicalLocales(String(tag || '').trim().replace(/_/g, '-'))[0] || ''; } catch (e) { return ''; }
  }
  const base = tag => canon(tag).split('-')[0];

  // Etiqueta con la que se busca el catálogo: zh-TW → zh-Hant, zh-CN → zh-Hans, no → nb, tl → fil
  function catalogoDe(tag) {
    const c = canon(tag); if (!c) return '';
    let loc; try { loc = new Intl.Locale(c); } catch (e) { return c; }
    const l = loc.language;
    if (l === 'zh') {
      const s = loc.script || (HANT.has(loc.region || '') ? 'Hant' : 'Hans');
      return 'zh-' + s;
    }
    if (l === 'no') return 'nb';
    if (l === 'tl') return 'fil';
    return loc.region ? l + '-' + loc.region : l;
  }

  // Orden en que se busca una clave para un idioma
  function cadenaDe(tag) {
    const c = catalogoDe(tag) || FUENTE;
    const out = [c];
    const b = c.split('-')[0];
    if (c.startsWith('zh-') && !out.includes('zh')) out.push('zh');
    else if (b !== c) out.push(b);
    if (!out.includes(COMODIN) && b !== FUENTE) out.push(COMODIN);
    if (!out.includes(FUENTE)) out.push(FUENTE);
    return out;
  }

  function direccion(tag) {
    const c = canon(tag) || FUENTE;
    try {
      const loc = new Intl.Locale(c);
      const ti = typeof loc.getTextInfo === 'function' ? loc.getTextInfo() : loc.textInfo;
      if (ti && ti.direction) return ti.direction;
    } catch (e) {}
    return RTL.has(c.split('-')[0]) ? 'rtl' : 'ltr';
  }

  function registrar(tag, catalogo) {
    const k = catalogoDe(tag) || tag;
    const limpio = {};
    for (const [clave, v] of Object.entries(catalogo || {})) if (clave[0] !== '_') limpio[clave] = v;
    cats[k] = Object.assign(cats[k] || {}, limpio);
    return k;
  }
  const tiene = tag => !!cats[catalogoDe(tag)];

  function fijarRegistro(r) { registro = r; return registro; }
  function idiomas() { return (registro && registro.idiomas) || [{ codigo: FUENTE, nivel: 0, estado: 'listo' }]; }
  // ¿Hay catálogo publicado para servir este idioma (o una variante de él)?
  function disponible(tag) {
    const c = catalogoDe(tag); if (!c) return false;
    return idiomas().some(x => x.estado === 'listo' && (x.codigo === c || x.codigo === c.split('-')[0] && !c.startsWith('zh-')));
  }

  // Decide el idioma: { idioma, motivo }
  function resolver(o) {
    const op = o || {};
    const pais = (op.pais || '').toUpperCase();
    let dePais = '';
    if (pais) {
      try { dePais = root.CORRUPTO_BANDERAS ? root.CORRUPTO_BANDERAS.idiomaDe(pais) : new Intl.Locale('und', { region: pais }).maximize().language; } catch (e) {}
      if (dePais && !dePais.includes('-')) dePais = dePais + '-' + pais;      // es → es-AR: así se aprovechan las variantes
    }
    const cand = [
      [op.elegido, 'elegido'],
      ...((op.navegador || []).map(x => [x, 'navegador'])),
      [dePais, 'país'],
      [COMODIN, 'respaldo'],
    ];
    // es-MX sin variante propia vale igual: la cadena es-MX → es encuentra los textos y la región queda para números y fechas
    for (const [tag, motivo] of cand) {
      const c = tag && catalogoDe(tag);
      if (c && disponible(c)) return { idioma: c, motivo };
    }
    return { idioma: FUENTE, motivo: 'fuente' };
  }

  const reglas = {};
  function plural(n) {
    try { return (reglas[actual] || (reglas[actual] = new Intl.PluralRules(actual))).select(Number(n) || 0); } catch (e) { return n === 1 ? 'one' : 'other'; }
  }
  const nf = {};
  function num(n, opts) {
    const k = actual + JSON.stringify(opts || {});
    try { return (nf[k] || (nf[k] = new Intl.NumberFormat(actual, opts))).format(n); } catch (e) { return String(n); }
  }

  function buscar(clave) {
    for (const c of cadena) { const cat = cats[c]; if (cat && Object.prototype.hasOwnProperty.call(cat, clave)) return cat[clave]; }
    return undefined;
  }

  // t('bandera.miembros', { n: 3 }) → «3 miembros». Una clave desconocida devuelve la clave (se ve en pantalla y se arregla).
  function t(clave, vars) {
    let v = buscar(clave);
    if (v == null) return clave;
    if (typeof v === 'object') {
      const n = vars && vars.n != null ? vars.n : 0;
      v = v[plural(n)] != null ? v[plural(n)] : (v.other != null ? v.other : Object.values(v)[0]);
    }
    if (!vars) return String(v);
    return String(v).replace(/\{(\w+)\}/g, (m, k) => {
      if (!(k in vars)) return m;
      const x = vars[k];
      return typeof x === 'number' ? num(x) : String(x);
    });
  }

  // Marca de la interfaz: data-i18n="clave" (texto), data-i18n-attr="placeholder:clave;title:clave"
  // Lista de etiquetas de un texto con HTML: una traducción solo se usa si trae las mismas que el español
  const etiquetas = s => (String(s).match(/<\/?[a-z][a-z0-9]*/gi) || []).map(x => x.toLowerCase()).sort().join(',');
  function aplicar(el) {
    const raiz = el || (root.document && root.document.body);
    if (!raiz || !raiz.querySelectorAll) return;
    // Una clave que falta deja el texto que ya había (el español escrito en la página)
    raiz.querySelectorAll('[data-i18n]').forEach(n => { const k = n.getAttribute('data-i18n'), v = t(k); if (v !== k) n.textContent = v; });
    raiz.querySelectorAll('[data-i18n-html]').forEach(n => {
      const k = n.getAttribute('data-i18n-html'), v = t(k); if (v === k) return;
      const fuente = cats[FUENTE] && cats[FUENTE][k];
      n.innerHTML = fuente == null || etiquetas(v) === etiquetas(fuente) ? v : fuente;
    });
    raiz.querySelectorAll('[data-i18n-attr]').forEach(n => {
      for (const par of n.getAttribute('data-i18n-attr').split(';')) {
        const [attr, clave] = par.split(':').map(s => s && s.trim());
        if (attr && clave && t(clave) !== clave) n.setAttribute(attr, t(clave));
      }
    });
  }

  const cacheNombres = {};
  // Nombre de un idioma escrito en otro (por defecto, en sí mismo: «日本語», «العربية»)
  function nombreIdioma(tag, en) {
    const c = canon(tag), en2 = canon(en || tag) || FUENTE;
    try {
      const dn = cacheNombres[en2] || (cacheNombres[en2] = new Intl.DisplayNames([en2, FUENTE], { type: 'language', languageDisplay: 'standard', fallback: 'code' }));
      const s = dn.of(c) || c;
      return s.charAt(0).toLocaleUpperCase(en2) + s.slice(1);
    } catch (e) { return c; }
  }

  async function cargarCatalogo(tag, opts) {
    const k = catalogoDe(tag);
    if (!k || cats[k]) return !!cats[k];
    const f = (opts && opts.fetch) || root.fetch;
    if (typeof f !== 'function') return false;
    try {
      const r = await f('/i18n/' + k + '.json', { headers: { accept: 'application/json' } });
      if (!r.ok) return false;
      registrar(k, await r.json());
      return true;
    } catch (e) { return false; }
  }
  async function cargarRegistro(opts) {
    if (registro) return registro;
    const f = (opts && opts.fetch) || root.fetch;
    try { const r = await f('/i18n/idiomas.json'); if (r.ok) return fijarRegistro(await r.json()); } catch (e) {}
    return fijarRegistro({ fuente: FUENTE, idiomas: [{ codigo: FUENTE, nivel: 0, estado: 'listo' }] });
  }

  // Cambia el idioma: carga lo que haga falta de la cadena, ajusta <html lang dir> y avisa con «corrupto:idioma»
  async function fijar(tag, opts) {
    const o = opts || {};
    const c = catalogoDe(tag) || FUENTE;
    const ch = cadenaDe(c);
    for (const x of ch) await cargarCatalogo(x, o);
    cadena = ch.filter(x => cats[x]);
    if (!cadena.length) cadena = [FUENTE];
    // Plurales y números siguen al idioma de los textos que de verdad se muestran: ko sin catálogo → en, no ko
    actual = cadena[0] === c || cadena[0] === c.split('-')[0] ? c : cadena[0];
    const doc = root.document;
    // El dir de toda la página espera a la fase I2.6 (el juego todavía no se dibuja en espejo)
    if (o.documento && doc && doc.documentElement) { doc.documentElement.lang = actual; if (o.dirDocumento) doc.documentElement.dir = direccion(actual); }
    if (o.guardar) { try { root.localStorage && root.localStorage.setItem(CLAVE, c); } catch (e) {} }
    if (o.guardar && doc && doc.documentElement) doc.documentElement.lang = actual;
    // El aviso es para los cambios en vivo; el arranque no avisa (la pantalla todavía no se dibujó)
    if (!o.inicial) { try { root.dispatchEvent && typeof CustomEvent !== 'undefined' && root.dispatchEvent(new CustomEvent('corrupto:idioma', { detail: { idioma: actual } })); } catch (e) {} }
    return actual;
  }

  // Arranque en el navegador: registro, idioma elegido o deducido, catálogos
  async function iniciar(opts) {
    const o = opts || {};
    await cargarRegistro(o);
    let elegido = '';
    try { elegido = new URLSearchParams(root.location ? root.location.search : '').get('idioma') || (root.localStorage && root.localStorage.getItem(CLAVE)) || ''; } catch (e) {}
    let navegador = [];
    try { navegador = (root.navigator && (root.navigator.languages && root.navigator.languages.length ? root.navigator.languages : [root.navigator.language])) || []; } catch (e) {}
    let r = resolver({ elegido, navegador, pais: o.pais || '' });
    // el paquete de la nación decide la variante (rioplatense → es-AR), salvo que el jugador haya elegido idioma
    const v = o.variante && catalogoDe(o.variante);
    if (v && r.motivo !== 'elegido' && base(r.idioma) === base(v) && disponible(v)) r = { idioma: v, motivo: 'paquete' };
    await fijar(r.idioma, { fetch: o.fetch, documento: o.documento, inicial: true });
    return r;
  }

  root.CORRUPTO_I18N = {
    FUENTE, canon, base, catalogoDe, cadenaDe, direccion,
    registrar, tiene, fijarRegistro, idiomas, disponible, resolver,
    t, plural, num, aplicar, etiquetas, nombreIdioma, cargarCatalogo, cargarRegistro, fijar, iniciar,
    get actual() { return actual; }, get cadena() { return cadena.slice(); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
