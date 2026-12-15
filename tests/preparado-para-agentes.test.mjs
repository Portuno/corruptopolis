// Pruebas de lo que hace el sitio legible para agentes: negociación de Markdown, 404 para agentes,
// errores JSON de la API, OpenAPI, sitemap, robots, JSON-LD y páginas de confianza.
// Uso: npm test (compila dist/ con un SITE_URL de prueba).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { prefiereMarkdown, decidir, apiExiste, cuerpo404Markdown } from '../middleware.js';
import { errorJson, pideJson, responder } from '../api/_lib/agente.js';
import mcpHandler, { paginaMcp, paginaMcpMd, TOOLS } from '../api/mcp.js';

const SITE = 'https://ejemplo.test';
const b = spawnSync(process.execPath, ['scripts/build.mjs'], { env: { ...process.env, SITE_URL: SITE, CONTACT_EMAIL: 'contacto@ejemplo.test' }, encoding: 'utf8' });
assert.equal(b.status, 0, b.stderr);
const dist = f => readFileSync('dist/' + f, 'utf8');
const texto = html => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<head>[\s\S]*?<\/head>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// fetch falso: sirve dist/ como lo haría Vercel (con cleanUrls)
function falsoFetch(url, init = {}) {
  const u = new URL(url);
  let f = u.pathname === '/' ? 'index.html' : u.pathname.slice(1);
  if (!existsSync('dist/' + f) && existsSync('dist/' + f + '.html')) f += '.html';
  if (!existsSync('dist/' + f)) return Promise.resolve(new Response('no', { status: 404 }));
  return Promise.resolve(new Response(init.method === 'HEAD' ? null : readFileSync('dist/' + f), { status: 200 }));
}
const req = (path, accept, method = 'GET') => new Request(SITE + path, { method, headers: accept ? { accept } : {} });

test('prefiere Markdown solo si lo pide sin preferir HTML', () => {
  assert.equal(prefiereMarkdown('text/markdown'), true);
  assert.equal(prefiereMarkdown('text/markdown, text/html;q=0.8'), true);
  assert.equal(prefiereMarkdown('text/html,application/xhtml+xml,*/*;q=0.8'), false);
  assert.equal(prefiereMarkdown('text/html, text/markdown;q=0.5'), false);
  assert.equal(prefiereMarkdown('*/*'), false);
  assert.equal(prefiereMarkdown(''), false);
  assert.equal(prefiereMarkdown('text/markdown;q=0'), false);
});

test('portada: Markdown con Vary: Accept si se pide; HTML intacto si no', async () => {
  const r = await decidir(req('/', 'text/markdown'), falsoFetch);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /^text\/markdown/);
  assert.match(r.headers.get('vary'), /Accept/);
  const t = await r.text();
  assert.ok(t.startsWith('# Corruptópolis') && t.length > 500);
  assert.equal(await decidir(req('/', 'text/html'), falsoFetch), undefined);
  const head = await decidir(req('/', 'text/markdown', 'HEAD'), falsoFetch);
  assert.equal(head.status, 200);
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.ok(vercel.headers.some(h => h.source === '/' && h.headers.some(x => x.key === 'Vary' && x.value === 'Accept')), 'Vary: Accept también en el HTML de la portada');
});

