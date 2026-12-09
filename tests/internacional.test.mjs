// Pruebas de la versión internacional, fase I1: banderas (países y diseñadas), idiomas y /api/pais.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import '../src/banderas.js';
import '../src/i18n.js';
import { decidir, paisDeCabeceras, apiExiste } from '../middleware.js';

const B = globalThis.CORRUPTO_BANDERAS;
const I = globalThis.CORRUPTO_I18N;
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const REG = json('src/i18n/idiomas.json');
const ES = json('src/i18n/es.json');
const CATS = readdirSync('src/i18n').filter(f => f.endsWith('.json') && f !== 'idiomas.json' && f !== 'glosario.json').map(f => f.replace(/\.json$/, ''));

function memoria() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), clear: () => m.clear() };
}

// ---------------------------------------------------------------- países
test('países: los 249 de ISO 3166-1 más Kosovo, sin repetir, con nombre y emoji', () => {
  assert.equal(B.ISO.length, 250);
  assert.equal(new Set(B.ISO).size, 250);
  for (const c of B.ISO) {
    assert.match(c, /^[A-Z]{2}$/);
    assert.equal([...B.emoji(c)].length, 2, c);
    for (const l of ['es', 'en', 'ar', 'ja']) assert.notEqual(B.nombre(c, l), c, `${c} sin nombre en ${l}`);
  }
  assert.equal(B.emoji('ar'), '🇦🇷');
  assert.equal(B.emoji('ZZ'), '');
  assert.equal(B.nombre('JP', 'es'), 'Japón');
});

test('países: idioma probable, con las correcciones (Paraguay en español, no guaraní)', () => {
  assert.equal(B.idiomaDe('AR'), 'es');
  assert.equal(B.idiomaDe('PY'), 'es');
  assert.equal(B.idiomaDe('BR'), 'pt');
  assert.equal(B.idiomaDe('JP'), 'ja');
  assert.equal(B.idiomaDe('IN'), 'hi');
  assert.equal(B.idiomaDe('XX'), '');
});

test('países: el buscador ignora tildes y mayúsculas, y entiende nombres en inglés y códigos', () => {
  assert.deepEqual(B.buscar('peru', 'es').map(x => x.codigo), ['PE']);
  assert.deepEqual(B.buscar('germany', 'es').map(x => x.codigo), ['DE']);
  assert.deepEqual(B.buscar('jp', 'es').map(x => x.codigo).includes('JP'), true);
  assert.equal(B.buscar('', 'es').length, 250);
  assert.equal(B.buscar('zzzz', 'es').length, 0);
  const l = B.lista('es').map(x => x.nombre);
  assert.deepEqual(l.slice(0, 3), ['Afganistán', 'Albania', 'Alemania'], 'orden alfabético del idioma');
});

// ---------------------------------------------------------------- banderas diseñadas
const BUENA = { patron: 'franjas-h', colores: ['celeste', 'blanco', 'celeste'], emblema: 'sol', posEmblema: 'centro', colorEmblema: 'oro', nombre: '  República   del Meme ', lema: '¡Por la cuota!' };

test('diseño: una bandera válida se normaliza (espacios, valores por defecto)', () => {
  const v = B.validarDiseno(BUENA);
  assert.equal(v.ok, true, v.errores.join());
  assert.equal(v.diseno.nombre, 'República del Meme');
  assert.equal(v.diseno.v, 1);
  const sinEmblema = B.validarDiseno({ patron: 'liso', colores: ['negro'], nombre: 'Nada' });
  assert.equal(sinEmblema.ok, true);
  assert.equal(sinEmblema.diseno.emblema, 'ninguno');
  assert.equal(sinEmblema.diseno.colorEmblema, 'blanco');
});

