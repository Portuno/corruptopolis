// Corruptópolis · textos sueltos (fase I2): cuenta los textos en español que siguen dentro del código
// en vez de estar en los catálogos de /i18n. La meta de la fase I2 es cero.
//
//   node scripts/textos-sueltos.mjs                 # resumen por archivo
//   node scripts/textos-sueltos.mjs src/index.html  # el detalle de un archivo, con línea
//
// Busca en las cadenas y plantillas del JavaScript (y en el HTML fijo de index.html) palabras que parecen
// texto para personas. Ignora lo que ya pasa por los catálogos (data-i18n, tt('…')), los comentarios,
// los nombres de clases y estilos, y una lista corta de palabras que no son texto (ESP, VS, ENTER…).
// No necesita dependencias: tokeniza lo justo para separar cadenas, plantillas y comentarios.
import { readFileSync } from 'node:fs';

const ARCHIVOS = ['src/index.html', 'src/formacion.js', 'src/galturn.js', 'src/online.js', 'src/memes.js', 'src/motor.js', 'src/bandera-ui.js', 'src/foro.js', 'src/video.js'];
const NO_TEXTO = new Set(['El', 'FOTÓGRAPHER', 'Fotógrapher', 'TERRETA', 'Terreta', 'HUB', 'Hub', 'VERSA', 'VERLO', 'VOS', 'POR', 'ESP', 'ARG', 'USA', 'VS', 'ENTER', 'MCC', 'NaN', 'Corruptópolis', 'CORRUPTÓPOLIS', 'CORRUPTÓ', 'POLIS', 'XP', 'OK', 'Post',
  'Chakra', 'Petch', 'Plex', 'Mono', 'Sans', 'IBM', 'Anton', 'monospace', 'sans', 'serif', 'Enter', 'Escape', 'Instagram', 'Reddit', 'Ctrl']);

// Separa un fuente JS en trozos {tipo: 'cadena'|'plantilla', texto, linea}. Máquina de estados con pila:
// código, cadenas, plantillas con ${…} anidados, comentarios y expresiones regulares (que pueden llevar comillas).
function cadenas(src, base = 0) {
  const out = [];
  let i = 0, linea = 1 + base, prev = '';
  const pila = [{ modo: 'codigo', llaves: 0 }];
  const n = src.length;
  while (i < n) {
    const marco = pila[pila.length - 1], c = src[i], d = src[i + 1];
    if (c === '\n') linea++;
    if (marco.modo === 'plantilla') {
      if (c === '\\') { marco.texto += c + (d || ''); i += 2; continue; }
      if (c === '`') { out.push({ tipo: 'plantilla', texto: marco.texto, linea: marco.linea }); pila.pop(); prev = '`'; i++; continue; }
      if (c === '$' && d === '{') { marco.texto += ' ${} '; pila.push({ modo: 'codigo', llaves: 0, expr: true }); i += 2; prev = '{'; continue; }
      marco.texto += c; i++; continue;
    }
    // modo código
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const f = src.indexOf('*/', i + 2); const fin = f < 0 ? n : f + 2; linea += (src.slice(i, fin).match(/\n/g) || []).length; i = fin; continue; }
    if (c === '/' && (!prev || '(,=:[!&|?{};+-*%<>~^'.includes(prev) || /\b(return|typeof|case|in|of)$/.test(src.slice(Math.max(0, i - 8), i).trimEnd()))) {
      // expresión regular: hasta la barra de cierre fuera de [...]
      let j = i + 1, clase = false;
      while (j < n && src[j] !== '\n') { if (src[j] === '\\') { j += 2; continue; } if (src[j] === '[') clase = true; else if (src[j] === ']') clase = false; else if (src[j] === '/' && !clase) break; j++; }
      i = j + 1; while (/[a-z]/i.test(src[i] || '')) i++; prev = '/'; continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1; while (j < n && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
      out.push({ tipo: 'cadena', texto: src.slice(i + 1, j), linea }); i = j + 1; prev = c; continue;
    }
    if (c === '`') { pila.push({ modo: 'plantilla', texto: '', linea }); i++; continue; }
    if (c === '{') { marco.llaves++; }
    if (c === '}') {
      if (marco.expr && marco.llaves === 0) { pila.pop(); i++; prev = '}'; continue; }
      marco.llaves--;
    }
    if (!/\s/.test(c)) prev = c;
    i++;
  }
  return out;
}

