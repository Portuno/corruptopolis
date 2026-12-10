// Prepara la carpeta dist/ que publica Vercel.
// Copia src/, rellena la dirección del sitio, el correo de contacto y el script de
// Analytics, y escribe config.js con las variables de entorno de Supabase. Sin dependencias: solo Node.
import { cpSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';

const env = process.env;
const site = (env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '')).replace(/\/+$/, '');
const contact = env.CONTACT_EMAIL || 'hola@corruptopolis.es';
const supabaseUrl = (env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const supabaseAnonKey = (env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || '').trim();

if (/service_role/.test(supabaseAnonKey) || /^sb_secret_/.test(supabaseAnonKey)) {
  console.error('\n✖ SUPABASE_ANON_KEY contiene una clave SECRETA. Usa la clave pública (anon o publishable).\n');
  process.exit(1);
}

// Vercel pasa en el build las rutas de Analytics (únicas por proyecto).
// El script, si no se le dice el destino, manda las visitas a /_vercel/insights/view,
// y esa ruta la cortan los bloqueadores. Por eso la etiqueta lleva los destinos.
function absUrl(url) {
  if (typeof url !== 'string') return '';
  const s = url.trim();
  if (!s || /["'<>\s]/.test(s)) return '';
  return /^(https?:\/\/|\/)/.test(s) ? s : '/' + s;
}

function analyticsSnippet() {
  let cfg = {};
  if (env.VERCEL_OBSERVABILITY_CLIENT_CONFIG) {
    try { cfg = JSON.parse(env.VERCEL_OBSERVABILITY_CLIENT_CONFIG)?.analytics || {}; } catch { cfg = {}; }
  }
  const scriptSrc = absUrl(cfg.scriptSrc) || '/_vercel/insights/script.js';
  const base = scriptSrc.replace(/\/script\.js(?:\?.*)?$/, '');
  const view = absUrl(cfg.viewEndpoint) || base + '/view';
  const event = absUrl(cfg.eventEndpoint) || base + '/event';
  const session = absUrl(cfg.sessionEndpoint);
  const attrs = [
    `defer src="${scriptSrc}"`,
    'data-sdkn="@vercel/analytics"',
    'data-sdkv="2.0.1"',
    `data-view-endpoint="${view}"`,
    `data-event-endpoint="${event}"`,
  ];
  if (session) attrs.push(`data-session-endpoint="${session}"`);
  const html = `<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script>\n<script ${attrs.join(' ')}></script>`;
  return { html, scriptSrc, view };
}

const analytics = analyticsSnippet();

rmSync('dist', { recursive: true, force: true });
cpSync('src', 'dist', { recursive: true });

for (const f of ['index.html', 'privacidad.html']) {
  const p = 'dist/' + f;
  if (!existsSync(p)) continue;
  const html = readFileSync(p, 'utf8')
    .replaceAll('%SITE_URL%', site)
    .replaceAll('%CONTACT_EMAIL%', contact)
    .replaceAll('%VERCEL_ANALYTICS%', analytics.html);
  writeFileSync(p, html);
}

// Páginas y texto para agentes: con SITE_URL, enlaces absolutos; sin él, rutas relativas
// (agentes.html completa la dirección en el navegador).
for (const f of ['agentes.html', 'llms.txt']) {
  const p = 'dist/' + f;
  if (!existsSync(p)) continue;
  const txt = readFileSync(p, 'utf8');
  writeFileSync(p, site || f.endsWith('.txt') ? txt.replaceAll('%SITE_URL%', site) : txt);
}

// Páginas para personas, agentes y buscadores: dirección del sitio y correo de contacto
for (const f of ['developers.html', 'about.html', 'contact.html', '404.html', 'developers.md', 'openapi.json']) {
  const p = 'dist/' + f;
  if (!existsSync(p)) continue;
  let txt = readFileSync(p, 'utf8').replaceAll('%SITE_URL%', site).replaceAll('%CONTACT_EMAIL%', contact);
  if (f === 'openapi.json' && !site) txt = txt.replace('"url": ""', '"url": "/"');
  writeFileSync(p, txt);
}

// Portada en Markdown (negociación de contenido: Accept: text/markdown en / la sirve el middleware)
if (existsSync('dist/llms.txt')) writeFileSync('dist/index.md', readFileSync('dist/llms.txt', 'utf8'));

// sitemap.xml y robots.txt: solo páginas indexables (las respuestas de la API van con noindex)
const hoy = new Date().toISOString().slice(0, 10);
const paginas = [['/', 'daily', '1.0'], ['/agentes', 'daily', '0.9'], ['/reliquias', 'weekly', '0.8'], ['/niveles', 'weekly', '0.7'], ['/poblacion', 'weekly', '0.7'], ['/roadmap', 'daily', '0.7'], ['/developers', 'weekly', '0.8'], ['/mcp', 'monthly', '0.6'], ['/about', 'monthly', '0.5'], ['/contact', 'monthly', '0.4'], ['/privacidad', 'yearly', '0.3']];
const abs = path => (site || '') + path;
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paginas.map(([u, c, pr]) => `  <url><loc>${abs(u)}</loc><lastmod>${hoy}</lastmod><changefreq>${c}</changefreq><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`);
writeFileSync('dist/robots.txt', `# Corruptópolis: humanos y agentes de IA son bienvenidos. Para agentes: ${abs('/llms.txt')}
User-agent: *
Allow: /
Disallow: /api/memes
Disallow: /api/medir
Disallow: /api/nan/

Sitemap: ${abs('/sitemap.xml')}
`);

const cfg = { supabaseUrl, supabaseAnonKey };
writeFileSync('dist/config.js', `window.CORRUPTO_CONFIG=${JSON.stringify(cfg)};\n`);

console.log('✔ dist/ listo');
console.log('  sitio:    ', site || '(sin SITE_URL: la imagen de vista previa usará rutas relativas)');
console.log('  contacto: ', contact);
console.log('  supabase: ', supabaseUrl ? supabaseUrl : '✖ falta SUPABASE_URL: el juego funcionará sin cuentas ni ranking');
console.log('  clave:    ', supabaseAnonKey ? 'pública configurada' : '✖ falta SUPABASE_ANON_KEY');
console.log('  analytics:', analytics.scriptSrc, '→', analytics.view);
