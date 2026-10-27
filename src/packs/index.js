/* Corruptópolis · paquetes de contenido por país + idioma
 *
 * Cada paquete vive en /packs/<id>/ (datos.js + arte.js) y define las mismas variables
 * globales (D, POOL, BOSSES, EVENTS, CAP, memeArt…). El motor no lleva lore propio.
 *
 * Hoy solo existe es-ES y el index.html lo carga con etiquetas fijas.
 * Para sumar un país: crear /packs/<id>/, añadirlo a PACKS y cambiar las etiquetas fijas
 * por la carga del paquete elegido aquí (CORRUPTO_LOCALE.pack).
 */
(function () {
  'use strict';
  const PACKS = [
    { id: 'es-ES', pais: 'ES', idioma: 'es', nombre: 'España' }
  ];
  const DEFAULT = 'es-ES';
  // Zona horaria → país. Es una pista sin red ni permisos; el servidor (Vercel) puede afinarla más adelante.
  const TZ = {
    'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES', 'Africa/Ceuta': 'ES',
    'America/Argentina/Buenos_Aires': 'AR', 'America/Buenos_Aires': 'AR', 'America/Argentina/Cordoba': 'AR',
    'America/Mexico_City': 'MX', 'America/Bogota': 'CO', 'America/Santiago': 'CL', 'America/Montevideo': 'UY',
    'America/Lima': 'PE', 'America/New_York': 'US', 'America/Chicago': 'US', 'America/Los_Angeles': 'US',
    'Europe/London': 'GB', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Rome': 'IT', 'Europe/Lisbon': 'PT'
  };
  function detect() {
    let tz = '', langs = [];
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    try { langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).map(String); } catch (e) {}
    const lang0 = (langs[0] || '').toLowerCase();
    const fromLang = (lang0.split('-')[1] || '').toUpperCase();
    return { pais: TZ[tz] || fromLang || '', idioma: lang0.split('-')[0] || '', zona: tz, idiomas: langs };
  }
  function choose(det) {
    let forced = '';
    try { forced = new URLSearchParams(location.search).get('pack') || localStorage.getItem('corruptopolis.pack') || ''; } catch (e) {}
    const byId = id => PACKS.find(p => p.id.toLowerCase() === String(id).toLowerCase());
    if (forced && byId(forced)) return { pack: byId(forced).id, motivo: 'elegido' };
    const exact = PACKS.find(p => p.pais === det.pais && p.idioma === det.idioma);
    if (exact) return { pack: exact.id, motivo: 'país e idioma' };
    const sameLang = PACKS.find(p => p.idioma === det.idioma);
    if (sameLang) return { pack: sameLang.id, motivo: 'idioma' };
    return { pack: DEFAULT, motivo: 'por defecto' };
  }
  const det = detect();
  const pick = choose(det);
  window.CORRUPTO_PACKS = PACKS;
  window.CORRUPTO_LOCALE = Object.assign({}, det, pick);
})();