// Texto visible de un trozo: sin etiquetas, atributos, CSS ni marcadores
function visible(t) {
  return t.replace(/<[^>]*>/g, ' ').replace(/\$\{\}/g, ' ').replace(/&[a-z]+;/g, ' ')
    .replace(/\b[a-z-]+:[^;]+;/g, ' ').replace(/var\(--[^)]*\)/g, ' ');
}
function pareceTexto(t, tipo) {
  const v = visible(t).replace(/\s+/g, ' ').trim();
  if (!v || /^(ui|bandera|idioma)\.[a-z0-9_.\-]+$/.test(v)) return false;                 // claves de catálogo
  const palabras = (v.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}/g) || []).filter(p => !NO_TEXTO.has(p));
  if (!palabras.length) return false;
  if (/[{};]|=>|@font-face|!important|\(\)|^[.#\[]|="|^<svg|^!--|https?:|^[a-z]+\/[a-z+.-]+$|^[a-z]{2}(-[A-Z]{2})?$|^[a-z0-9]+[_:.][a-z0-9_:.]+$|^[A-Z]+$|translate\(|charset=|color:#/.test(v)) return false; // código, CSS, comentarios, URL, MIME, eventos
  if (palabras.length === 1) {
    const p = palabras[0];
    if (/[áéíóúñ¿¡]/i.test(p)) return true;
    // una palabra suelta junto a un ${…} en una plantilla es texto («${n} jugadas»); en una cadena, un identificador
    if (tipo === 'plantilla' && /\$\{\}/.test(t) && /^[a-záéíóúñ]{3,}$/.test(p) && !/[<>="]/.test(t.replace(/<[^>]*>/g, ''))) return true;
    if (/^[a-z]+$/.test(p) || /^[a-z]+[A-Z]/.test(p)) return false;                            // identificadores: play, renderCasa
    if (/^[A-Z]{1,5}$/.test(p)) return false;                                                    // siglas: API, VS
    return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+$/.test(p) || /^[A-ZÁÉÍÓÚÑ]{6,}$/.test(p);
  }
  if (/^[a-z0-9_\-]+( [a-z0-9_\-]+)*$/.test(v) && !/[áéíóúñ]/.test(v) && v.split(' ').every(w => /-|\d/.test(w) || w.length < 3 || /^(on|off|lock|un|me|reg|ok|bad|hint|mono|btn|primary|big|sm|lin|kind|meme|nm|lv|sel|locked)$/.test(w))) return false; // clases CSS
  return true;
}

export function auditar(archivo) {
  let src = readFileSync(archivo, 'utf8');
  const hallados = [];
  if (archivo.endsWith('.html')) {
    // HTML fijo: pila de etiquetas; el texto dentro de un elemento con data-i18n (o de sus hijos) ya pasa por los catálogos
    const a = src.indexOf('<div id="stage">'), b = src.indexOf('<script', a);
    if (a >= 0 && b > a) {
      const html = src.slice(a, b), base = src.slice(0, a).split('\n').length;
      const VACIAS = new Set(['input', 'img', 'br', 'meta', 'link', 'hr', 'source', 'path', 'rect', 'circle', 'polygon', 'line']);
      const pilaH = []; const re = /<(\/?)([a-z0-9]+)([^>]*?)(\/?)>|([^<]+)/gi; let m;
      while ((m = re.exec(html))) {
        if (m[5] !== undefined) {
          const dentro = pilaH.some(x => x.i18n || x.tag === 'svg' || x.tag === 'script' || x.tag === 'style');
          if (!dentro && pareceTexto(m[5])) hallados.push({ linea: base + html.slice(0, m.index).split('\n').length - 1, texto: m[5].replace(/\s+/g, ' ').trim() });
          continue;
        }
        const [, cierre, tag, attrs, autocierre] = m;
        if (cierre) { const k = pilaH.map(x => x.tag).lastIndexOf(tag.toLowerCase()); if (k >= 0) pilaH.length = k; continue; }
        if (VACIAS.has(tag.toLowerCase()) || autocierre) continue;
        pilaH.push({ tag: tag.toLowerCase(), i18n: /data-i18n(-html)?=/.test(attrs) });
      }
    }
    // los <script> en línea
    const reS = /<script>([\s\S]*?)<\/script>/g; let s;
    while ((s = reS.exec(src))) {
      const base = src.slice(0, s.index).split('\n').length - 1;
      for (const c of cadenas(s[1], base)) if (pareceTexto(c.texto, c.tipo)) hallados.push({ linea: c.linea, texto: visible(c.texto).replace(/\s+/g, ' ').trim() });
    }
  } else {
    for (const c of cadenas(src)) if (pareceTexto(c.texto, c.tipo)) hallados.push({ linea: c.linea, texto: visible(c.texto).replace(/\s+/g, ' ').trim() });
  }
  // fuera: duplicados exactos de la misma línea y las líneas marcadas con «// i18n: no» (registro técnico, no es texto para personas)
  const lineas = src.split('\n'), vistos = new Set();
  return hallados.filter(h => { const k = h.linea + h.texto; if (vistos.has(k) || /\/\/ i18n: no\b/.test(lineas[h.linea - 1] || '')) return false; vistos.add(k); return true; });
}

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  const uno = process.argv[2];
  if (uno) { for (const h of auditar(uno)) console.log(String(h.linea).padStart(5), h.texto.slice(0, 140)); }
  else {
    let total = 0;
    for (const a of ARCHIVOS) { const n = auditar(a).length; total += n; console.log(String(n).padStart(5), a); }
    console.log(String(total).padStart(5), 'textos sueltos en total (meta de la fase I2: 0)');
  }
}
