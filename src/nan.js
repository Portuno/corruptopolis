/* Corruptópolis · voz y textos generados con NaN (a través del servidor)
 * El navegador nunca ve la clave: habla con /api/nan/*, que la tiene en el servidor.
 * Si NaN no está disponible (sin clave, sin red, en local sin servidor), todo sigue igual
 * sin voz y con los textos escritos a mano.
 */
(function () {
  'use strict';
  let estado = null, pide = null, sonando = false;
  const cacheTxt = new Map(), firmas = new Map();
  // Un solo reproductor, desbloqueado con el primer toque: iOS no deja sonar audio creado fuera de un toque.
  const audio = new Audio(); audio.preload = 'auto';
  const SILENCIO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const desbloquear = () => { try { audio.src = SILENCIO; const p = audio.play(); if (p && p.then) p.then(() => audio.pause(), () => {}); } catch (e) {} };
  document.addEventListener('pointerdown', desbloquear, { once: true, capture: true });
  document.addEventListener('keydown', desbloquear, { once: true, capture: true });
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

  // Lee en voz alta (corta lo que estuviera sonando). Los textos generados por NaN llevan la firma del servidor.
  function hablar(html) {
    callar();
    const t = plain(html).slice(0, 420);
    if (!t || !vozOn() || !estado || !estado.voz) return false;
    const f = firmas.get(t);
    try {
      audio.src = '/api/nan/voz?t=' + encodeURIComponent(t) + (f ? '&f=' + encodeURIComponent(f) : '');
      audio.volume = 0.95; sonando = true;
      const p = audio.play(); if (p && p.catch) p.catch(() => { sonando = false; });
    } catch (e) { sonando = false; }
    return true;
  }
  function callar() { if (sonando) { try { audio.pause(); } catch (e) {} sonando = false; } }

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
      if (t) { cacheTxt.set(key, t); if (j.firma) firmas.set(plain(t), String(j.firma)); }
      return t;
    } catch (e) { return null; } finally { clearTimeout(tm); }
  }

  window.NAN = { check, hablar, callar, texto, estado: () => estado };
  check();
})();