test('developers y docs también en Markdown', async () => {
  for (const p of ['/developers', '/docs']) {
    const r = await decidir(req(p, 'text/markdown'), falsoFetch);
    assert.equal(r.status, 200);
    assert.match(await r.text(), /^# Corruptópolis API/);
  }
});

test('404 para agentes: estado 404 y cuerpo Markdown con enlaces', async () => {
  const r = await decidir(req('/no-existe-esto', 'text/markdown'), falsoFetch);
  assert.equal(r.status, 404);
  assert.match(r.headers.get('content-type'), /^text\/markdown/);
  const t = await r.text();
  assert.ok(t.length >= 20);
  for (const l of ['/llms.txt', '/developers', '/sitemap.xml']) assert.ok(t.includes(SITE + l), l);
  // rutas con guion bajo (las sondas de los auditores) también, y el matcher las deja pasar
  const r2 = await decidir(req('/__ora-404-probe-5fvqj3am', 'text/markdown'), falsoFetch);
  assert.equal(r2.status, 404);
  const { config } = await import('../middleware.js');
  const re = new RegExp('^' + config.matcher[1].replace('/((', '/((').replace(/\(\?!_vercel\/\|_next\/\)/, '(?!_vercel/|_next/)') + '$');
  assert.ok(re.test('/__ora-404-probe-5fvqj3am') && re.test('/agentes') && !re.test('/llms.txt') && !re.test('/_vercel/insights/view'));
  // una página que existe no se toca
  assert.equal(await decidir(req('/agentes', 'text/markdown'), falsoFetch), undefined);
  // y el HTML 404 existe para navegadores
  assert.match(dist('404.html'), /Esta página no existe/);
  assert.ok(cuerpo404Markdown('/x', SITE).includes('404'));
});

test('rutas /api desconocidas: 404 en JSON con código, mensaje y pista', async () => {
  const r = await decidir(req('/api/no-existe', 'application/json'), falsoFetch);
  assert.equal(r.status, 404);
  assert.match(r.headers.get('content-type'), /^application\/json/);
  const j = await r.json();
  assert.equal(j.code, 'not_found');
  assert.ok(j.message && j.hint && j.docs);
  for (const p of ['/api/agente', '/api/agente/jugar', '/api/agente/reliquias', '/api/mcp', '/api/memes', '/api/medir', '/api/nan/voz']) assert.ok(apiExiste(p), p);
  assert.equal(await decidir(req('/api/agente/jugar?a=x', 'application/json'), falsoFetch), undefined);
});

test('errores de la API: código, mensaje, pista y docs; Accept JSON da el estado HTTP real', () => {
  const e = errorJson(401, { error: 'clave' }, 'Clave de agente desconocida. Entra primero: …', SITE);
  assert.equal(e.estadoHttp, 401); assert.equal(e.code, 'unknown_key'); assert.equal(e.error, 'clave');
  assert.ok(e.message.startsWith('Clave de agente desconocida')); assert.ok(e.hint.includes('/api/agente/entrar')); assert.equal(e.docs, SITE + '/developers');
  assert.equal(pideJson({ url: '/api/agente/yo?a=1', headers: { accept: 'application/json' } }), true);
  assert.equal(pideJson({ url: '/api/agente/yo?a=1&formato=json', headers: { accept: 'application/json' } }), false);
  assert.equal(pideJson({ url: '/api/agente/yo', headers: { accept: 'text/html,application/json' } }), false);
  assert.equal(pideJson({ url: '/api/agente/yo', headers: {} }), false);
  const res = (json) => { const r = { h: {}, __json: json, __base: SITE, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, end(b) { this.body = b; } }; return r; };
  const r1 = res(true); responder(r1, 401, { md: 'Clave desconocida.\n', json: { error: 'clave' } }, 'md');
  assert.equal(r1.statusCode, 401); assert.match(r1.h['content-type'], /json/); assert.equal(JSON.parse(r1.body).code, 'unknown_key');
  const r2 = res(false); responder(r2, 401, { md: 'Clave desconocida.\n', json: { error: 'clave' } }, 'md');
  assert.equal(r2.statusCode, 200); assert.equal(r2.h['x-corruptopolis-estado'], '401'); assert.match(r2.h['content-type'], /markdown/);
  const r3 = res(false); responder(r3, 429, { md: 'Espera.\n', json: { error: 'limite' } }, 'json');
  assert.equal(r3.statusCode, 200); const j3 = JSON.parse(r3.body); assert.equal(j3.estadoHttp, 429); assert.equal(j3.code, 'rate_limited');
});

test('OpenAPI 3.1: estructura, operationId únicos, descripciones y referencias resueltas', () => {
  const s = JSON.parse(dist('openapi.json'));
  assert.equal(s.openapi, '3.1.0');
  assert.ok(s.info.title && s.info.version && s.info.description);
  assert.equal(s.servers[0].url, SITE);
  const ids = new Set();
  for (const [path, item] of Object.entries(s.paths)) {
    assert.ok(path.startsWith('/'));
    for (const [method, op] of Object.entries(item)) {
      assert.ok(['get', 'post'].includes(method));
      assert.ok(op.operationId && !ids.has(op.operationId), op.operationId); ids.add(op.operationId);
      assert.ok(op.summary && op.description, op.operationId);
      for (const p of op.parameters || []) { assert.ok(p.name && p.in && p.schema && p.description, `${op.operationId}.${p.name}`); assert.ok(['query', 'header', 'path', 'cookie'].includes(p.in)); }
      assert.ok(op.responses && Object.keys(op.responses).length);
    }
  }
  assert.ok(ids.size >= 10);
  const refs = JSON.stringify(s).match(/"\$ref":"[^"]+"/g) || [];
  for (const r of refs) {
    const ruta = r.slice(8, -1).replace(/^#\//, '').split('/');
    let o = s; for (const k of ruta) o = o && o[k];
    assert.ok(o, 'referencia rota: ' + r);
  }
  assert.ok(s.components.securitySchemes.agentKey);
});

test('sitemap.xml y robots.txt', () => {
  const x = dist('sitemap.xml');
  assert.match(x, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  const locs = [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.ok(locs.length >= 6 && locs.every(l => l.startsWith(SITE + '/')));
  assert.equal([...x.matchAll(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)].length, locs.length);
  const r = dist('robots.txt');
  assert.match(r, /^User-agent: \*$/m); assert.ok(r.includes(`Sitemap: ${SITE}/sitemap.xml`));
});

test('JSON-LD en la portada: juego, organización con contacto y dirección', () => {
  const html = dist('index.html');
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(m);
  const g = JSON.parse(m[1])['@graph'];
  const tipo = t => g.find(x => [].concat(x['@type']).includes(t));
  const juego = tipo('VideoGame');
  assert.ok(juego && [].concat(juego['@type']).includes('SoftwareApplication') && juego.name && juego.description && juego.url === SITE + '/' && juego.offers);
  const org = tipo('Organization');
  assert.ok(org.contactPoint.email === 'contacto@ejemplo.test' && org.contactPoint.contactType);
  assert.equal(org.address['@type'], 'PostalAddress');
  // los términos de producto también aparecen en la página
  for (const k of ['roguelike de memes', 'agentes de ia', 'api', 'servidor mcp']) assert.ok(texto(html).toLowerCase().includes(k), k);
  assert.match(html, /<title>Corruptópolis · Roguelike de memes/);
  assert.match(html, /href="\/developers"/);
});

test('páginas de confianza y portal de desarrolladores con contenido real', () => {
  for (const f of ['about.html', 'contact.html', 'privacidad.html', 'developers.html']) assert.ok(texto(dist(f)).length >= 500, f);
  assert.ok(dist('contact.html').includes('contacto@ejemplo.test'));
  const v = JSON.parse(readFileSync('vercel.json', 'utf8'));
  for (const [s, d] of [['/privacy', '/privacidad'], ['/docs', '/developers'], ['/api', '/developers']]) assert.ok(v.rewrites.some(r => r.source === s && r.destination === d), s);
  const llms = dist('llms.txt');
  assert.match(llms, /## When to use Corruptópolis/);
  assert.ok(llms.includes(SITE + '/openapi.json') && llms.includes(SITE + '/developers'));
});

test('servidor MCP: página para personas y Markdown por GET; 405 al resto', async () => {
  assert.match(paginaMcp(SITE), /<title>Corruptópolis MCP server/);
  assert.ok(paginaMcp(SITE).includes('corruptopolis_reliquias'));
  assert.match(paginaMcpMd(SITE), /^# Corruptópolis MCP server/);
  const llamar = accept => new Promise(ok => {
    const res = { h: {}, statusCode: 200, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, end(b) { ok({ status: this.statusCode, h: this.h, body: String(b || '') }); } };
    mcpHandler({ method: 'GET', url: '/mcp', headers: { host: 'ejemplo.test', 'x-forwarded-proto': 'https', accept } }, res);
  });
  const h = await llamar('text/html'); assert.equal(h.status, 200); assert.match(h.h['content-type'], /html/); assert.equal(h.h.vary, 'Accept');
  const m = await llamar('text/markdown'); assert.equal(m.status, 200); assert.match(m.h['content-type'], /markdown/);
  const s = await llamar('text/event-stream'); assert.equal(s.status, 405);
});

test('servidor MCP: cada herramienta declara si sólo lee y ninguna destruye', () => {
  const lectura = ['corruptopolis_informe', 'corruptopolis_ranking', 'corruptopolis_perfil', 'corruptopolis_reliquias', 'corruptopolis_autor'];
  assert.equal(TOOLS.length, 10);   // 15 dic 2026: corruptopolis_consultar (decidir con tu humano)
  for (const t of TOOLS) {
    assert.equal(typeof t.annotations?.readOnlyHint, 'boolean', t.name);
    assert.equal(t.annotations.readOnlyHint, lectura.includes(t.name), t.name);
    assert.notEqual(t.annotations.destructiveHint, true, t.name);
    assert.equal(t.annotations.openWorldHint, false, t.name);
  }
  assert.equal(TOOLS.find(t => t.name === 'corruptopolis_accion').annotations.idempotentHint, true);
});

