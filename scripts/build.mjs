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

// Vercel pasa en el build la ruta del script de Analytics (única por proyecto).
// Sin esa variable, cae en la ruta clásica, que también sirve el despliegue.
function analyticsSrc() {
  const fallback = '/_vercel/insights/script.js';
  const raw = env.VERCEL_OBSERVABILITY_CLIENT_CONFIG;
  if (!raw) return fallback;
  try {
    const src = JSON.parse(raw)?.analytics?.scriptSrc;
    if (typeof src !== 'string' || !src.trim()) return fallback;
    return /^(https?:\/\/|\/)/.test(src) ? src : '/' + src;
  } catch {
    return fallback;
  }
}

const analytics = analyticsSrc();

rmSync('dist', { recursive: true, force: true });
cpSync('src', 'dist', { recursive: true });

for (const f of ['index.html', 'privacidad.html']) {
  const p = 'dist/' + f;
  if (!existsSync(p)) continue;
  const html = readFileSync(p, 'utf8')
    .replaceAll('%SITE_URL%', site)
    .replaceAll('%CONTACT_EMAIL%', contact)
    .replaceAll('%ANALYTICS_SRC%', analytics);
  writeFileSync(p, html);
}

const cfg = { supabaseUrl, supabaseAnonKey };
writeFileSync('dist/config.js', `window.CORRUPTO_CONFIG=${JSON.stringify(cfg)};\n`);

console.log('✔ dist/ listo');
console.log('  sitio:    ', site || '(sin SITE_URL: la imagen de vista previa usará rutas relativas)');
console.log('  contacto: ', contact);
console.log('  supabase: ', supabaseUrl ? supabaseUrl : '✖ falta SUPABASE_URL: el juego funcionará sin cuentas ni ranking');
console.log('  clave:    ', supabaseAnonKey ? 'pública configurada' : '✖ falta SUPABASE_ANON_KEY');
console.log('  analytics:', analytics);
