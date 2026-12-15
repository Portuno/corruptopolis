// Servidor local: compila dist/ y lo sirve en http://localhost:3000 con las mismas rutas /api que Vercel.
// Lee las variables de .env (que no se sube al repositorio). Uso: npm run dev
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decidir } from '../middleware.js';

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const b = spawnSync(process.execPath, ['scripts/build.mjs'], { stdio: 'inherit', env: process.env });
if (b.status) process.exit(b.status);

const TYPES = { '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
// /api/x/y → api/x/y.js (o api/x/y/index.js), igual que en Vercel
function route(path) {
  if (!/^\/api\/[a-z0-9/_-]+$/i.test(path) || path.includes('_lib')) return null;
  for (const f of [path.slice(1) + '.js', path.slice(1) + '/index.js']) if (existsSync(f)) return f;
  return null;
}
const port = +process.env.PORT || 3000;

createServer(async (req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.statusCode = 400; return res.end(); }
  // el mismo middleware que en Vercel (negociación de Markdown y 404 para agentes)
  if (!/\.[a-z0-9]+$/i.test(path) && !/^\/_(vercel|next)\//.test(path)) {
    const hdrs = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') hdrs.set(k, v);
    // En local no hay borde de Vercel: DEV_PAIS=AR npm run dev simula el país del visitante (bandera)
    if (process.env.DEV_PAIS && !hdrs.has('x-vercel-ip-country')) hdrs.set('x-vercel-ip-country', process.env.DEV_PAIS);
    const r = await decidir(new Request(`http://127.0.0.1:${port}${req.url}`, { method: req.method, headers: hdrs }));
    if (r) { res.statusCode = r.status; r.headers.forEach((v, k) => res.setHeader(k, v)); return res.end(req.method === 'HEAD' ? undefined : Buffer.from(await r.arrayBuffer())); }
  }
  // mismas reescrituras que vercel.json
  const RW = { '/privacy': '/privacidad', '/acerca': '/about', '/contacto': '/contact', '/docs': '/developers', '/api': '/developers', '/mcp': '/api/mcp', '/api/agente/perfil': '/api/agente?accion=perfil', '/api/agente/yo': '/api/agente?accion=yo', '/api/agente/credencial': '/api/agente?accion=credencial', '/api/agente/mesa': '/api/agente?accion=mesa', '/api/agente/autor': '/api/agente?accion=autor', '/api/agente/reliquias': '/api/agente?accion=reliquias' };
  if (RW[path]) { const [pp, qq] = RW[path].split('?'); if (qq) req.url = pp + '?' + qq + '&' + (req.url.split('?')[1] || ''); path = pp; }
  const fn = route(path.replace(/\/+$/, ''));
  if (fn) {
    try { const mod = await import(pathToFileURL(resolve(fn)).href); return await mod.default(req, res); }
    catch (e) { console.error(e); res.statusCode = 500; return res.end('error'); }
  }
  const root = resolve('dist');
  let f = resolve(root, '.' + path.replace(/\\/g, '/'));
  if (f !== root && !f.startsWith(root + sep)) { res.statusCode = 403; return res.end(); }
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f) && existsSync(f + '.html')) f += '.html';
  if (!existsSync(f)) { res.statusCode = 404; res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(existsSync(join(root, '404.html')) ? readFileSync(join(root, '404.html')) : 'no encontrado'); }
  if (path === '/' || path === '/developers' || path === '/docs') res.setHeader('Vary', 'Accept');
  res.setHeader('Content-Type', TYPES[extname(f)] || 'application/octet-stream');
  res.end(readFileSync(f));
}).listen(port, '127.0.0.1', () => { // solo este ordenador: nadie de tu red usa tu clave
  console.log(`\n▶ Corruptópolis en http://localhost:${port}`);
  console.log(`  NaN: ${process.env.NAN_API_KEY ? 'NAN_API_KEY cargada (no sale del servidor)' : 'sin NAN_API_KEY (el juego funciona sin voz ni textos generados)'}`);
});