test('diseño: lo que no se acepta', () => {
  const err = d => B.validarDiseno(Object.assign({}, BUENA, d)).errores;
  assert.ok(err({ patron: 'esvastica' }).includes('bandera.error.patron'));
  assert.ok(err({ colores: ['rojo'] }).includes('bandera.error.colores'), 'franjas con un solo color');
  assert.ok(err({ colores: ['rojo', 'blanco', 'rojo', 'blanco', 'rojo', 'blanco'] }).includes('bandera.error.colores'), 'seis franjas');
  assert.ok(err({ colores: ['#ff0000', 'blanco'] }).includes('bandera.error.color'), 'colores fuera de la paleta');
  assert.ok(err({ nombre: 'X' }).includes('bandera.error.nombre'));
  assert.ok(err({ nombre: '12345' }).includes('bandera.error.nombre'), 'solo números');
  assert.ok(err({ nombre: 'A'.repeat(33) }).includes('bandera.error.nombre'));
  assert.ok(err({ nombre: '<script>' }).includes('bandera.error.nombre'));
  assert.ok(err({ nombre: 'www.spam.com' }).includes('bandera.error.enlace'));
  assert.ok(err({ lema: 'sígueme en @alguien' }).includes('bandera.error.enlace'));
  assert.ok(err({ lema: 'x'.repeat(49) }).includes('bandera.error.lema'));
  assert.equal(B.validarDiseno(null).ok, false);
});

test('diseño: todos los patrones y emblemas dibujan un SVG limpio', () => {
  for (const patron of Object.keys(B.PATRONES)) {
    const [mn, mx] = B.PATRONES[patron];
    for (let n = mn; n <= mx; n++) for (const emblema of B.EMBLEMAS) for (const posEmblema of B.POSICIONES) {
      const colores = B.PALETA.slice(0, n).map(p => p.id);
      const d = { patron, colores, emblema, posEmblema, colorEmblema: 'oro', nombre: 'Prueba' };
      assert.equal(B.validarDiseno(d).ok, true, `${patron}/${n}/${emblema}`);
      const svg = B.svgDiseno(d, { ancho: 90, titulo: 'A <b> & "c"' });
      assert.match(svg, /^<svg [^>]*viewBox="0 0 300 200"[^>]*>.*<\/svg>$/s);
      assert.doesNotMatch(svg, /undefined|NaN|<b>/, `${patron}/${emblema}`);
      assert.equal((svg.match(/<svg/g) || []).length, 1);
    }
  }
  const a = B.svgDiseno(BUENA), b = B.svgDiseno(BUENA);
  assert.notEqual(a.match(/clipPath id="([^"]+)"/)[1], b.match(/clipPath id="([^"]+)"/)[1], 'ids únicos en la página');
});

test('diseño: la huella es estable y no depende de mayúsculas o tildes del nombre', () => {
  const v = B.validarDiseno(BUENA).diseno;
  assert.equal(B.huella(v), B.huella(B.validarDiseno(Object.assign({}, BUENA, { nombre: 'REPUBLICA DEL MEME' })).diseno));
  assert.notEqual(B.huella(v), B.huella(B.validarDiseno(Object.assign({}, BUENA, { emblema: 'luna' })).diseno));
});

test('diseño al azar: siempre válido en cuanto tiene nombre (2.000 tiradas con semilla)', () => {
  let s = 7; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296);
  for (let i = 0; i < 2000; i++) {
    const d = Object.assign(B.disenoAzar(rnd), { nombre: 'Azar' });
    assert.equal(B.validarDiseno(d).ok, true, JSON.stringify(d));
    assert.notEqual(d.colorEmblema, d.colores[0], 'el emblema se ve sobre el campo');
  }
});

// ---------------------------------------------------------------- elección y detección
test('elegir bandera: país o diseñada, se guarda y se relee; el grupo es el código o el id', () => {
  globalThis.localStorage = memoria();
  assert.equal(B.leer(), null);
  assert.equal(B.guardar({ tipo: 'pais', codigo: 'ar' }).ok, true);
  assert.deepEqual([B.leer().tipo, B.leer().codigo, B.grupoDe(B.leer())], ['pais', 'AR', 'AR']);
  assert.equal(B.guardar({ tipo: 'pais', codigo: 'QQ' }).ok, false);
  assert.equal(B.guardar({ tipo: 'propia', diseno: Object.assign({}, BUENA, { nombre: '' }) }).ok, false);
  const r = B.guardar({ tipo: 'propia', diseno: BUENA });
  assert.equal(r.ok, true);
  const b = B.leer();
  assert.equal(b.tipo, 'propia');
  assert.match(B.grupoDe(b), /^b_local_[0-9a-z]+$/);
  assert.equal(b.pendiente, true, 'sin servidor de grupos queda pendiente');
  globalThis.localStorage.setItem('corruptopolis.bandera', '{roto');
  assert.equal(B.leer(), null, 'un guardado roto no rompe el juego');
  delete globalThis.localStorage;
});

