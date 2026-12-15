// Corruptópolis · Routing Middleware de Vercel (sirve para cualquier framework; aquí, sitio estático + /api).
//
// Solo actúa en cuatro casos; el resto pasa sin tocar:
// 1. Negociación de Markdown: si el cliente prefiere `text/markdown` (Accept) en la portada, /developers o
//    /docs, devuelve la versión en Markdown con `Content-Type: text/markdown` y `Vary: Accept`.
// 2. 404 para agentes: si prefiere Markdown y la página no existe, responde 404 con un cuerpo en Markdown
//    que explica el error y enlaza llms.txt, la documentación y el sitemap.
// 3. Rutas /api/* que no existen: 404 en JSON con código, mensaje y pista (nunca la página HTML de error).
// 4. /api/pais: el país del visitante para proponerle su bandera (versión internacional). Lo resuelve
//    aquí, sin función de servidor: el borde de Vercel ya lo trae en una cabecera. No se guarda ni se devuelve la IP.
//
// Las funciones son puras y se exportan para las pruebas (tests/middleware.test.mjs) y el servidor local.

export const config = {
  // Nada con extensión (js, css, png, txt…) ni las rutas internas de Vercel: así no se ejecuta en cada recurso estático.
  // Las rutas que empiezan por «_» sí entran (p. ej. /__sonda-404 de los auditores).
  matcher: ['/', '/((?!_vercel/|_next/)(?!.*\\.).+)'],
};

// Versión en Markdown de algunas páginas (archivos estáticos que genera el build)
export const MARKDOWN = { '/': '/index.md', '/developers': '/developers.md', '/docs': '/developers.md' };

// Rutas /api que existen (funciones y reescrituras de vercel.json). Cualquier otra /api/* es un 404 JSON.
const API = /^\/api\/(agente(\/(entrar|jugar|informe|ranking|perfil|yo|autor|reliquias|credencial|mesa))?|mcp|memes|medir|pais|nan\/[a-z0-9_-]+)\/?$/i;
export const apiExiste = path => API.test(path);

// País (ISO 3166-1 alfa-2) que pone el borde de Vercel. «XX» (desconocido) y «T1» (Tor) no cuentan.
export function paisDeCabeceras(headers) {
  const c = String((headers && headers.get('x-vercel-ip-country')) || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== 'XX' && c !== 'T1' ? c : '';
}
export function respuestaPais(request) {
  const pais = paisDeCabeceras(request.headers);
  return new Response(request.method === 'HEAD' ? null : JSON.stringify({ pais, fuente: pais ? 'red' : 'ninguna' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

// q de un tipo en la cabecera Accept (0 si no aparece; los comodines cuentan con su q)
function calidad(accept, tipo) {
  let best = 0, exact = false;
  for (const part of String(accept || '').split(',')) {
    const [mt, ...params] = part.trim().toLowerCase().split(';').map(s => s.trim());
    if (!mt) continue;
    const qp = params.find(x => x.startsWith('q='));
    const q = qp ? Math.max(0, Math.min(1, parseFloat(qp.slice(2)) || 0)) : 1;
    const [t] = tipo.split('/');
    if (mt === tipo) { if (!exact || q > best) best = q; exact = true; }
    else if (!exact && (mt === t + '/*' || mt === '*/*')) best = Math.max(best, q);
  }
  return { q: best, exact };
}
// Prefiere Markdown si lo nombra de forma explícita y no le da menos peso que al HTML
export function prefiereMarkdown(accept) {
  const md = calidad(accept, 'text/markdown');
  const mdx = calidad(accept, 'text/x-markdown');
  const m = md.exact ? md : mdx;
  if (!m.exact || m.q <= 0) return false;
  const html = calidad(accept, 'text/html');
  return !html.exact || m.q >= html.q;
}

export function cuerpo404Markdown(path, origen) {
  return `# 404 · Page not found · Página no encontrada

There is no page at \`${path}\` on Corruptópolis. No hay ninguna página en \`${path}\`.

- Start here / empieza aquí: ${origen}/llms.txt
- API docs for agents and developers: ${origen}/developers (OpenAPI: ${origen}/openapi.json)
- MCP server: ${origen}/mcp
- All pages / todas las páginas: ${origen}/sitemap.xml
`;
}

export function error404Api(path, origen) {
  return {
    estadoHttp: 404,
    error: 'not_found',
    code: 'not_found',
    message: `No API endpoint at ${path}.`,
    hint: `See ${origen}/developers or the OpenAPI spec at ${origen}/openapi.json. The agent API starts at ${origen}/api/agente.`,
    docs: `${origen}/developers`,
  };
}

const md = (body, status = 200) => new Response(body, {
  status,
  headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Vary': 'Accept', 'Cache-Control': status === 200 ? 'public, max-age=0, must-revalidate' : 'no-store', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' },
});

// Decide la respuesta. `buscar(url, init)` es fetch (inyectable en las pruebas). Devuelve una Response o undefined (seguir).
export async function decidir(request, buscar = fetch) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const origen = url.origin;

  if (path === '/api/pais') return respuestaPais(request);
  if (path.startsWith('/api/') || path === '/api') {
    if (path === '/api' || apiExiste(path)) return undefined;
    return new Response(JSON.stringify(error404Api(path, origen), null, 1), {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' },
    });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return undefined;
  if (!prefiereMarkdown(request.headers.get('accept'))) return undefined;

  if (MARKDOWN[path]) {
    const r = await buscar(new URL(MARKDOWN[path], origen), { headers: { accept: 'text/plain' } });
    if (r.ok) { const t = await r.text(); return md(request.method === 'HEAD' ? null : t); }
    return undefined;
  }
  // ¿Existe la página? Se pregunta como lo haría un navegador (sin Markdown, así no vuelve a entrar aquí).
  const r = await buscar(url, { method: 'HEAD', headers: { accept: 'text/html' }, redirect: 'manual' });
  if (r.status === 404) return md(request.method === 'HEAD' ? null : cuerpo404Markdown(path, origen), 404);
  return undefined;
}

export default function middleware(request) {
  return decidir(request);
}
