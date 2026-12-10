// Las reliquias del grimorio, también para las personas, y los niveles hasta el 21 (9 dic 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paginaParaVictoria } from '../api/_lib/liga.js';

const HTML = readFileSync('src/index.html', 'utf8');
const fn = nombre => { const m = HTML.match(new RegExp(`function ${nombre}\\([^)]*\\)\\{.*\\}\\n`)); assert.ok(m, nombre); return m[0]; };

test('el juego carga las reliquias antes que el motor', () => {
  const a = HTML.indexOf('<script src="/reliquias.js"></script>'), b = HTML.indexOf('<script src="/motor.js"></script>');
  assert.ok(a > 0 && a < b);
});

test('niveles: llega al 21 y la XP del 4 al 16 no cambia (nadie pierde nivel)', () => {
  assert.match(HTML, /const MAX_LVL=17;/);
  const xp = JSON.parse(HTML.match(/const LVL_XP=(\[[^\]]+\])/)[1]);
  assert.equal(xp.length, 18, 'del nivel visible 4 al 21');
  assert.deepEqual(xp.slice(0, 13), [0, 80, 190, 450, 700, 1100, 1600, 2200, 2900, 3700, 4500, 5300, 6200]);
  for (let i = 1; i < xp.length; i++) assert.ok(xp[i] > xp[i - 1]);
  assert.equal(xp.at(-1), 13200);
});

test('reliquias: 1 hueco en el nivel 8, 2 en el 11 y 3 en el 14, como dice la página del grimorio', () => {
  assert.deepEqual(JSON.parse(HTML.match(/const REL_SLOTS=(\[\[[^;]+\]\]);/)[1]), [[14, 3], [11, 2], [8, 1]]);
  const pagina = readFileSync('src/reliquias.html', 'utf8');
  assert.match(pagina, /1 reliquia desde el nivel 8, 2 desde el 11 y 3 desde el 14/);
});

test('reliquias: la página que abre una victoria es la misma que para los agentes', () => {
  for (const tiene of [[], ['r07'], ['r07', 'r08', 'r09'], Array.from({ length: 71 }, (_, i) => 'r' + String(i + 1).padStart(2, '0'))]) {
    const S = { grim: tiene.slice() };
    const relPaginaNueva = Function('S', `${fn('grim')}${fn('relPaginaNueva')}return relPaginaNueva;`)(S);
    for (const dia of [1, 7, 72, 73, 140, 365]) assert.equal(relPaginaNueva(dia), paginaParaVictoria(dia, tiene), `día ${dia} con ${tiene.length} páginas`);
  }
});

test('reliquias: la formación se juega sin reliquias; el reto del día, solo con mazo propio (dos azares)', () => {
  const cuerpo = nombre => HTML.slice(HTML.indexOf(`function ${nombre}(`), HTML.indexOf('\n}\n', HTML.indexOf(`function ${nombre}(`)));
  assert.match(cuerpo('relEquipar'), /tipoPartida\(\)==='libre'\|\|\(tipoPartida\(\)==='dia'&&G\.rm!=null\)/);
  assert.match(cuerpo('relCierre'), /if\(!win\|\|G\.lv\|\|G\.tut\|\|!campDone\(\)/);
});