test('detectar: la red manda; si no responde, la pista de zona horaria; si nada, vacío', async () => {
  const ok = pais => async () => ({ ok: true, json: async () => ({ pais, fuente: 'red' }) });
  assert.deepEqual(await B.detectar({ fetch: ok('JP'), pista: 'ES' }), { pais: 'JP', fuente: 'red' });
  assert.deepEqual(await B.detectar({ fetch: ok(''), pista: 'ES' }), { pais: 'ES', fuente: 'zona' });
  assert.deepEqual(await B.detectar({ fetch: async () => { throw new Error('sin red'); }, pista: 'AR' }), { pais: 'AR', fuente: 'zona' });
  assert.deepEqual(await B.detectar({ fetch: ok('ZZ'), pista: '' }), { pais: '', fuente: 'ninguna' });
});

test('/api/pais: el país sale de la cabecera del borde de Vercel; sin IP; desconocido y Tor no cuentan', async () => {
  const h = v => new Headers(v ? { 'x-vercel-ip-country': v } : {});
  assert.equal(paisDeCabeceras(h('ar')), 'AR');
  assert.equal(paisDeCabeceras(h('XX')), '');
  assert.equal(paisDeCabeceras(h('T1')), '');
  assert.equal(paisDeCabeceras(h('ARG')), '');
  assert.equal(paisDeCabeceras(h('')), '');
  assert.equal(apiExiste('/api/pais'), true);
  const r = await decidir(new Request('https://x.test/api/pais', { headers: { 'x-vercel-ip-country': 'UY', 'x-real-ip': '203.0.113.9' } }));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('cache-control'), /no-store/);
  const body = await r.text();
  assert.deepEqual(JSON.parse(body), { pais: 'UY', fuente: 'red' });
  assert.doesNotMatch(body, /203\.0\.113\.9/, 'la IP no sale nunca');
  const nada = await decidir(new Request('https://x.test/api/pais'));
  assert.deepEqual(await nada.json(), { pais: '', fuente: 'ninguna' });
});

// ---------------------------------------------------------------- idiomas
test('registro: la ola de Babel son 72 idiomas sin repetir, más variantes; cada catálogo publicado existe', () => {
  const base = REG.idiomas.filter(x => !x.variante_de);
  assert.equal(base.length, 72);
  assert.equal(REG.babel, 72);
  const codigos = REG.idiomas.map(x => x.codigo);
  assert.equal(new Set(codigos).size, codigos.length);
  for (const x of REG.idiomas) {
    assert.ok([0, 1, 2].includes(x.nivel), x.codigo);
    assert.ok(['listo', 'pendiente'].includes(x.estado), x.codigo);
    assert.equal(I.canon(x.codigo) !== '', true, `${x.codigo} es BCP 47`);
    assert.equal(x.estado === 'listo', CATS.includes(x.codigo), `${x.codigo}: estado y archivo coinciden`);
    assert.notEqual(I.nombreIdioma(x.codigo), x.codigo, `${x.codigo} tiene nombre propio`);
  }
  for (const c of CATS) assert.ok(codigos.includes(c), `${c}.json está en el registro`);
  assert.equal(REG.idiomas.find(x => x.codigo === 'es').nivel, 0);
});

const marcas = s => (String(s).match(/\{\w+\}/g) || []).sort().join(',');
test('catálogos: solo claves del español (el inglés, todas), mismos marcadores {x} y plurales completos', () => {
  const claves = Object.keys(ES).filter(k => k[0] !== '_');
  for (const c of CATS.filter(c => c !== 'es')) {
    const cat = json(`src/i18n/${c}.json`);
    const k = Object.keys(cat).filter(x => x[0] !== '_');
    for (const x of k) assert.ok(claves.includes(x), `${c}: ${x} no existe en es`);
    // Lo que falta en un idioma sale en inglés (y si no, en español): el inglés tiene que estar completo
    if (c === 'en') assert.deepEqual(k.slice().sort(), claves.slice().sort(), 'en.json cubre todas las claves');
    if (cat._meta && cat._meta.cobertura && !cat._meta.variante_de) assert.equal(cat._meta.cobertura, `${k.length}/${claves.length}`, `${c}: cobertura al día`);
    const cats = new Intl.PluralRules(c).resolvedOptions().pluralCategories;
    for (const x of k) {
      const v = cat[x], o = ES[x];
      if (typeof o === 'object') {
        assert.equal(typeof v, 'object', `${c}:${x} debe ser plural`);
        for (const cat2 of cats) assert.ok(v[cat2] != null || v.other != null, `${c}:${x} sin «${cat2}»`);
        assert.ok(v.other != null, `${c}:${x} sin «other»`);
        for (const f of Object.values(v)) for (const m of String(f).match(/\{\w+\}/g) || []) assert.ok(marcas(o.other).includes(m), `${c}:${x} marcador extra ${m}`);
      } else {
        assert.equal(typeof v, 'string', `${c}:${x}`);
        assert.equal(marcas(v), marcas(o), `${c}:${x} marcadores`);
        assert.ok(v.trim().length > 0, `${c}:${x} vacío`);
      }
    }
  }
});

