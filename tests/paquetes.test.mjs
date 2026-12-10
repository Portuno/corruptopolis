// Paquetes por nación (9 dic 2026): cada paquete viste las mismas cartas con otro acento.
// Mismo id, familia, números y modo; mismas listas con el mismo largo (el azar se consume igual),
// así una semilla o el reto diario dan la misma partida en Madrid, Buenos Aires o Nueva York.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { motorDe } from '../api/_lib/motor.js';
import { elegirJugada } from '../scripts/partida.mjs';

const BASE = 'es-ES';
const listos = () => {
  const src = readFileSync('src/packs/index.js', 'utf8');
  return Function('window', src.replace(/^[\s\S]*?const PACKS = /, 'return ').replace(/;\s*const RESPALDO[\s\S]*$/, ''))().filter(p => p.listo).map(p => p.id);
};
const NOMBRES = ['PACK', 'D', 'ADJ', 'POLY', 'LIN', 'PUEBLO', 'MODO_ES', 'MODO_D', 'POOL', 'EVO', 'ADV', 'TRAITS', 'FLAWS', 'FIRST', 'LAST', 'PARTY', 'BIO_A', 'BIO_B', 'BIO_C', 'SLOGAN', 'BOSSES', 'DIARIOS', 'REACT', 'MONTHS', 'GROUP', 'WHO', 'EVENTS', 'APOLOGY', 'ELEC_LINES', 'STARTERS', 'A09', 'HERIDAS', 'QUESTS', 'FAVORES', 'PACK_TXT', 'evText', 'CAP', 'VERBO_ART', 'MEME_IMG', 'memeArt', 'capText', 'PAPER'];
function cargar(pack) {
  const c = { glyph: () => '<g/>', LC: Array(6).fill('#fff'), esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') };
  vm.createContext(c);
  vm.runInContext(readFileSync(`src/packs/${pack}/datos.js`, 'utf8') + '\n;' + readFileSync(`src/packs/${pack}/arte.js`, 'utf8') +
    `\n;this.X={${NOMBRES.join(',')}}`, c);
  return c.X;
}
const mec = r => [r[0], r[2], r[3], r[4], r[5], r[6] === 'global', r[7]];
// cada paquete vive en su propio contexto: se comparan como JSON para no comparar prototipos de otro reino
const J = x => JSON.parse(JSON.stringify(x, (k, v) => (v instanceof Object && v.constructor && v.constructor.name === 'Set' ? [...v] : v)));
const igual = (a, b, msg) => assert.deepEqual(J(a), J(b), msg);

test('paquetes: hay más de uno listo y cada uno define todo lo que lee el motor', () => {
  const ids = listos();
  assert.ok(ids.includes('es-ES') && ids.includes('es-AR'), ids.join());
  for (const id of ids) {
    const P = cargar(id);
    for (const n of NOMBRES) assert.ok(P[n] !== undefined, `${id}: falta ${n}`);
    assert.equal(P.PACK.id, id);
    assert.ok(P.PACK.rio && P.PACK.local, `${id}: río y territorio propio`);
    assert.ok(P.POOL.some(r => r[6] === P.PACK.local), `${id}: hay memes de acá`);
  }
});

test('paquetes: la mecánica es la misma que en el hispano (cartas, evoluciones, asesores, eventos, misiones)', () => {
  const E = cargar(BASE);
  for (const id of listos().filter(x => x !== BASE)) {
    const P = cargar(id);
    igual(P.POOL.map(mec), E.POOL.map(mec), `${id}: POOL`);
    igual(P.EVO.map(e => [e.a, e.b, ...mec(e.c)]), E.EVO.map(e => [e.a, e.b, ...mec(e.c)]), `${id}: EVO`);
    for (const [k, campos] of Object.entries({ ADV: ['id'], TRAITS: ['id'], FLAWS: ['id'], EVENTS: ['id', 'w'], BOSSES: ['id', 'face'] }))
      igual(P[k].map(x => campos.map(c => x[c])), E[k].map(x => campos.map(c => x[c])), `${id}: ${k}`);
    igual(P.D.map(d => d.key), E.D.map(d => d.key), `${id}: distritos`);
    for (const k of ['ADJ', 'POLY', 'APOLOGY']) igual(P[k], E[k], `${id}: ${k}`);
    for (const k of ['LIN', 'PUEBLO', 'MONTHS', 'D']) assert.equal(P[k].length, E[k].length, `${id}: largo de ${k}`);
    igual([...P.STARTERS], [...E.STARTERS], `${id}: mazo inicial`);
    igual(P.QUESTS.map(q => [q.id, q.d, q.desde, q.pasos.map(p => p.plazo)]), E.QUESTS.map(q => [q.id, q.d, q.desde, q.pasos.map(p => p.plazo)]), `${id}: misiones`);
    igual(Object.entries(P.HERIDAS).map(([k, v]) => [k, !!v.sabe]), Object.entries(E.HERIDAS).map(([k, v]) => [k, !!v.sabe]), `${id}: heridas`);
    for (const k of ['FAVORES', 'PACK_TXT']) igual(Object.keys(P[k]), Object.keys(E[k]), `${id}: ${k}`);
    // el largo de cada lista importa: elegir o barajar consume el azar según cuántas cosas hay
    for (const k of ['MODO_ES', 'MODO_D', 'FIRST', 'LAST', 'PARTY', 'BIO_A', 'BIO_B', 'BIO_C', 'SLOGAN', 'DIARIOS', 'GROUP', 'WHO', 'ELEC_LINES', 'A09'])
      assert.equal(P[k].length, E[k].length, `${id}: largo de ${k}`);
    igual(P.REACT.map(r => r.length), E.REACT.map(r => r.length), `${id}: largo de REACT`);
    for (const b of P.BOSSES) assert.equal(b.taunts.length, E.BOSSES.find(x => x.id === b.id).taunts.length, `${id}: frases de ${b.id}`);
  }
});

test('paquetes: cada carta tiene dibujo y pie, sin huecos', () => {
  for (const id of listos()) {
    const P = cargar(id);
    for (const r of [...P.POOL, ...P.EVO.map(e => e.c)]) {
      const svg = P.memeArt({ id: r[0], lin: r[2] }) + P.capText((P.CAP[r[0]] || [''])[0], 20);
      assert.ok(typeof svg === 'string' && svg.length > 20, `${id}: ${r[0]} sin dibujo`);
      assert.doesNotMatch(svg, /undefined|NaN|\$\{/, `${id}: ${r[0]}`);
      assert.ok(Array.isArray(P.CAP[r[0]]), `${id}: ${r[0]} sin pie`);
    }
  }
});

test('rioplatense: habla de vos y no se le escapa España', () => {
  const txt = readFileSync('src/packs/es-AR/datos.js', 'utf8') + readFileSync('src/packs/es-AR/arte.js', 'utf8').replace(/function memeArtBase[\s\S]*?\n}\n/, '');
  const P = cargar('es-AR');
  const visibles = JSON.stringify([P.POOL.map(r => [r[1], r[8]]), P.EVO.map(e => [e.c[1], e.c[8]]), P.ADV, P.TRAITS, P.FLAWS, P.BOSSES, P.EVENTS, P.QUESTS, P.A09, P.ELEC_LINES, P.REACT, P.CAP, P.VERBO_ART, P.MODO_D, P.PACK_TXT, P.BIO_A, P.BIO_B, P.BIO_C, P.SLOGAN, P.D]);
  // \b no sirve con tildes ni eñes: se mira que no haya letras alrededor
  const palabra = w => new RegExp(`(?<!\\p{L})(${w})(?!\\p{L})`, 'iu');
  for (const re of [/€/, palabra('vosotros|os|tú|puedes|tienes|juegas|quieres|sabes|vienes|móvil|bulos?|cuñao'), /Andorrill/i, /Telecirco/, /piso turístico/i])
    assert.doesNotMatch(visibles, re, String(re));
  for (const re of [/\b(podés|tenés|jugás|venís)\b/, /Trucho/, /Dársena/, /RÍO DE LA PLATITA/]) assert.match(txt, re, String(re));
});

test('paquetes: la misma semilla da la misma partida con cualquier acento', () => {
  const jugar = (pack, semilla) => {
    const m = motorDe(pack); const traza = [];
    m.mNewRun(semilla, 0); m.G.agent = true; m.mStartRun(0); m.mStartMonth();
    traza.push(['ciudad', m.G.boss.id, m.G.cands.map(c => [c.trait.id, c.flaw.id, c.home]), m.G.odio.slice()]);
    for (let k = 0; k < 13; k++) {
      traza.push(['mano', m.G.hand.map(c => c.id), m.G.leak && m.G.leak.d, m.quota()]);
      if (m.G.qq) { const ev = m.mOpenEvent(m.G.qq[0]); if (ev) { traza.push(['evento', ev.id]); m.mAnswerEvent(!m.APOLOGY[ev.id]); } }
      const j = elegirJugada(m, 'equilibrada'); if (!j) break;
      for (const x of j.sel) m.mPlace(x.i, x.d);
      const R = m.mScore(), ap = m.mApply(R);
      traza.push(['mes', m.G.month, Math.round(R.T), m.G.odio.slice()]);
      let out = m.mOutcome(R.T, R.q, ap.vetoF);
      if (out === 'elec') { m.G.elec = m.electionData(R.T, R.q); out = m.G.elec.win ? 'win' : 'cuota'; }
      if (out !== 'next') { traza.push(['fin', out]); break; }
      traza.push(['ofertas', m.mOffers().map(o => o.id || (o.card && o.card.id) || o.kind)]);
      m.mTakeOffer(0); m.mNextMonth();
    }
    return traza;
  };
  for (const id of listos().filter(x => x !== BASE))
    for (const s of ['RIO1', 'RIO2', 'BONDI', 'MATE', 'DIA-2032']) igual(jugar(id, s), jugar(BASE, s), `${id} · ${s}`);
});

test('navegador: ningún archivo pisa una función global de otro (el tx del motor borraba los textos de los dibujos)', () => {
  const html = readFileSync('src/index.html', 'utf8');
  const srcs = [...html.matchAll(/<script src="\/([^"]+\.js)"/g)].map(m => m[1]).filter(f => !f.startsWith('config'));
  const archivos = [...srcs.map(f => 'src/' + f), ...listos().flatMap(p => [`src/packs/${p}/datos.js`, `src/packs/${p}/arte.js`])];
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  for (const pack of listos()) {
    const visto = {};
    for (const f of [...archivos.filter(f => !f.includes('/packs/') || f.includes(`/packs/${pack}/`)), 'index.html']) {
      const src = f === 'index.html' ? inline : readFileSync(f, 'utf8');
      for (const m of src.matchAll(/^(?:async )?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)) {
        assert.ok(!visto[m[1]], `${pack}: «${m[1]}» está en ${visto[m[1]]} y en ${f}`);
        visto[m[1]] = f;
      }
    }
  }
});

test('yankee: todo en inglés, sin una palabra de español', () => {
  const P = cargar('en-US');
  const visibles = JSON.stringify([P.POOL.map(r => [r[1], r[8]]), P.EVO.map(e => [e.c[1], e.c[8]]), P.ADV, P.TRAITS, P.FLAWS, P.BOSSES, P.EVENTS, P.QUESTS, P.A09, P.ELEC_LINES, P.REACT, P.CAP, P.VERBO_ART, P.MODO_D, P.MODO_ES, P.LIN, P.PUEBLO, P.MONTHS, P.PACK_TXT, P.BIO_A, P.BIO_B, P.BIO_C, P.SLOGAN, P.D, P.GROUP, P.WHO, P.DIARIOS, P.PARTY, P.HERIDAS, P.FAVORES, P.FIRST, P.LAST]).replace(/Corruptópolis|Entrée/g, '');
  assert.doesNotMatch(visibles, /[áéíóúñ¿¡ºª€]/);
  // lo que se escribe dentro de los dibujos también
  for (const r of [...P.POOL, ...P.EVO.map(e => e.c)]) {
    const txt = [...P.memeArt({ id: r[0], lin: r[2] }).matchAll(/>([^<]+)</g)].map(m => m[1]).join(' ');
    assert.doesNotMatch(txt, /[áéíóúñ¿¡ºª€]|(?<!\p{L})(EL|LA|LOS|DEL|QUE|POR|CON|MES|AÑOS)(?!\p{L})/u, `${r[0]}: ${txt}`);
  }
});
