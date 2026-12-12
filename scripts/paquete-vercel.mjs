// Imita el paquete de una función de Vercel: api/ + package.json + SOLO los archivos de su includeFiles.
// Sirve para probar que el servidor no lee nada que Vercel no suba (el 9 de diciembre el motor empezó a
// leer src/i18n.js y src/i18n/es.json, no estaban en includeFiles y /api/agente/jugar daba error interno).
// Uso: node scripts/paquete-vercel.mjs 'api/agente/*.js' /tmp/paquete
import { readFileSync, mkdirSync, cpSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const expandir = p => { const m = p.match(/^(.*?)\{([^{}]*)\}(.*)$/); return m ? m[2].split(',').flatMap(x => expandir(m[1] + x + m[3])) : [p]; };
const aRe = g => new RegExp('^' + g.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$');

export function funciones() { return JSON.parse(readFileSync(join(RAIZ, 'vercel.json'), 'utf8')).functions || {}; }
export function armar(fn, destino) {
  const pat = (funciones()[fn] || {}).includeFiles || '';
  const res = pat ? expandir(pat).map(aRe) : [];
  const todos = [];
  (function rec(d) {
    for (const f of readdirSync(join(RAIZ, d))) {
      const r = d ? d + '/' + f : f;
      if (statSync(join(RAIZ, r)).isDirectory()) { if (!/^(node_modules|\.git|dist|tests)$/.test(f)) rec(r); } else todos.push(r);
    }
  })('src');
  mkdirSync(destino, { recursive: true });
  cpSync(join(RAIZ, 'api'), join(destino, 'api'), { recursive: true });
  cpSync(join(RAIZ, 'package.json'), join(destino, 'package.json'));
  const incluidos = todos.filter(f => res.some(r => r.test(f)));
  for (const f of incluidos) { mkdirSync(join(destino, dirname(f)), { recursive: true }); cpSync(join(RAIZ, f), join(destino, f)); }
  return incluidos;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [, , fn, destino] = process.argv;
  console.log(armar(fn, destino).join('\n'));
}