test('idioma: elegido > navegador > país (con su variante) > inglés > español', () => {
  I.fijarRegistro(REG);
  assert.deepEqual(I.resolver({ elegido: 'ja', navegador: ['es-ES'] }), { idioma: 'ja', motivo: 'elegido' });
  assert.deepEqual(I.resolver({ navegador: ['ko-KR', 'fr-CA'] }), { idioma: 'fr-CA', motivo: 'navegador' }, 'coreano todavía no: sigue al siguiente');
  assert.deepEqual(I.resolver({ navegador: ['xx'], pais: 'AR' }), { idioma: 'es-AR', motivo: 'país' });
  assert.deepEqual(I.resolver({ navegador: ['sw'], pais: 'KE' }), { idioma: 'en', motivo: 'respaldo' });
  assert.deepEqual(I.resolver({}), { idioma: 'en', motivo: 'respaldo' });
  assert.equal(I.catalogoDe('zh-TW'), 'zh-Hant');
  assert.equal(I.catalogoDe('zh-CN'), 'zh-Hans');
  assert.equal(I.catalogoDe('no'), 'nb');
  assert.deepEqual(I.cadenaDe('es-AR'), ['es-AR', 'es']);
  assert.deepEqual(I.cadenaDe('ja'), ['ja', 'en', 'es']);
  assert.equal(I.direccion('ar'), 'rtl');
  assert.equal(I.direccion('he-IL'), 'rtl');
  assert.equal(I.direccion('ja'), 'ltr');
});

test('textos: variantes, respaldo, plurales y números en cada idioma', async () => {
  for (const c of CATS) I.registrar(c, json(`src/i18n/${c}.json`));
  const sin = { fetch: async () => ({ ok: false }) };
  await I.fijar('es-AR', sin);
  assert.equal(I.t('bandera.chip.juegas_por'), 'Jugás por', 'la variante pisa');
  assert.equal(I.t('bandera.cerrar'), 'Cerrar', 'y hereda lo demás');
  assert.equal(I.t('bandera.paises_total', { n: 1 }), '1 país');
  assert.equal(I.t('bandera.paises_total', { n: 250 }), '250 países');
  assert.equal(I.t('no.existe'), 'no.existe');
  await I.fijar('en', sin);
  assert.equal(I.t('bandera.jugar_por', { pais: 'Japan' }), 'Play for Japan');
  assert.equal(I.t('bandera.paises_total', { n: 1250 }), '1,250 countries');
  await I.fijar('ar', sin);
  assert.equal(I.t('bandera.paises_total', { n: 2 }), 'بلدان');
  await I.fijar('ko', sin);
  assert.equal(I.actual, 'en', 'sin catálogo coreano, plurales y números del inglés que se ve');
  assert.equal(I.t('bandera.paises_total', { n: 1 }), '1 country');
});

