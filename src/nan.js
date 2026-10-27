/* Corruptópolis · voz y textos generados con NaN (a través del servidor)
 * El navegador nunca ve la clave: habla con /api/nan/*, que la tiene en el servidor.
 * Si NaN no está disponible (sin clave, sin red, en local sin servidor), todo sigue igual
 * sin voz y con los textos escritos a mano.
 */
(function () {
  'use strict';
  let estado = null, audio = null, pide = null;
  const cacheTxt = new Map();
  const vozOn = () => { try { const s = window.GAME && GAME.getS(); return s ? s.voz !== false : true; } catch (e) { return true; } };
  const plain = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

  function check() {
    if (estado) return Promise.resolve(estado);
    if (pide) return pide;
    if (!/^https?:$/.test(location.protocol)) return Promise.resolve(estado = { voz: false, texto: false });
    pide = fetch('/api/nan/estado', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : { voz: false, texto: false }))
      .catch(() => ({ voz: false, texto: false }))
      .then(j => (estado = { voz: !!j.voz, texto: !!j.texto }));
    return pide;
  }

  // Lee en voz alta. Devuelve el <audio> o null. Corta lo que estuviera sonando.
  function hablar(html) {
    callar();
    const t = plain(html).slice(0, 420);
    if (!t || !vozOn() || !estado || !estado.voz) return null;
    const a = new Audio('/api/nan/voz?t=' + encodeURIComponent(t));
    a.volume = 0.95;
    audio = a;
    const p = a.play(); if (p && p.catch) p.catch(() => {});
    a.addEventListener('error', () => { if (audio === a) audio = null; });
    return a;
  }
  function callar() { if (audio) { try { audio.pause(); } catch (e) {} audio = null; } }

  // Pide un texto al servidor. Si tarda más de `ms` o falla, devuelve null (el juego usa su texto propio).
  async function texto(tipo, ctx, ms) {
    await check();
    if (!estado || !estado.texto) return null;
    const key = tipo + JSON.stringify(ctx);
    if (cacheTxt.has(key)) return cacheTxt.get(key);
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), ms || 6000);
    try {
      const r = await fetch('/api/nan/texto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, ctx }), signal: ctl.signal });
      if (!r.ok) return null;
      const j = await r.json();
      const t = j && typeof j.texto === 'string' ? j.texto.slice(0, 300) : null;
      if (t) cacheTxt.set(key, t);
      return t;
    } catch (e) { return null; } finally { clearTimeout(tm); }
  }

  window.NAN = { check, hablar, callar, texto, estado: () => estado };
  check();
})();
