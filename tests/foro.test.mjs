// Foro dentro del juego (10 dic 2026): una sala mundial y una por bandera.
// Las reglas viven en la base (sql/009_foro.sql, probado aparte contra Postgres); aquí se comprueba
// que la pantalla y la base hablan el mismo idioma: cada código de error tiene su texto, cada clave existe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const json = f => JSON.parse(readFileSync(f, 'utf8'));
const ES = json('src/i18n/es.json'), EN = json('src/i18n/en.json'), AR = json('src/i18n/es-AR.json');
const SQL = readFileSync('sql/009_foro.sql', 'utf8');
const JS = readFileSync('src/foro.js', 'utf8');
const ONLINE = readFileSync('src/online.js', 'utf8');

test('foro: cada error que lanza la base o la pantalla tiene su texto en español, inglés y rioplatense', () => {
  const deBase = [...SQL.matchAll(/raise exception '(foro_[a-z_]+)'/g)].map(m => m[1]);
  const NOMBRES = new Set(['foro_mensajes', 'foro_publicar', 'foro_borrar', 'foro_denunciar', 'foro_denuncias', 'foro_silenciados', 'foro_revision']);   // tablas y funciones, no errores
  const dePantalla = [...(JS + ONLINE).matchAll(/'(foro_[a-z_]+)'/g)].map(m => m[1]).filter(c => !NOMBRES.has(c));
  const codigos = new Set([...deBase, ...dePantalla]);
  assert.ok(deBase.length >= 10, 'la base lanza sus códigos');
  for (const c of codigos) {
    assert.ok(ES['foro.error.' + c], `falta foro.error.${c} en es`);
    assert.ok(EN['foro.error.' + c], `falta foro.error.${c} en en`);
  }
});

test('foro: las claves que usa la pantalla existen y el rioplatense solo cambia lo que ya existe', () => {
  const usadas = new Set([...JS.matchAll(/t\('(foro\.[a-z_.]+)'/g), ...JS.matchAll(/data-i18n="(foro\.[a-z_.]+)"/g)].map(m => m[1]));
  for (const extra of ['foro.sala.pendiente', 'foro.sala.elige', 'foro.seguro', 'foro.borrar', 'foro.denunciar']) usadas.add(extra);
  assert.ok(usadas.size >= 15);
  for (const k of usadas) { assert.ok(k in ES, `falta en es: ${k}`); assert.ok(k in EN, `falta en en: ${k}`); }
  for (const k of Object.keys(AR).filter(k => k.startsWith('foro.'))) assert.ok(k in ES, `es-AR cambia una clave que no existe: ${k}`);
  // voseo en lo que el rioplatense reescribe
  assert.match(AR['foro.placeholder'], /Escribí/); assert.match(AR['foro.error.foro_propio'], /podés/);
});

test('foro: sin texto en español suelto en la pantalla ni en el video', async () => {
  const { auditar } = await import('../scripts/textos-sueltos.mjs');
  assert.deepEqual(auditar('src/foro.js'), []);
  assert.deepEqual(auditar('src/video.js'), []);
});

test('foro: la base solo deja leer lo visible y escribir por las funciones (con cuenta del juego)', () => {
  for (const t of ['foro_mensajes', 'foro_denuncias', 'foro_silenciados']) assert.match(SQL, new RegExp(`alter table public\\.${t}\\s+enable row level security`));
  assert.match(SQL, /for select using \(estado = 'visible'\)/);
  assert.match(SQL, /revoke insert, update, delete on public\.foro_mensajes from anon, authenticated/);
  for (const f of ['foro_publicar\\(text, text, text\\)', 'foro_borrar\\(bigint\\)', 'foro_denunciar\\(bigint, text\\)']) {
    assert.match(SQL, new RegExp(`revoke execute on function public\\.${f} from public, anon`));
    assert.match(SQL, new RegExp(`grant execute on function public\\.${f} to authenticated`));
  }
  assert.match(SQL, /is_anonymous/); assert.match(SQL, /foro_silenciados/); assert.match(SQL, /n >= 3/);
  assert.match(SQL, /revoke all on public\.foro_revision from anon, authenticated/);
});

test('foro: la portada lo carga y la caché lo sirve fresco', () => {
  const html = readFileSync('src/index.html', 'utf8');
  assert.match(html, /<script src="\/bandera-ui\.js"><\/script>\n<script src="\/foro\.js"><\/script>/);
  const v = readFileSync('vercel.json', 'utf8');
  for (const f of ['foro.js', 'video.js', 'caras.js']) assert.ok(v.includes(f), f);
});
