/* Corruptópolis · paquetes de contenido por nación
 *
 * Cada paquete vive en /packs/<id>/ (datos.js + arte.js) y define las mismas variables globales
 * (D, POOL, BOSSES, EVENTS, CAP, memeArt…) con las MISMAS cartas: cambia la estética (nombres, dibujos,
 * frases), no la mecánica. El motor no lleva lore propio. index.html carga el paquete elegido aquí,
 * antes del motor (document.write, para que siga siendo carga síncrona).
 *
 * Qué paquete le toca a cada uno (decisión del 9 dic 2026):
 *   1. el que eligió a mano (?pack=… o localStorage «corruptopolis.pack»);
 *   2. si su nación es España → es-ES, el hispano;
 *   3. si habla español en cualquier otra parte → es-AR, el rioplatense;
 *   4. todos los demás → en-US, el yankee (el universal: lo puede jugar cualquiera).
 * La nación sale de su bandera (la detectada por la conexión o la que eligió) o, en la primera visita,
 * de la zona horaria. El idioma, del que eligió o del navegador.
 * Un paquete que todavía no está listo cae en el hispano, que es el único completo; el destino queda
 * anotado en CORRUPTO_LOCALE.objetivo para que la interfaz (voseo, inglés) ya siga al paquete.
 */
(function () {
  'use strict';
  const PACKS = [
    { id: 'es-ES', idioma: 'es', nombre: 'Hispano', pais: 'ES', listo: true },
    { id: 'es-AR', idioma: 'es-AR', nombre: 'Rioplatense', pais: 'AR', listo: false },
    { id: 'en-US', idioma: 'en', nombre: 'Yankee', pais: 'US', listo: false }
  ];
  const RESPALDO = 'es-ES';
  // Zona horaria → país: pista sin red ni permisos para la primera visita (después manda la bandera).
  const TZ = {
    'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES', 'Africa/Ceuta': 'ES',
    'America/Argentina/Buenos_Aires': 'AR', 'America/Buenos_Aires': 'AR', 'America/Argentina/Cordoba': 'AR',
    'America/Mexico_City': 'MX', 'America/Bogota': 'CO', 'America/Santiago': 'CL', 'America/Montevideo': 'UY',
    'America/Lima': 'PE', 'America/New_York': 'US', 'America/Chicago': 'US', 'America/Los_Angeles': 'US',
    'Europe/London': 'GB', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Rome': 'IT', 'Europe/Lisbon': 'PT'
  };
  const leerLS = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  function detect() {
    let tz = '', langs = [];
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    try { langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).map(String); } catch (e) {}
    let bandera = '';
    try { const b = JSON.parse(leerLS('corruptopolis.bandera') || 'null'); if (b && b.tipo === 'pais' && /^[A-Z]{2}$/i.test(b.codigo)) bandera = b.codigo.toUpperCase(); } catch (e) {}
    const elegido = (leerLS('corruptopolis.idioma') || '').toLowerCase();
    const lang0 = (elegido || langs[0] || '').toLowerCase();
    const deIdioma = (lang0.split('-')[1] || '').toUpperCase();
    return { pais: bandera || TZ[tz] || deIdioma || '', fuentePais: bandera ? 'bandera' : TZ[tz] ? 'zona horaria' : deIdioma ? 'idioma' : '', idioma: lang0.split('-')[0] || '', zona: tz, idiomas: langs };
  }
  // La regla de la nación, sin mirar si el paquete está listo (así se puede probar sola)
  function nacion(det) {
    if (det.pais === 'ES') return { pack: 'es-ES', motivo: 'España' };
    if (det.idioma === 'es') return { pack: 'es-AR', motivo: 'habla español' };
    return { pack: 'en-US', motivo: 'resto del mundo' };
  }
  function choose(det) {
    const byId = id => PACKS.find(p => p.id.toLowerCase() === String(id).toLowerCase());
    let forced = '';
    try { forced = new URLSearchParams(location.search).get('pack') || leerLS('corruptopolis.pack'); } catch (e) {}
    const f = forced && byId(forced);
    const n = f ? { pack: f.id, motivo: 'elegido' } : nacion(det);
    const p = byId(n.pack);
    return { objetivo: n.pack, motivo: n.motivo, pack: p && p.listo ? p.id : RESPALDO, listo: !!(p && p.listo) };
  }
  window.CORRUPTO_PACKS = PACKS;
  window.CORRUPTO_NACION = nacion;
  const det = detect();
  window.CORRUPTO_LOCALE = Object.assign({}, det, choose(det));
})();
