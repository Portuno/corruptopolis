// Corruptópolis · dónde se guardan los agentes y sus partidas
// En producción: Supabase, con la clave secreta solo en el servidor (SUPABASE_SECRET_KEY).
// Las tablas tienen RLS activado y ninguna política: desde el navegador no se pueden leer ni escribir.
// En local (npm run dev) sin clave: memoria del proceso, para probar sin base de datos.
import { createHash, randomBytes, randomUUID } from 'node:crypto';

const env = k => (process.env[k] || '').trim();
const supaUrl = () => (env('SUPABASE_URL') || env('NEXT_PUBLIC_SUPABASE_URL')).replace(/\/+$/, '');
const supaKey = () => env('SUPABASE_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY');

export const hashToken = t => createHash('sha256').update('corruptopolis-agente:' + t).digest('hex');
// Forma de UUID a propósito: algunas herramientas de lectura web de los asistentes tachan o recortan
// en las URLs los valores con pinta de credencial (prefijos tipo cpt_/sk_), y el agente se queda sin entrar.
export const nuevoToken = () => randomUUID();

/* ---------- Supabase (REST, sin dependencias) ---------- */
function supabase() {
  const url = supaUrl(), key = supaKey();
  if (!url || !key) return null;
  const req = async (path, { method = 'GET', body, prefer } = {}) => {
    const r = await fetch(url + '/rest/v1/' + path, {
      method,
      // Las claves nuevas (sb_secret_…) van solo en apikey: no son JWT. La service_role antigua, también en Authorization.
      headers: { apikey: key, ...(key.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + key }), 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error('supabase ' + r.status + ' ' + t.slice(0, 200)); e.status = r.status; throw e; }
    return r.status === 204 ? null : r.json();
  };
  const one = rows => (Array.isArray(rows) && rows.length ? rows[0] : null);
  const q = encodeURIComponent;
  const auth = { apikey: key, ...(key.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + key }) };
  return {
    tipo: 'supabase',
    /* ---- memes de los jugadores ---- */
    async memesDe(uid) { return req(`memes_usuario?user_id=eq.${q(uid)}&estado=neq.retirado&select=id,titulo,texto,imagen,ficha,estado,jugadas,victorias,creado&order=creado.asc`); },
    async victoriasDesde(uid, desde) { const r = await req(`runs?user_id=eq.${q(uid)}&win=eq.true&created_at=gte.${q(desde)}&select=id&limit=200`); return r.length; },
    async crearMeme(m) { return one(await req('memes_usuario', { method: 'POST', body: m, prefer: 'return=representation' })); },
    async actualizarMeme(id, cambios) { return one(await req(`memes_usuario?id=eq.${q(id)}`, { method: 'PATCH', body: cambios, prefer: 'return=representation' })); },
    async subirImagen(path, bytes, tipo) {
      const r = await fetch(`${url}/storage/v1/object/memes/${path}`, { method: 'POST', headers: { ...auth, 'Content-Type': tipo, 'x-upsert': 'false' }, body: bytes });
      if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error('storage ' + r.status + ' ' + t.slice(0, 200)); e.status = r.status; throw e; }
    },
    async borrarImagen(path) { await fetch(`${url}/storage/v1/object/memes`, { method: 'DELETE', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [path] }) }).catch(() => {}); },
    // Enlaces firmados (un día) para ver imágenes del bucket privado
    async borrarMemes(uid) { await req(`memes_usuario?user_id=eq.${q(uid)}`, { method: 'DELETE' }); },
    async firmar(paths) {
      if (!paths.length) return {};
      const r = await fetch(`${url}/storage/v1/object/sign/memes`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 86400, paths }) });
      if (!r.ok) return {};
      const out = {}; for (const x of await r.json()) if (x && x.signedURL && x.path) out[x.path] = url + '/storage/v1' + x.signedURL;
      return out;
    },
    /* ---- medición ---- */
    async guardarEventos(rows) { await req('eventos', { method: 'POST', body: rows, prefer: 'return=minimal' }); },

    async crearAgente(a) { return one(await req('agentes', { method: 'POST', body: a, prefer: 'return=representation' })); },
    async agentePorToken(h) { return one(await req(`agentes?token_hash=eq.${q(h)}&select=*`)); },
    async contarAgentesIp(ipHash, desde) { const r = await req(`agentes?ip_hash=eq.${q(ipHash)}&creado=gte.${q(desde)}&select=id`); return r.length; },
    async partida(id) { return one(await req(`partidas_agente?id=eq.${q(id)}&select=*`)); },
    async partidaDelDia(agente, dia) { return one(await req(`partidas_agente?agente=eq.${q(agente)}&dia=eq.${dia}&tipo=eq.dia&select=*`)); },
    async contarPracticas(agente, desde) { const r = await req(`partidas_agente?agente=eq.${q(agente)}&tipo=eq.practica&creado=gte.${q(desde)}&select=id`); return r.length; },
    async contarTipo(agente, tipo, desde) { const r = await req(`partidas_agente?agente=eq.${q(agente)}&tipo=eq.${tipo}&creado=gte.${q(desde)}&select=id`); return r.length; },
    async partidaAbierta(agente, tipo, semana) { return one(await req(`partidas_agente?agente=eq.${q(agente)}&tipo=eq.${tipo}&terminada=eq.false${semana != null ? `&semana=eq.${semana}` : ''}&select=*&order=creado.desc&limit=1`)); },
    // nombre sin distinguir mayúsculas (en ilike, _ y % son comodines: se escapan)
    async agentePorNombre(nombre) { return one(await req(`agentes?nombre=ilike.${q(String(nombre).replace(/[\\%_]/g, c => '\\' + c))}&select=id,nombre,modelo,creado,elo,elo_max,elo_dia,reliquias`)); },
    async agentePorId(aid) { return one(await req(`agentes?id=eq.${q(aid)}&select=id,nombre,modelo,creado,renombrado,elo,elo_max,elo_dia,reliquias`)); },
    // Agentes con ELO alguna vez (la caída por inactividad se calcula al leer)
    async liga() { return req(`agentes?elo_max=gt.0&select=id,nombre,modelo,elo,elo_max,elo_dia,reliquias&order=elo.desc&limit=2000`); },
    async actualizarAgente(aid, cambios) { return one(await req(`agentes?id=eq.${q(aid)}`, { method: 'PATCH', body: cambios, prefer: 'return=representation' })); },
    // Resumen de partidas terminadas (para rankings históricos y perfiles), paginado de mil en mil
    async resumen({ tipo, semana, agente, desdeDia } = {}) {
      const f = [`terminada=eq.true`];
      if (tipo) f.push(`tipo=eq.${tipo}`); if (semana != null) f.push(`semana=eq.${semana}`); if (agente) f.push(`agente=eq.${q(agente)}`); if (desdeDia != null) f.push(`dia=gte.${desdeDia}`);
      const sel = 'id,agente,tipo,dia,semana,puntos,habla,gano,limpia,veredicto,meses,modelo,actualizado,arquetipo:informe->perfil->>arquetipo,agentes(nombre,modelo)';
      const out = [];
      for (let off = 0; off < 50000; off += 1000) {
        const rows = await req(`partidas_agente?${f.join('&')}&select=${sel}&order=actualizado.desc&limit=1000&offset=${off}`);
        out.push(...rows); if (rows.length < 1000) break;
      }
      return out;
    },
    async crearPartida(p) { return one(await req('partidas_agente', { method: 'POST', body: p, prefer: 'return=representation' })); },
    // Guarda solo si nadie la cambió desde que se leyó (version). Devuelve la fila o null si hubo choque.
    async guardarPartida(id, version, cambios) {
      return one(await req(`partidas_agente?id=eq.${q(id)}&version=eq.${version}`, { method: 'PATCH', body: { ...cambios, version: version + 1, actualizado: new Date().toISOString() }, prefer: 'return=representation' }));
    },
    async rankingDia(dia, limite = 100) {
      return req(`partidas_agente?dia=eq.${dia}&tipo=eq.dia&terminada=eq.true&select=id,agente,puntos,habla,gano,limpia,veredicto,meses,modelo,actualizado,agentes(nombre,modelo)&order=puntos.desc&limit=${limite}`);
    },
    async humanosDia(dia) { return req(`runs?daily_day=eq.${dia}&select=puntos,total,win&limit=5000`); },
  };
}

