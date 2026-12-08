/* Corruptópolis · banderas (versión internacional)
 *
 * La bandera es el Grupo del jugador: sus memes le cambian el estado a esa nación.
 * Hay dos clases de bandera:
 *   - país real: cualquier región con bandera en Unicode/CLDR (ISO 3166-1 alfa-2, más XK).
 *     El juego no decide qué es un país: usa la lista del estándar, igual para todos.
 *   - diseñada: el jugador la arma con patrones, colores y emblemas acotados y así funda un grupo nuevo.
 *
 * Sin red ni dependencias. Los nombres de los países salen de Intl.DisplayNames en el idioma
 * del jugador (cualquiera que el navegador conozca), así no hay que traducir 250 nombres a mano.
 * Funciona igual en el navegador (window.CORRUPTO_BANDERAS) y en Node (globalThis, para las pruebas).
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- países
  const ISO = ('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
    'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
    'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
    'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT ' +
    'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
    'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG ' +
    'UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split(' ');
  const ES_PAIS = new Set(ISO);

  // Idioma principal de un país. Intl lo deduce (CLDR, «likely subtags»); aquí solo se corrigen
  // los casos en que lo probable según CLDR no es el idioma en que la gente usa internet.
  const IDIOMA_PAIS = { PY: 'es', BO: 'es', PE: 'es', IN: 'hi', PK: 'ur', PH: 'fil', ET: 'am', TZ: 'sw', KE: 'sw', LU: 'fr', BV: 'nb', SJ: 'nb', AQ: 'en' };

  const esPais = c => typeof c === 'string' && ES_PAIS.has(c.toUpperCase());

  // 🇦🇷 = indicadores regionales A..Z (U+1F1E6..U+1F1FF)
  function emoji(c) {
    if (!esPais(c)) return '';
    const cc = c.toUpperCase();
    return String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65);
  }

  const cacheNombres = {};
  function nombre(c, idioma) {
    if (!esPais(c)) return '';
    const cc = c.toUpperCase(), lang = idioma || 'es';
    try {
      const dn = cacheNombres[lang] || (cacheNombres[lang] = new Intl.DisplayNames([lang, 'es'], { type: 'region', fallback: 'code' }));
      return dn.of(cc) || cc;
    } catch (e) { return cc; }
  }

  function idiomaDe(c) {
    if (!esPais(c)) return '';
    const cc = c.toUpperCase();
    if (IDIOMA_PAIS[cc]) return IDIOMA_PAIS[cc];
    try { return new Intl.Locale('und', { region: cc }).maximize().language || 'en'; } catch (e) { return 'en'; }
  }

  // Para buscar sin tildes ni mayúsculas («peru» encuentra «Perú», «cote» encuentra «Côte d’Ivoire»)
  const plano = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  function lista(idioma) {
    const lang = idioma || 'es';
    let col; try { col = new Intl.Collator(lang); } catch (e) { col = new Intl.Collator('es'); }
    return ISO.map(c => ({ codigo: c, nombre: nombre(c, lang), emoji: emoji(c) }))
      .sort((a, b) => col.compare(a.nombre, b.nombre));
  }

  // Busca por nombre en el idioma del jugador, por nombre en inglés y por código
  function buscar(q, idioma) {
    const p = plano(q), todos = lista(idioma);
    if (!p) return todos;
    return todos.filter(x => plano(x.nombre).includes(p) || x.codigo.toLowerCase() === p || plano(nombre(x.codigo, 'en')).includes(p));
  }

  // ---------------------------------------------------------------- banderas diseñadas
  // Paleta cerrada de 18 colores (3 × 6): las banderas se ven del mismo mundo y nadie mete un color ilegible.
  const PALETA = [
    { id: 'negro', hex: '#0b0d17' }, { id: 'blanco', hex: '#f4f1e8' }, { id: 'gris', hex: '#9aa4b2' },
    { id: 'rojo', hex: '#c8102e' }, { id: 'granate', hex: '#7a1020' }, { id: 'rosa', hex: '#e05aa8' },
    { id: 'naranja', hex: '#ff7a1a' }, { id: 'sodio', hex: '#ffb547' }, { id: 'amarillo', hex: '#ffcc00' },
    { id: 'oro', hex: '#c9a227' }, { id: 'marron', hex: '#8a5a2b' }, { id: 'verde', hex: '#1f9d55' },
    { id: 'pino', hex: '#0b5d3b' }, { id: 'turquesa', hex: '#2bb5c4' }, { id: 'celeste', hex: '#3a8dde' },
    { id: 'azul', hex: '#0033a0' }, { id: 'marino', hex: '#14234b' }, { id: 'violeta', hex: '#6b3fa0' },
  ];
  const HEX = Object.fromEntries(PALETA.map(p => [p.id, p.hex]));

  // Doce patrones; [mín, máx] de colores que usa cada uno
  const PATRONES = {
    'liso': [1, 1], 'franjas-h': [2, 5], 'franjas-v': [2, 5], 'cruz': [2, 2], 'cruz-nordica': [2, 3], 'aspa': [2, 2],
    'diagonal': [2, 2], 'banda': [2, 3], 'triangulo': [3, 5], 'canton': [2, 4], 'cuarteles': [2, 4], 'borde': [2, 2],
  };
  // Doce emblemas geométricos (sin dibujo libre: así no se pueden trazar símbolos de odio)
  const EMBLEMAS = ['ninguno', 'estrella', 'estrellas', 'sol', 'luna', 'circulo', 'rombo', 'ojo', 'corona', 'rayo', 'megafono', 'antena'];
  const POSICIONES = ['centro', 'canton', 'asta'];

  const LIM = { nombre: [2, 32], lema: [0, 48] };
  const RX_NOMBRE = /^[\p{L}\p{N}][\p{L}\p{N}\p{M} '’.\-]*$/u;
  const RX_LEMA = /^[\p{L}\p{N}\p{M} '’.,;:¡!¿?\-«»"]*$/u;

  const limpio = s => String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();

  // Devuelve { ok, errores: [clave de texto], diseno: ficha normalizada }
  function validarDiseno(d) {
    const e = [];
    const x = d && typeof d === 'object' ? d : {};
    const patron = String(x.patron || '');
    const rango = PATRONES[patron];
    if (!rango) e.push('bandera.error.patron');
    const colores = Array.isArray(x.colores) ? x.colores.map(String) : [];
    if (rango && (colores.length < rango[0] || colores.length > rango[1])) e.push('bandera.error.colores');
    if (colores.some(c => !HEX[c])) e.push('bandera.error.color');
    const emblema = EMBLEMAS.includes(x.emblema) ? x.emblema : 'ninguno';
    const posEmblema = POSICIONES.includes(x.posEmblema) ? x.posEmblema : 'centro';
    const colorEmblema = HEX[x.colorEmblema] ? x.colorEmblema : 'blanco';
    const nombreB = limpio(x.nombre), lema = limpio(x.lema);
    if (nombreB.length < LIM.nombre[0] || nombreB.length > LIM.nombre[1] || !RX_NOMBRE.test(nombreB) || /^\d+$/.test(nombreB)) e.push('bandera.error.nombre');
    if (lema.length > LIM.lema[1] || !RX_LEMA.test(lema)) e.push('bandera.error.lema');
    if (/(https?:|www\.|\.com|@|#)/i.test(nombreB + ' ' + lema)) e.push('bandera.error.enlace');
    const diseno = { v: 1, patron, colores, emblema, posEmblema, colorEmblema, nombre: nombreB, lema };
    return { ok: e.length === 0, errores: e, diseno };
  }

  // Huella estable de un diseño (FNV-1a de 32 bits en base 36): sirve de id local hasta que el servidor asigne el suyo
  function huella(diseno) {
    const s = JSON.stringify([diseno.patron, diseno.colores, diseno.emblema, diseno.posEmblema, diseno.colorEmblema, plano(diseno.nombre)]);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36).padStart(7, '0');
  }

  // --- dibujo: lienzo 300 × 200 (3:2)
  const W = 300, H = 200;
  let nClip = 0;
  const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  function franjas(cols, vertical, x0 = 0, y0 = 0, w = W, h = H) {
    const n = cols.length;
    return cols.map((c, i) => vertical
      ? r(+(x0 + i * w / n).toFixed(2), y0, +(w / n + .5).toFixed(2), h, c)
      : r(x0, +(y0 + i * h / n).toFixed(2), w, +(h / n + .5).toFixed(2), c)).join('');
  }
  function puntosEstrella(cx, cy, R, ri, puntas = 5, giro = -90) {
    const p = [];
    for (let i = 0; i < puntas * 2; i++) {
      const a = (giro + i * 180 / puntas) * Math.PI / 180, rad = i % 2 ? ri : R;
      p.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
    }
    return p.join(' ');
  }
  // Emblemas en una caja de 100 × 100 centrada en (50, 50); `fondo` es el color del campo (para huecos)
  function emblemaSvg(id, col, fondo) {
    const st = `stroke="${col}" stroke-width="7" fill="none" stroke-linecap="round"`;
    switch (id) {
      case 'estrella': return `<polygon points="${puntosEstrella(50, 52, 42, 17)}" fill="${col}"/>`;
      case 'estrellas': return [0, 1, 2, 3, 4].map(i => { const a = (200 + i * 35) * Math.PI / 180; return `<polygon points="${puntosEstrella(50 + 38 * Math.cos(a), 62 + 38 * Math.sin(a), 13, 5.5)}" fill="${col}"/>`; }).join('');
      case 'sol': {
        let rays = '';
        for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180, b = a + .13, c = a - .13; rays += `<polygon points="${(50 + 26 * Math.cos(b)).toFixed(1)},${(50 + 26 * Math.sin(b)).toFixed(1)} ${(50 + 46 * Math.cos(a)).toFixed(1)},${(50 + 46 * Math.sin(a)).toFixed(1)} ${(50 + 26 * Math.cos(c)).toFixed(1)},${(50 + 26 * Math.sin(c)).toFixed(1)}" fill="${col}"/>`; }
        return rays + `<circle cx="50" cy="50" r="22" fill="${col}"/>`;
      }
      case 'luna': return `<path d="M62 12 A40 40 0 1 0 62 88 A32 32 0 1 1 62 12Z" fill="${col}"/>`;
      case 'circulo': return `<circle cx="50" cy="50" r="30" fill="${col}"/>`;
      case 'rombo': return `<polygon points="50,10 86,50 50,90 14,50" fill="${col}"/>`;
      case 'ojo': return `<path d="M6 50 Q50 8 94 50 Q50 92 6 50Z" fill="${col}"/><circle cx="50" cy="50" r="15" fill="${fondo}"/><circle cx="50" cy="50" r="6" fill="${col}"/>`;
      case 'corona': return `<path d="M14 74 L14 34 L32 52 L50 24 L68 52 L86 34 L86 74Z" fill="${col}"/><rect x="14" y="78" width="72" height="9" fill="${col}"/>`;
      case 'rayo': return `<path d="M58 6 L24 56 L46 56 L38 94 L76 40 L54 40Z" fill="${col}"/>`;
      case 'megafono': return `<path d="M14 40 L14 60 L30 60 L66 80 L66 20 L30 40Z" fill="${col}"/><path d="M76 38 Q84 50 76 62 M84 28 Q98 50 84 72" ${st}/>`;
      case 'antena': return `<path d="M50 44 L50 92 M36 92 L64 92" ${st}/><circle cx="50" cy="40" r="7" fill="${col}"/><path d="M34 30 Q50 14 66 30 M24 22 Q50 -2 76 22" ${st}/>`;
      default: return '';
    }
  }

  // SVG de un diseño (válido o no: lo que no cuadra se dibuja con valores por defecto, para la vista previa)
  function svgDiseno(d, opts) {
    const o = opts || {};
    const x = (validarDiseno(d)).diseno;
    const rango = PATRONES[x.patron] || [1, 1];
    let c = x.colores.map(k => HEX[k] || '#9aa4b2');
    if (!c.length) c = ['#9aa4b2'];
    while (c.length < rango[0]) c.push(c.length % 2 ? '#f4f1e8' : '#0b0d17');
    c = c.slice(0, rango[1]);
    let campo = '';
    switch (x.patron) {
      case 'franjas-h': campo = franjas(c, false); break;
      case 'franjas-v': campo = franjas(c, true); break;
      case 'cruz': campo = r(0, 0, W, H, c[0]) + r(130, 0, 40, H, c[1]) + r(0, 80, W, 40, c[1]); break;
      case 'cruz-nordica': campo = r(0, 0, W, H, c[0]) + r(84, 0, 44, H, c[1]) + r(0, 78, W, 44, c[1]) + (c[2] ? r(96, 0, 20, H, c[2]) + r(0, 90, W, 20, c[2]) : ''); break;
      case 'aspa': campo = r(0, 0, W, H, c[0]) + `<path d="M0 0 L${W} ${H} M0 ${H} L${W} 0" stroke="${c[1]}" stroke-width="36"/>`; break;
      case 'diagonal': campo = `<polygon points="0,0 ${W},0 0,${H}" fill="${c[0]}"/><polygon points="${W},0 ${W},${H} 0,${H}" fill="${c[1]}"/>`; break;
      case 'banda': campo = r(0, 0, W, H, c[0]) + (c[2] ? `<path d="M-20 ${H + 14} L${W + 20} -14" stroke="${c[2]}" stroke-width="74"/>` : '') + `<path d="M-20 ${H + 14} L${W + 20} -14" stroke="${c[1]}" stroke-width="50"/>`; break;
      case 'triangulo': campo = franjas(c.slice(1), false) + `<polygon points="0,0 130,100 0,${H}" fill="${c[0]}"/>`; break;
      case 'canton': {
        const resto = c.slice(1);
        const rayas = resto.length === 1 ? r(0, 0, W, H, resto[0]) : franjas(Array.from({ length: 7 }, (_, i) => resto[i % resto.length]), false);
        campo = rayas + r(0, 0, 130, 108, c[0]);
        break;
      }
      case 'cuarteles': {
        const q = c.length === 4 ? c : [c[0], c[1 % c.length], c[1 % c.length], c[0]];
        campo = r(0, 0, 150, 100, q[0]) + r(150, 0, 150, 100, q[1]) + r(0, 100, 150, 100, q[2]) + r(150, 100, 150, 100, q[3]);
        break;
      }
      case 'borde': campo = r(0, 0, W, H, c[1]) + r(18, 18, W - 36, H - 36, c[0]); break;
      default: campo = r(0, 0, W, H, c[0]);
    }
    let emb = '';
    if (x.emblema !== 'ninguno') {
      const pos = { centro: [150, 100, 92], canton: [65, 54, 64], asta: [72, 100, 80] }[x.posEmblema];
      const s = pos[2] / 100;
      emb = `<g transform="translate(${pos[0] - pos[2] / 2} ${pos[1] - pos[2] / 2}) scale(${s})">${emblemaSvg(x.emblema, HEX[x.colorEmblema] || '#f4f1e8', c[0])}</g>`;
    }
    const w = o.ancho || 150, h = Math.round(w * 2 / 3);
    const titulo = o.titulo ? `<title>${String(o.titulo).replace(/[<&>"]/g, ch => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;', '"': '&quot;' }[ch]))}</title>` : '';
    const cid = 'bclip' + (++nClip);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${w}" height="${h}" role="img" class="bandera-svg">${titulo}<defs><clipPath id="${cid}"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${cid})">${campo}${emb}</g><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="none" stroke="rgba(0,0,0,.35)"/></svg>`;
  }

  // Un diseño al azar (con semilla opcional): la puerta de entrada al editor
  function disenoAzar(rnd) {
    const R = rnd || Math.random, pick = a => a[Math.floor(R() * a.length)];
    const patron = pick(Object.keys(PATRONES)), rango = PATRONES[patron];
    const n = rango[0] + Math.floor(R() * (rango[1] - rango[0] + 1));
    const colores = [];
    while (colores.length < n) { const k = pick(PALETA).id; if (colores[colores.length - 1] !== k) colores.push(k); }
    let colorEmblema = pick(PALETA).id;
    if (colorEmblema === colores[0]) colorEmblema = colores[0] === 'blanco' ? 'negro' : 'blanco';
    return { v: 1, patron, colores, emblema: pick(EMBLEMAS), posEmblema: pick(POSICIONES), colorEmblema, nombre: '', lema: '' };
  }

  // ---------------------------------------------------------------- detección y elección
  const CLAVE = 'corruptopolis.bandera';

  // País por la red: el borde de Vercel lo pone en una cabecera y /api/pais lo devuelve (no se guarda la IP).
  // Si no responde a tiempo, se usa la pista de zona horaria / idioma que ya calcula packs/index.js.
  async function detectar(opts) {
    const o = opts || {};
    const pista = (o.pista || (root.CORRUPTO_LOCALE && root.CORRUPTO_LOCALE.pais) || '').toUpperCase();
    try {
      const ss = root.sessionStorage && root.sessionStorage.getItem(CLAVE + '.red');
      if (ss && esPais(ss)) return { pais: ss, fuente: 'red' };
    } catch (e) {}
    const f = o.fetch || root.fetch;
    if (typeof f === 'function') {
      try {
        const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const t = ctl ? setTimeout(() => ctl.abort(), o.timeoutMs || 1500) : null;
        const res = await f('/api/pais', { headers: { accept: 'application/json' }, signal: ctl && ctl.signal });
        if (t) clearTimeout(t);
        if (res && res.ok) {
          const j = await res.json();
          if (j && esPais(j.pais)) {
            try { root.sessionStorage && root.sessionStorage.setItem(CLAVE + '.red', j.pais.toUpperCase()); } catch (e) {}
            return { pais: j.pais.toUpperCase(), fuente: 'red' };
          }
        }
      } catch (e) { /* sin red o sin respuesta: queda la pista */ }
    }
    if (esPais(pista)) return { pais: pista, fuente: 'zona' };
    return { pais: '', fuente: 'ninguna' };
  }

  // Lo que el jugador eligió: { tipo: 'pais', codigo } o { tipo: 'propia', id, diseno }
  function leer() {
    try {
      const j = JSON.parse((root.localStorage && root.localStorage.getItem(CLAVE)) || 'null');
      if (j && j.tipo === 'pais' && esPais(j.codigo)) return { tipo: 'pais', codigo: j.codigo.toUpperCase(), desde: j.desde || '', fuente: j.fuente || 'elegida' };
      if (j && j.tipo === 'propia' && j.diseno) { const v = validarDiseno(j.diseno); if (v.ok) return { tipo: 'propia', id: j.id || 'b_local_' + huella(v.diseno), diseno: v.diseno, desde: j.desde || '', pendiente: j.pendiente !== false }; }
    } catch (e) {}
    return null;
  }
  function guardar(b) {
    const hoy = new Date().toISOString().slice(0, 10);
    let v = null;
    if (b && b.tipo === 'pais' && esPais(b.codigo)) v = { tipo: 'pais', codigo: b.codigo.toUpperCase(), desde: hoy, fuente: b.fuente || 'elegida' };
    else if (b && b.tipo === 'propia') {
      const val = validarDiseno(b.diseno);
      if (!val.ok) return { ok: false, errores: val.errores };
      v = { tipo: 'propia', id: b.id || 'b_local_' + huella(val.diseno), diseno: val.diseno, desde: hoy, pendiente: !b.id };
    }
    if (!v) return { ok: false, errores: ['bandera.error.tipo'] };
    try { root.localStorage && root.localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (e) {}
    try { root.dispatchEvent && typeof CustomEvent !== 'undefined' && root.dispatchEvent(new CustomEvent('corrupto:bandera', { detail: v })); } catch (e) {}
    return { ok: true, bandera: v };
  }
  // Id del grupo al que pertenece la bandera (el que guarda la base): 'AR' o 'b_…'
  const grupoDe = b => !b ? '' : b.tipo === 'pais' ? b.codigo : b.id;

  root.CORRUPTO_BANDERAS = {
    ISO, PALETA, HEX, PATRONES, EMBLEMAS, POSICIONES,
    esPais, emoji, nombre, idiomaDe, lista, buscar, plano,
    validarDiseno, huella, svgDiseno, disenoAzar,
    detectar, leer, guardar, grupoDe,
  };
})(typeof window !== 'undefined' ? window : globalThis);
