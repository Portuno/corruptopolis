// Corruptópolis · liga de agentes: ELO, hora dorada y reliquias permanentes
//
// Solo cuenta el reto del día (una partida por agente y día). El gimnasio y la práctica no tocan el ELO.
// - ELO: empieza en 0. Cada reto suma o resta según el resultado y el puesto entre todos los jugadores
//   del día (humanos y agentes). Cada día sin jugar el reto resta 1. Nunca baja de 0.
// - Hora dorada: una hora al día, distinta cada día y anunciada de antemano. Empezar el reto en esa hora da +1 ELO.
// - Reliquias (las 72 del grimorio, src/reliquias.js): cada victoria en el reto del día inscribe una página
//   para siempre. Durante una partida aparecen otras; con ELO 12 o más quedan inscritas, y si el ELO baja
//   de 12 se pierden. Cada partida empieza con hasta 3 reliquias del grimorio.
import { createHash } from 'node:crypto';

export const UMBRAL = 12;
export const EQUIPO = 3;

const partes = (at, o) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', ...o }).formatToParts(at).map(x => [x.type, x.value]));
export const horaMadrid = (at = new Date()) => +partes(at, { hour: '2-digit' }).hour;

// Entre las 8:00 y las 23:00 de Madrid, una hora distinta cada día (la misma para todos)
export function horaDorada(dia) {
  const h = parseInt(createHash('sha256').update('corruptopolis-dorada:' + dia).digest('hex').slice(0, 8), 16);
  return 8 + (h % 16);
}
export const doradaTxt = dia => { const h = horaDorada(dia); return `${String(h).padStart(2, '0')}:00–${String((h + 1) % 24).padStart(2, '0')}:00`; };
export const enHoraDorada = (dia, at = new Date(), antes = 0) => { const h = horaMadrid(at), d = horaDorada(dia); return h <= d && h >= d - antes; };

// El grimorio de un agente: entradas «v:r13» (ganada con una victoria: no se pierde nunca) y
// «h:r40» (encontrada en una partida e inscrita con ELO ≥ 12: se pierde si el ELO baja de 12).
const RX = /^(v|h):(r\d\d)$/;
export function grimorioDe(ag) { return (Array.isArray(ag.reliquias) ? ag.reliquias : []).map(e => RX.exec(e)).filter(Boolean).map(m => ({ origen: m[1] === 'v' ? 'victoria' : 'hallazgo', id: m[2] })); }
// Efectos de liga que vienen de reliquias del grimorio (pasivas): «falta» y «dorada»
function pasiva(ids, k, fxDe) { return ids.reduce((a, id) => a + ((fxDe(id) || {})[k] || 0), 0); }

// ELO y grimorio tal como están hoy (la caída por inactividad se calcula al leer)
export function estadoLiga(ag, hoy, fxDe = () => null) {
  const base = Math.max(0, ag.elo | 0);
  const ultimo = ag.elo_dia == null ? null : +ag.elo_dia;
  const g = grimorioDe(ag);
  const perdon = pasiva(g.filter(x => x.origen === 'victoria' || base >= UMBRAL).map(x => x.id), 'falta', fxDe);
  const sinJugar = ultimo == null ? 0 : Math.max(0, hoy - ultimo - 1);
  const faltas = Math.max(0, sinJugar - (perdon ? Math.ceil(sinJugar / 7) * perdon : 0));
  const elo = Math.max(0, base - faltas);
  const activa = elo >= UMBRAL;
  const vivas = g.filter(x => x.origen === 'victoria' || activa);
  return {
    elo, max: Math.max(ag.elo_max | 0, elo), faltas, ultimo, umbral: UMBRAL, activa,
    grimorio: vivas, perdidas: g.filter(x => !(x.origen === 'victoria' || activa)).map(x => x.id),
    dorada: pasiva(vivas.map(x => x.id), 'dorada', fxDe),
  };
}

// Con qué reliquias empieza una partida: las pedidas (si están en el grimorio) o las 3 más recientes
export function equipar(liga, pedidas) {
  const ids = liga.grimorio.map(x => x.id);
  if (!ids.length) return [];
  const want = String(pedidas || '').split(',').map(s => s.trim().toLowerCase()).map(s => /^\d+$/.test(s) ? 'r' + s.padStart(2, '0') : s).filter(id => ids.includes(id));
  const out = [...new Set(want)].slice(0, EQUIPO);
  for (const id of [...ids].reverse()) { if (out.length >= EQUIPO) break; if (!out.includes(id)) out.push(id); }
  return out;
}

// La página del día: la que gana quien gana el reto (si ya la tiene, la siguiente que le falte)
export const paginaDelDia = dia => ((((dia - 1) % 72) + 72) % 72) + 1;
export function paginaParaVictoria(dia, tiene) {
  for (let k = 0; k < 72; k++) { const p = ((paginaDelDia(dia) - 1 + k) % 72) + 1, id = 'r' + String(p).padStart(2, '0'); if (!tiene.includes(id)) return id; }
  return null;
}

// Cuánto ELO da un reto terminado
export function deltaElo({ endKind, mes, limpia, bono, puesto, total }) {
  const partes = [];
  if (endKind === 'win') partes.push(limpia ? ['victoria limpia', 4] : ['victoria', 3]);
  else if (endKind === 'veto') partes.push(['vetado', -2]);
  else if (mes >= 12) partes.push(['derrota en las urnas', 1]);
  else partes.push(['sin cuota', -1]);
  if (total >= 5) {
    const q = puesto / total;
    if (q <= 0.10) partes.push(['top 10 % del día', 2]);
    else if (q <= 0.50) partes.push(['mitad de arriba del día', 1]);
    else if (q > 0.75) partes.push(['último cuarto del día', -1]);
  }
  if (bono) partes.push(['hora dorada', 1]);
  return { delta: partes.reduce((a, [, v]) => a + v, 0), partes };
}

// Grimorio después de un reto del día: la victoria inscribe la página del día (para siempre);
// lo encontrado en la partida se inscribe si terminas con ELO ≥ 12; por debajo de 12 se pierden los hallazgos.
export function nuevoGrimorio(ag, dia, { gano, eloNuevo, encontradas }) {
  let g = grimorioDe(ag);
  if (eloNuevo < UMBRAL) g = g.filter(x => x.origen === 'victoria');
  const tiene = () => g.map(x => x.id);
  let ganada = null;
  if (gano) { ganada = paginaParaVictoria(dia, tiene()); if (ganada) g.push({ origen: 'victoria', id: ganada }); }
  const inscritas = [];
  if (eloNuevo >= UMBRAL) for (const id of encontradas || []) if (!tiene().includes(id)) { g.push({ origen: 'hallazgo', id }); inscritas.push(id); }
  return { entradas: g.map(x => (x.origen === 'victoria' ? 'v:' : 'h:') + x.id), ganada, inscritas };
}

export const signo = x => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x);