// ---------------------------------------------------------------- traductor (scripts/traducir.mjs)
test('traductor: valida marcadores, plurales, nombres intocables y respuestas envueltas', async () => {
  const { validar, extraerJson, traducirIdioma } = await import('../scripts/traducir.mjs');
  const G = json('src/i18n/glosario.json');
  const nt = { idioma: 'en', noTraducir: G.no_traducir };
  assert.equal(validar('Jugar por {pais}', 'Play for {pais}', nt), '');
  assert.match(validar('Jugar por {pais}', 'Play for {country}', nt), /marcadores/);
  assert.match(validar('Corruptópolis internacional', 'Corruptopolis International', nt), /Corruptópolis/);
  assert.match(validar('Hola', '<b>Hi</b>', nt), /HTML/);
  assert.equal(validar({ one: '{n} país', other: '{n} países' }, { one: '{n} country', other: '{n} countries' }, nt), '');
  assert.match(validar({ one: '{n} país', other: '{n} países' }, { other: '{n} بلد' }, { idioma: 'ar' }), /falta la forma/);
  assert.match(validar({ one: '{n} país', other: '{n} países' }, '{n} countries', nt), /plural/);
  assert.deepEqual(extraerJson('```json\n{"a":"b"}\n```'), { a: 'b' });
  // Todos los catálogos hechos (a mano o por IA) pasan el mismo control que el traductor
  for (const c of CATS.filter(c => c !== 'es')) {
    const cat = json(`src/i18n/${c}.json`);
    for (const k of Object.keys(cat).filter(k => k[0] !== '_')) assert.equal(validar(ES[k], cat[k], { idioma: c, noTraducir: G.no_traducir }), '', `${c}:${k}`);
  }
  // El circuito entero, sin red: un idioma nuevo sale completo; uno ya hecho no se retraduce
  const sim = await traducirIdioma('ko', { fuente: ES, glosario: G, simular: true, log: () => {} });
  assert.equal(sim.hechas, sim.total);
  assert.equal(Object.keys(sim.fallos).length, 0);
  assert.match(sim.salida['bandera.cerrar'], /⟦ko⟧/);
  const hecho = await traducirIdioma('en', { fuente: ES, glosario: G, simular: true, log: () => {} });
  assert.equal(hecho.salida['bandera.cerrar'], 'Close', 'lo traducido y vigente se conserva');
});