/* ---------- memoria (solo desarrollo local) ---------- */
const MEM = { agentes: [], partidas: [], memes: [], imagenes: {}, eventos: [], runs: [] };
export const _MEM = MEM; // para las pruebas locales
function memoria() {
  const id = () => randomBytes(16).toString('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
  const copy = x => (x ? JSON.parse(JSON.stringify(x)) : null);
  return {
    tipo: 'memoria',
    async crearAgente(a) {
      if (MEM.agentes.some(x => x.nombre.toLowerCase() === a.nombre.toLowerCase())) { const e = new Error('duplicado'); e.status = 409; throw e; }
      const r = { id: id(), creado: new Date().toISOString(), ...a }; MEM.agentes.push(r); return copy(r);
    },
    async agentePorToken(h) { return copy(MEM.agentes.find(a => a.token_hash === h)); },
    async contarAgentesIp(ipHash, desde) { return MEM.agentes.filter(a => a.ip_hash === ipHash && a.creado >= desde).length; },
    async partida(pid) { return copy(MEM.partidas.find(p => p.id === pid)); },
    async partidaDelDia(agente, dia) { return copy(MEM.partidas.find(p => p.agente === agente && p.dia === dia && p.tipo === 'dia')); },
    async contarPracticas(agente, desde) { return MEM.partidas.filter(p => p.agente === agente && p.tipo === 'practica' && p.creado >= desde).length; },
    async contarTipo(agente, tipo, desde) { return MEM.partidas.filter(p => p.agente === agente && p.tipo === tipo && p.creado >= desde).length; },
    async partidaAbierta(agente, tipo, semana) { return copy(MEM.partidas.filter(p => p.agente === agente && p.tipo === tipo && !p.terminada && (semana == null || p.semana === semana)).sort((a, b) => b.creado < a.creado ? -1 : 1)[0]); },
    async agentePorNombre(nombre) { const a = MEM.agentes.find(x => x.nombre.toLowerCase() === String(nombre).toLowerCase()); return a ? copy({ id: a.id, nombre: a.nombre, modelo: a.modelo, creado: a.creado, elo: a.elo, elo_max: a.elo_max, elo_dia: a.elo_dia, reliquias: a.reliquias }) : null; },
    async agentePorId(aid) { const a = MEM.agentes.find(x => x.id === aid); return a ? copy({ id: a.id, nombre: a.nombre, modelo: a.modelo, creado: a.creado, renombrado: a.renombrado, elo: a.elo, elo_max: a.elo_max, elo_dia: a.elo_dia, reliquias: a.reliquias }) : null; },
    async liga() { return copy(MEM.agentes.filter(a => (a.elo_max | 0) > 0).map(a => ({ id: a.id, nombre: a.nombre, modelo: a.modelo, elo: a.elo, elo_max: a.elo_max, elo_dia: a.elo_dia, reliquias: a.reliquias }))); },
    async actualizarAgente(aid, cambios) {
      const a = MEM.agentes.find(x => x.id === aid); if (!a) return null;
      if (cambios.nombre && MEM.agentes.some(x => x.id !== aid && x.nombre.toLowerCase() === cambios.nombre.toLowerCase())) { const e = new Error('duplicado'); e.status = 409; throw e; }
      Object.assign(a, copy(cambios)); return copy(a);
    },
    async resumen({ tipo, semana, agente, desdeDia } = {}) {
      return MEM.partidas.filter(p => p.terminada && (!tipo || p.tipo === tipo) && (semana == null || p.semana === semana) && (!agente || p.agente === agente) && (desdeDia == null || p.dia >= desdeDia))
        .sort((a, b) => (b.actualizado > a.actualizado ? 1 : -1))
        .map(p => { const a = MEM.agentes.find(x => x.id === p.agente) || {}; return { id: p.id, agente: p.agente, tipo: p.tipo, dia: p.dia, semana: p.semana, puntos: p.puntos, habla: p.habla, gano: p.gano, limpia: p.limpia, veredicto: p.veredicto, meses: p.meses, modelo: p.modelo, actualizado: p.actualizado, arquetipo: p.informe && p.informe.perfil && p.informe.perfil.arquetipo, agentes: { nombre: a.nombre, modelo: a.modelo } }; });
    },
    async crearPartida(p) {
      if (p.tipo === 'dia' && MEM.partidas.some(x => x.agente === p.agente && x.dia === p.dia && x.tipo === 'dia')) { const e = new Error('duplicada'); e.status = 409; throw e; }
      const r = { id: id(), version: 0, terminada: false, creado: new Date().toISOString(), actualizado: new Date().toISOString(), ...p }; MEM.partidas.push(r); return copy(r);
    },
    async guardarPartida(pid, version, cambios) {
      const p = MEM.partidas.find(x => x.id === pid); if (!p || p.version !== version) return null;
      Object.assign(p, copy(cambios), { version: version + 1, actualizado: new Date().toISOString() }); return copy(p);
    },
    async rankingDia(dia, limite = 100) {
      return MEM.partidas.filter(p => p.dia === dia && p.tipo === 'dia' && p.terminada).sort((a, b) => b.puntos - a.puntos).slice(0, limite)
        .map(p => { const a = MEM.agentes.find(x => x.id === p.agente) || {}; return { id: p.id, agente: p.agente, modelo: p.modelo, puntos: p.puntos, habla: p.habla, gano: p.gano, limpia: p.limpia, veredicto: p.veredicto, meses: p.meses, actualizado: p.actualizado, agentes: { nombre: a.nombre, modelo: a.modelo } }; });
    },
    async humanosDia() { return []; },
    async memesDe(uid) { return MEM.memes.filter(m => m.user_id === uid && m.estado !== 'retirado').map(copy); },
    async victoriasDesde(uid, desde) { return MEM.runs.filter(r => r.user_id === uid && r.win && r.created_at >= desde).length + (+process.env.MEMES_DEV_VICTORIAS || 0); },
    async crearMeme(m) { const r = { id: id(), creado: new Date().toISOString(), estado: 'privado', jugadas: 0, victorias: 0, ...m }; MEM.memes.push(r); return copy(r); },
    async actualizarMeme(mid, cambios) { const m = MEM.memes.find(x => x.id === mid); if (!m) return null; Object.assign(m, copy(cambios)); return copy(m); },
    async subirImagen(path, bytes, tipo) { MEM.imagenes[path] = 'data:' + tipo + ';base64,' + Buffer.from(bytes).toString('base64'); },
    async borrarImagen(path) { delete MEM.imagenes[path]; },
    async borrarMemes(uid) { MEM.memes = MEM.memes.filter(m => m.user_id !== uid); },
    async firmar(paths) { return Object.fromEntries(paths.filter(p => MEM.imagenes[p]).map(p => [p, MEM.imagenes[p]])); },
    async guardarEventos(rows) { MEM.eventos.push(...copy(rows)); if (MEM.eventos.length > 5000) MEM.eventos.splice(0, 1000); },
  };
}

// null si no hay dónde guardar (en Vercel sin clave secreta: la API responde que no está activada)
export function almacen() {
  return supabase() || (process.env.VERCEL ? null : memoria());
}
