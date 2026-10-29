/* Corruptópolis · medición
 * Junta eventos del juego y los manda en lotes a /api/medir (al ocultar la pestaña, cada 30 s o cada 20 eventos).
 * Sin identificar a nadie: el id de sesión vive en sessionStorage (muere al cerrar la pestaña),
 * no hay cookies y el servidor no guarda la IP. Para saber si la gente vuelve se mandan contadores
 * del propio guardado (partidas previas, días desde la primera visita), no un identificador.
 * Si el navegador pide no ser rastreado (Global Privacy Control o Do Not Track), no se manda nada.
 * Uso: MEDIR('tipo', { datos }) — tipos válidos en api/medir.js.
 */
(function () {
  'use strict';
  let off = false;
  try { off = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || /localhost|127\.0\.0\.1/.test(location.hostname) && !/[?&]medir=1/.test(location.search); } catch (e) {}
  const Q = [];
  let sid = '';
  try { sid = sessionStorage.getItem('corrupto.sesion') || ''; } catch (e) {}
  if (!sid) { sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); try { sessionStorage.setItem('corrupto.sesion', sid); } catch (e) {} }

  function ctx() {
    const S = (window.GAME && GAME.getS && GAME.getS()) || {};
    const L = window.CORRUPTO_LOCALE || {};
    let disp = 'escritorio';
    try { disp = matchMedia('(pointer:coarse)').matches ? (Math.min(screen.width, screen.height) < 700 ? 'movil' : 'tableta') : 'escritorio'; } catch (e) {}
    const N = window.NET;
    return {
      v: '1.5', pais: L.pais || '', idioma: L.idioma || '', pack: L.pack || '', disp,
      nivel: typeof nivelActual === 'function' ? nivelActual() : 0,
      partidasPrevias: S.runs | 0, victorias: S.wins | 0,
      diasDesdePrimera: S.first ? Math.max(0, Math.floor((Date.now() - S.first) / 864e5)) : 0,
      cuenta: !N || !N.configured ? 'off' : N.real && N.real() ? 'real' : N.anonimo && N.anonimo() ? 'anon' : 'no',
      app: (location.search.match(/[?&]utm_source=([\w-]+)/) || [])[1] || '',
    };
  }
  function enviar() {
    if (off || !Q.length) return;
    const body = JSON.stringify({ s: sid, c: ctx(), e: Q.splice(0, 40) });
    try { if (navigator.sendBeacon && navigator.sendBeacon('/api/medir', new Blob([body], { type: 'application/json' }))) return; } catch (e) {}
    try { fetch('/api/medir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}); } catch (e) {}
  }
  function medir(t, d) {
    if (off) return;
    Q.push({ t, d: d || {} });
    if (Q.length >= 20) enviar();
  }
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviar(); });
  addEventListener('pagehide', enviar);
  setInterval(enviar, 30000);
  window.MEDIR = medir;
  window.MEDIR_ENVIAR = enviar;
})();
