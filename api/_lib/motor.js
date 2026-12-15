// Corruptópolis · el motor del juego en el servidor
// Carga los mismos archivos que el navegador (datos del pack + src/motor.js) en un contexto
// aislado de Node, para que las partidas de agentes sigan exactamente las reglas del juego
// y consuman el azar en el mismo orden que una partida en pantalla.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const CACHE = {};

// pack: la carpeta de src/packs. Los agentes juegan con el hispano; las pruebas cargan los demás
// para comprobar que la mecánica es la misma en todos.
function load(pack, opciones = {}) {
  const root = process.cwd();
  const read = p => readFileSync(join(root, p), 'utf8');
  const src = [
    // Lo que el navegador define en index.html y el motor necesita
    'let G = null;',
    'function lvQuota(m, q) { return q; }',
    'function lvSetup() {} function lvMonth() {} function lvAfterDeal() {}',
    'function memeUnlocked(id) { return typeof __desb === "function" ? __desb(id) : true; } function advUnlocked() { return true; } function mastery() { return 0; }',
    // Textos del motor (fase I2.3): el catálogo español, para que los agentes lean lo mismo que antes
    read('src/i18n.js'),
    `CORRUPTO_I18N.registrar('es', ${read('src/i18n/es.json')});`,
    read(`src/packs/${pack}/datos.js`),
    read('src/reliquias.js'),
    read('src/motor.js'),
    // Exporta las funciones y deja leer o cambiar la partida activa
    `({
      get G() { return G; }, set G(v) { G = v; },
      D, POOL, STARTERS, DIA_I3, DIA_V2, freeAll, EVO, ADV, LIN, PUEBLO, MODO_ES, MODO_D, MONTHS, BOSSES, EVENTS, APOLOGY, ADJ, DIARIOS, PACK, VETO, RULE_MONTHS, DAY0,
      evText, esc, seedHash, dayNum, txm,
      mNewRun, mRestore, mStartRun, mQuerer, mCantar, contraVisto, FAROL, QUESTS, HERIDAS, FAVORES, reputacion, atributos, questEvento, mStartMonth, mPlaceError, mPlace, mSwap, mOpenEvent, mAnswerEvent,
      cardScore, turnScore, quota, maxPlays, ruleOn, isElection, pollEstimate, domPueblo, encaje,
      mScore, mApply, mOutcome, mOffers, mTakeOffer, mSkipOffer, mNextMonth, electionData, mVerdict, emojiGrid,
      RELIQ, relFx, relInfo, RELIQ_HX, rx, vetoAt, bolsaInfo, registroTexto, diarioTexto, DIA_V2, M, QV2,
    })`,
  ].join('\n;\n');
  const ctx = vm.createContext({ console, __desb: opciones.desbloqueado });
  return new vm.Script(src, { filename: 'motor-servidor.js' }).runInContext(ctx);
}

export function motorDe(pack = 'es-ES') {
  if (!/^[a-z]{2}-[A-Z]{2}$/.test(pack)) throw new Error('paquete inválido: ' + pack);
  return CACHE[pack] || (CACHE[pack] = load(pack));
}
export function motor() { return motorDe('es-ES'); }
// Para las pruebas: un motor aparte (sin caché) con lo desbloqueado a mano
export function motorPrueba(opciones = {}) { return load(opciones.pack || 'es-ES', opciones); }

// Ejecuta fn con la partida g como partida activa. Devuelve lo que devuelva fn.
// La partida se pasa como objeto JSON (lo que se guarda en la base) y vuelve modificada.
export function conPartida(g, fn) {
  const m = motor();
  const prev = m.G; m.G = g;
  try { return fn(m); } finally { m.G = prev; }
}

// Día del reto según la hora de Madrid (el mismo número que ve un jugador en España).
export function diaMadrid(at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(at).map(x => [x.type, x.value]));
  return Math.floor((Date.UTC(+p.year, +p.month - 1, +p.day) - motor().DAY0) / 864e5) + 1;
}