// ---------------------------------------------------------------- fase I2.1: las pantallas de index.html
test('pantallas: cada clave que usa index.html existe en español e inglés', () => {
  const html = readFileSync('src/index.html', 'utf8');
  const EN = json('src/i18n/en.json');
  const usadas = new Set([
    ...[...html.matchAll(/tt\(\s*'([a-z0-9_.\-]+)'/g)].map(m => m[1]),
    ...[...html.matchAll(/tt\([^()]*?\?'(ui\.[a-z0-9_.\-]+)':'(ui\.[a-z0-9_.\-]+)'/g)].flatMap(m => [m[1], m[2]]),
    ...[...html.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)].map(m => m[1]),
    ...[...html.matchAll(/data-i18n-attr="([^"]+)"/g)].flatMap(m => m[1].split(';').map(p => p.split(':')[1])),
  ]);
  assert.ok(usadas.size > 400, `se usan ${usadas.size} claves`);
  for (const k of usadas) { assert.ok(k in ES, `falta en es.json: ${k}`); assert.ok(k in EN, `falta en en.json: ${k}`); }
});

test('pantallas: no queda texto en español suelto en index.html (salvo el río del paquete, fase I2.4)', async () => {
  const { auditar } = await import('../scripts/textos-sueltos.mjs');
  const sueltos = auditar('src/index.html').filter(h => !/RÍO APRENDIZ/.test(h.texto));
  assert.deepEqual(sueltos, []);
});

test('pantallas: los textos con HTML traducidos traen las mismas etiquetas que el español', () => {
  for (const c of CATS.filter(c => c !== 'es')) {
    const cat = json(`src/i18n/${c}.json`);
    for (const [k, v] of Object.entries(cat)) if (k[0] !== '_' && typeof v === 'string' && /</.test(ES[k] || '')) assert.equal(I.etiquetas(v), I.etiquetas(ES[k]), `${c}:${k}`);
  }
});

// ---------------------------------------------------------------- fase I2.2: Galturn y la formación
const GUIA = ['src/formacion.js', 'src/galturn.js'];
test('guía: cada clave de Galturn y la formación existe en español e inglés (también las que se arman al vuelo)', () => {
  const EN = json('src/i18n/en.json');
  const usadas = new Set();
  for (const f of GUIA) {
    const js = readFileSync(f, 'utf8');
    // toda clave aparece escrita entera entre comillas (en tt() o en un ternario dentro de tt())
    for (const m of js.matchAll(/'((?:gal|form|ui)\.[a-z0-9_.\-]*[a-z0-9_\-])'/g)) usadas.add(m[1]);
  }
  // claves armadas al vuelo: Galturn (cuántas versiones hay de cada momento), finales de nivel, etiquetas y niveles
  const gal = readFileSync('src/galturn.js', 'utf8');
  const GAL = Function(`return ${gal.match(/const GAL = (\{[^}]+\})/)[1]}`)();
  for (const [k, n] of Object.entries(GAL)) for (let i = 1; i <= n; i++) usadas.add(n > 1 ? `gal.${k}.${i}` : `gal.${k}`);
  ['limpia', 'sucia', 'veto', 'cuota', 'urnas', 'purpura'].forEach(k => usadas.add('gal.fin.' + k));
  [1, 2, 3].forEach(n => { usadas.add(`gal.nivel.${n}`); usadas.add(`form.pick.${n}`); });
  const form = readFileSync('src/formacion.js', 'utf8');
  const END = Function(`return ${form.match(/const LV_END = (\{[^;]+\});/)[1]}`)();
  for (const [n, e] of Object.entries(END)) { for (let i = 1; i <= e.learn; i++) usadas.add(`form.fin.${n}.learn.${i}`); for (let i = 1; i <= e.opens; i++) usadas.add(`form.fin.${n}.open.${i}`); }
  ['sel', 'place', 'launch', 'event', 'reward'].forEach(k => usadas.add('form.tag.' + k));
  for (const k of [...usadas]) if (k.endsWith('.')) usadas.delete(k); // prefijos de las claves armadas al vuelo
  assert.ok(usadas.size > 140, `se usan ${usadas.size} claves`);
  for (const k of usadas) { assert.ok(k in ES, `falta en es.json: ${k}`); assert.ok(k in EN, `falta en en.json: ${k}`); }
  // y ninguna clave gal.* o form.* sobra
  for (const k of Object.keys(ES).filter(k => /^(gal|form)\./.test(k))) assert.ok(usadas.has(k), `clave sin uso: ${k}`);
});

test('guía: no queda texto en español suelto en Galturn ni en la formación', async () => {
  const { auditar } = await import('../scripts/textos-sueltos.mjs');
  // lo que el auditor confunde con texto: el nombre propio, clases CSS y una consulta de medios
  const ruido = /^(JOAQUÍN K\. GALTURN|coach gal( vn free)?|\(prefers-reduced-motion: reduce\)|form\.fin\. \. \.)$/;
  for (const f of GUIA) assert.deepEqual(auditar(f).filter(h => !ruido.test(h.texto.trim())), [], f);
});

test('guía: los nombres de memes y distritos salen del paquete, no del guion', () => {
  const form = readFileSync('src/formacion.js', 'utf8');
  for (const nombre of ['Cabildo', 'Universidad', 'La Casta', 'Cara de Troll']) assert.ok(!form.includes(nombre), `«${nombre}» escrito en la guía`);
  for (const k of Object.keys(ES).filter(k => /^(gal|form)\./.test(k))) assert.ok(!/Cabildo|Universidad|La Casta|Cara de Troll/.test(JSON.stringify(ES[k])), k);
});

test('Galturn: escribe y habla en el idioma del jugador; la voz dice frases del juego en cualquier idioma', async () => {
  const N = await import('../api/_lib/nan.js');
  const EN = json('src/i18n/en.json');
  assert.equal(N.personaEn('es'), N.PERSONA);
  assert.equal(N.personaEn('<script>'), N.PERSONA);
  assert.equal(N.personaEn('xx-YY'), N.PERSONA);
  assert.match(N.personaEn('es-AR'), /voseas/);
  assert.match(N.personaEn('en'), /inglés \(en\)/);
  assert.match(N.personaEn('ja'), /japonés/);
  // la voz solo dice frases del juego: las de la guía en español y en inglés valen; una cualquiera, no
  assert.ok(N.delJuego(ES['gal.inicio.3']), 'frase de Galturn en español');
  assert.ok(N.delJuego(EN['gal.inicio.3']), 'frase de Galturn en inglés');
  assert.ok(N.delJuego(ES['form.n1.m2.odio'].replace(/<[^>]+>/g, '')), 'frase de la guía');
  assert.ok(!N.delJuego('Compra criptomonedas hoy mismo con descuento'), 'frase ajena al juego');
  // hay voz donde el registro dice que la hay, y en ningún otro idioma
  const conVoz = new Set(REG.idiomas.filter(x => x.voz).map(x => x.codigo.split('-')[0]));
  assert.deepEqual([...conVoz].sort(), ['es', ...Object.keys(N.VOCES)].sort());
  const cliente = readFileSync('src/nan.js', 'utf8').match(/const VOCES = new Set\((\[[^\]]+\])\)/)[1];
  assert.deepEqual(JSON.parse(cliente.replace(/'/g, '"')).sort(), [...conVoz].sort(), 'el navegador pide voz en los mismos idiomas');
});

test('voz de Galturn: apagada salvo NAN_VOZ=1 (el estado lo dice y el audio no se genera)', async () => {
  const llamar = async (mod, url) => {
    const { default: h } = await import(mod);
    const res = { statusCode: 0, cab: {}, cuerpo: '', setHeader(k, v) { this.cab[k] = v; }, end(b) { this.cuerpo = String(b || ''); } };
    await h({ method: 'GET', url, headers: {}, socket: {} }, res);
    return { status: res.statusCode, json: res.cuerpo ? JSON.parse(res.cuerpo) : null };
  };
  const antes = { k: process.env.NAN_API_KEY, v: process.env.NAN_VOZ };
  try {
    process.env.NAN_API_KEY = 'clave-de-prueba'; delete process.env.NAN_VOZ;
    assert.deepEqual((await llamar('../api/nan/estado.js', '/api/nan/estado')).json, { voz: false, texto: true });
    const v = await llamar('../api/nan/voz.js', '/api/nan/voz?t=Hola');
    assert.equal(v.status, 503); assert.equal(v.json.error, 'voz apagada');
    process.env.NAN_VOZ = '1';
    assert.deepEqual((await llamar('../api/nan/estado.js', '/api/nan/estado')).json, { voz: true, texto: true });
  } finally {
    if (antes.k == null) delete process.env.NAN_API_KEY; else process.env.NAN_API_KEY = antes.k;
    if (antes.v == null) delete process.env.NAN_VOZ; else process.env.NAN_VOZ = antes.v;
  }
});

// ---------------------------------------------------------------- fase I2.3: el motor
test('motor: sus textos salen de los catálogos (español e inglés) y no queda texto suelto', async () => {
  const EN = json('src/i18n/en.json');
  const js = readFileSync('src/motor.js', 'utf8');
  const usadas = new Set([...js.matchAll(/'(motor\.[a-z0-9_.]*[a-z0-9_])'/g)].map(m => m[1]));
  for (const p of ['al_borde', 'te_odian', 'te_quieren', 'te_conocen', 'te_ignoran', 'te_toleran']) usadas.add('motor.rep.' + p);
  for (const p of ['por_ver', 'certera', 'justa', 'al_limite', 'temeraria', 'atrevida', 'prudente', 'arraigada', 'conocida', 'de_paso']) usadas.add('motor.atr.' + p);
  assert.ok(usadas.size > 90, `se usan ${usadas.size} claves`);
  for (const k of usadas) { assert.ok(k in ES, `falta en es.json: ${k}`); assert.ok(k in EN, `falta en en.json: ${k}`); }
  for (const k of Object.keys(ES).filter(k => k.startsWith('motor.'))) assert.ok(usadas.has(k), `clave sin uso: ${k}`);
  const { auditar } = await import('../scripts/textos-sueltos.mjs');
  assert.deepEqual(auditar('src/motor.js'), []);
  // el lore de España ya no vive en el motor
  const codigo = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const s of ['Cabildo', 'Telecirco', 'El Paíz', 'estibadores']) assert.ok(!codigo.includes(s), `«${s}» sigue en el código del motor`);
});

test('motor en el servidor: los agentes siguen leyendo en español', async () => {
  const { motor } = await import('../api/_lib/motor.js');
  const m = motor(); m.mNewRun('IDIOMA', 0); m.mStartRun(0); m.mStartMonth();
  assert.equal(m.mPlaceError(99, 0), 'Esa carta no está en tu mano.');
  assert.match(m.G.ticker.join(' '), /LEAK en /);
  assert.ok(!m.G.ticker.join(' ').includes('motor.'), 'ninguna clave sin traducir');
});

// ---------------------------------------------------------------- fase I2.5: cuentas y corpus de memes
test('cuentas y memes: sus textos salen de los catálogos y no queda texto suelto en el juego (salvo el río del paquete)', async () => {
  const EN = json('src/i18n/en.json');
  for (const f of ['src/online.js', 'src/memes.js']) {
    const js = readFileSync(f, 'utf8');
    const usadas = [...js.matchAll(/T\(\s*'((?:net|memes|ui)\.[a-z0-9_.\-]*[a-z0-9_\-])'/g), ...js.matchAll(/T\([^()'`]*\?\s*'((?:net|memes)\.[a-z0-9_.]+)'\s*:\s*'((?:net|memes)\.[a-z0-9_.]+)'/g)].flatMap(m => m.slice(1).filter(Boolean));
    assert.ok(usadas.length > 15, f);
    for (const k of usadas) { assert.ok(k in ES, `falta en es.json: ${k}`); assert.ok(k in EN, `falta en en.json: ${k}`); }
  }
  const { auditar } = await import('../scripts/textos-sueltos.mjs');
  const quedan = ['src/index.html', 'src/formacion.js', 'src/galturn.js', 'src/online.js', 'src/memes.js', 'src/motor.js', 'src/bandera-ui.js'].flatMap(f => auditar(f).map(h => `${f}:${h.linea} ${h.texto}`));
  assert.deepEqual(quedan.filter(x => !/RÍO APRENDIZ/.test(x)), []);
});

// ---------------------------------------------------------------- paquetes por nación (9 dic 2026)
test('paquetes: España → hispano, español → rioplatense, el resto → yankee (y lo que no está listo cae en el hispano)', () => {
  const src = readFileSync('src/packs/index.js', 'utf8');
  const correr = ({ tz, langs, ls = {}, search = '' }) => {
    const win = {};
    const ctx = {
      window: win, location: { search }, URLSearchParams,
      localStorage: { getItem: k => (k in ls ? ls[k] : null) },
      navigator: { languages: langs, language: langs[0] },
      Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: tz }) }) },
    };
    Function(...Object.keys(ctx), src)(...Object.values(ctx));
    return win.CORRUPTO_LOCALE;
  };
  const casos = [
    [{ tz: 'Europe/Madrid', langs: ['es-ES'] }, 'es-ES', 'España'],
    [{ tz: 'Europe/Madrid', langs: ['en-GB'] }, 'es-ES', 'España'],
    [{ tz: 'America/Mexico_City', langs: ['es-MX'] }, 'es-AR', 'habla español'],
    [{ tz: 'America/Argentina/Buenos_Aires', langs: ['es-AR'] }, 'es-AR', 'habla español'],
    [{ tz: 'Europe/Berlin', langs: ['es'] }, 'es-AR', 'habla español'],
    [{ tz: 'America/New_York', langs: ['en-US'] }, 'en-US', 'resto del mundo'],
    [{ tz: 'Asia/Tokyo', langs: ['ja'] }, 'en-US', 'resto del mundo'],
    // la bandera manda sobre la zona horaria; el idioma elegido, sobre el del navegador
    [{ tz: 'America/Bogota', langs: ['es-CO'], ls: { 'corruptopolis.bandera': '{"tipo":"pais","codigo":"ES"}' } }, 'es-ES', 'España'],
    [{ tz: 'Europe/Paris', langs: ['fr-FR'], ls: { 'corruptopolis.idioma': 'es' } }, 'es-AR', 'habla español'],
    // a mano
    [{ tz: 'Europe/Madrid', langs: ['es-ES'], search: '?pack=en-US' }, 'en-US', 'elegido'],
  ];
  const listos = Object.fromEntries((correr({ tz: 'UTC', langs: ['en'] }) && Function('window', src.replace(/^[\s\S]*?const PACKS = /, 'return ').replace(/;\s*const RESPALDO[\s\S]*$/, ''))()).map(p => [p.id, p.listo]));
  for (const [c, objetivo, motivo] of casos) {
    const L = correr(c);
    assert.equal(L.objetivo, objetivo, JSON.stringify(c));
    assert.equal(L.motivo, motivo, JSON.stringify(c));
    assert.equal(L.pack, listos[objetivo] ? objetivo : 'es-ES', 'si no está listo, el hispano');
  }
  const html = readFileSync('src/index.html', 'utf8');
  assert.ok(!html.includes('<script src="/packs/es-ES/'), 'el paquete ya no va fijo');
  assert.match(html, /document\.write\('<script src="\/packs\/'\+p\+'\/datos\.js">/);
  assert.match(html, /variante:\(window\.CORRUPTO_LOCALE&&CORRUPTO_LOCALE\.objetivo==='es-AR'\)\?'es-AR'/);
});
