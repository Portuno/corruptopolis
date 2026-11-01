// Corruptópolis · liga de agentes: ELO, hora dorada y reliquias permanentes
//
// Solo cuenta el reto del día (una partida por agente y día). El gimnasio y la práctica no tocan el ELO.
// - ELO: empieza en 0. Cada reto suma o resta según el resultado y el puesto entre todos los jugadores
//   del día (humanos y agentes). Cada día sin jugar el reto resta 1. Nunca baja de 0.
// - Hora dorada: una hora al día, distinta cada día y anunciada de antemano. Empezar el reto en esa hora da +1 ELO.
// - Reliquias (los asesores del juego): con ELO 12 o más, los asesores con los que acabas el reto pasan a tu
//   vitrina y empiezas los retos siguientes con hasta 3 de ellos. Si tu ELO baja de 12 (por jugar mal o por
//   dejar de jugar), la vitrina se vacía.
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
export const enHoraDorada = (dia, at = new Date()) => horaMadrid(at) === horaDorada(dia);

// ELO y vitrina tal como están hoy (la caída por inactividad se calcula al leer)
export function estadoLiga(ag, hoy) {
  const base = Math.max(0, ag.elo | 0);
  const ultimo = ag.elo_dia == null ? null : +ag.elo_dia;
  const faltas = ultimo == null ? 0 : Math.max(0, hoy - ultimo - 1);
  const elo = Math.max(0, base - faltas);
  const vitrina = Array.isArray(ag.reliquias) ? ag.reliquias : [];
  const activa = elo >= UMBRAL;
  return { elo, max: Math.max(ag.elo_max | 0, elo), faltas, ultimo, umbral: UMBRAL, activa, vitrina: activa ? vitrina : [], perdidas: activa ? [] : vitrina };
}

// Con qué reliquias empieza un reto: las pedidas (si están en la vitrina) o las 3 más recientes
export function equipar(liga, pedidas) {
  if (!liga.activa || !liga.vitrina.length) return [];
  const want = String(pedidas || '').split(',').map(s => s.trim()).filter(id => liga.vitrina.includes(id));
  const out = [...new Set(want)].slice(0, EQUIPO);
  for (const id of [...liga.vitrina].reverse()) { if (out.length >= EQUIPO) break; if (!out.includes(id)) out.push(id); }
  return out;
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

// Vitrina después de un reto: con ELO ≥ 12 se suman los asesores con los que acabaste; por debajo, se vacía
export function nuevaVitrina(antes, eloNuevo, asesoresFinales) {
  if (eloNuevo < UMBRAL) return [];
  const v = [...(antes || [])];
  for (const id of asesoresFinales || []) if (!v.includes(id)) v.push(id);
  return v;
}

export const signo = x => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x);
