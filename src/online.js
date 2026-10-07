/* Corruptópolis · capa online (Supabase)
 * Cuentas opcionales: el juego funciona igual sin cuenta y sin conexión.
 * Con cuenta: alias público, partidas en el ranking, progreso guardado en la nube
 * y reto del día una sola vez por cuenta (lo impone la base de datos).
 */
(function () {
  'use strict';
  const CFG = window.CORRUPTO_CONFIG || {};
  const configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase && window.supabase.createClient);
  const PENDING = 'corruptopolis.pending.v1';
  const ALIAS_RE = /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_.-]{3,20}$/;
  const INAPP = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Twitter|Line\//i.test(navigator.userAgent || '');

  let sb = null, user = null, profile = null, saveTimer = null, ui = { step: 'start', email: '', msg: '', msgKind: '', busy: false, confirmDelete: false };
  if (configured) {
    try {
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    } catch (e) { console.warn('[NET] Supabase no se pudo iniciar', e); sb = null; }
  }
  const on = () => !!sb;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const whenGame = fn => { if (window.GAME) fn(); else setTimeout(() => whenGame(fn), 60); };
  const redirectTo = () => location.origin + '/';

  /* ---------- partidas pendientes (jugadas sin cuenta o sin conexión) ---------- */
  const readPending = () => { try { return JSON.parse(localStorage.getItem(PENDING)) || []; } catch (e) { return []; } };
  const writePending = a => { try { localStorage.setItem(PENDING, JSON.stringify(a.slice(-20))); } catch (e) {} };
  const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
  function toRow(r) {
    return {
      user_id: user.id,
      seed: cut(r.seed, 16) || 'X',
      daily_day: r.daily ? (r.dia | 0) : null,
      puntos: Math.max(0, Math.round(r.puntos || 0)),
      total: Math.max(0, Math.round(r.total || 0)),
      win: !!r.win, clean: !!r.clean, purpura: !!r.purpura,
      meses: Math.max(0, Math.min(12, r.meses | 0)),
      verdict: cut(r.verdict, 60), jefe: cut(r.jefe, 60), cand: cut(r.cand, 60), partido: cut(r.partido, 80),
      memes: (r.memes || []).slice(0, 5).map(x => cut(x, 60)),
      asesores: (r.asesores || []).slice(0, 5).map(x => cut(x, 60))
    };
  }
  async function insertRun(r) {
    const { error } = await sb.from('runs').insert(toRow(r));
    if (!error) return 'ok';
    if (error.code === '23505') return 'dup';
    console.warn('[NET] runs', error);
    return 'error';
  }
  async function submitRun(r) {
    if (!on()) return 'off';
    if (!user) { const p = readPending(); p.push(r); writePending(p); return 'pending'; }
    let st = 'error';
    try { st = await insertRun(r); } catch (e) { st = 'error'; }
    if (st === 'error') { const p = readPending(); p.push(r); writePending(p); }
    return st;
  }
  async function flushPending() {
    const p = readPending(); if (!p.length || !user) return 0;
    const keep = []; let n = 0;
    for (const r of p) { let st = 'error'; try { st = await insertRun(r); } catch (e) {} if (st === 'error') keep.push(r); else if (st === 'ok') n++; }
    writePending(keep); return n;
  }

  /* ---------- progreso en la nube ---------- */
  const num = v => (typeof v === 'number' && isFinite(v) ? v : 0);
  function mergeS(a, b) {
    a = a || {}; b = b || {};
    const o = Object.assign({}, b, a);
    ['runs', 'wins', 'best', 'clean', 'xp'].forEach(k => { o[k] = Math.max(num(a[k]), num(b[k])); });
    ['seen', 'beaten', 'evos', 'secrets'].forEach(k => { o[k] = Object.assign({}, b[k] || {}, a[k] || {}); });
    ['mp', 'interest'].forEach(k => { const m = Object.assign({}, b[k] || {}); Object.entries(a[k] || {}).forEach(([x, v]) => { m[x] = Math.max(num(m[x]), num(v)); }); o[k] = m; });
    const fa = a.fam || [], fb = b.fam || []; o.fam = [0, 1, 2, 3, 4, 5].map(i => Math.max(num(fa[i]), num(fb[i])));
    const d = Object.assign({}, b.daily || {}); Object.entries(a.daily || {}).forEach(([k, v]) => { if (!d[k] || (v && v.verdict) || !d[k].verdict) d[k] = Object.assign({}, d[k], v); }); o.daily = d;
    const seenTs = new Set(); o.log = [].concat(a.log || [], b.log || []).filter(r => r && !seenTs.has(r.ts) && seenTs.add(r.ts)).sort((x, y) => num(y.ts) - num(x.ts)).slice(0, 60);
    o.tutDone = !!(a.tutDone || b.tutDone);
    return o;
  }
  async function pushProgress(data) {
    if (!user) return;
    const { error } = await sb.from('progress').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
    if (error) console.warn('[NET] progress', error);
  }
  function queueSave(S) {
    if (!on() || !user) return;
    clearTimeout(saveTimer);
    const snap = JSON.parse(JSON.stringify(S || {}));
    saveTimer = setTimeout(() => { pushProgress(snap).catch(() => {}); }, 1500);
  }
  async function pullAndMerge() {
    const { data, error } = await sb.from('progress').select('data').eq('user_id', user.id).maybeSingle();
    if (error) { console.warn('[NET] progress read', error); return; }
    const merged = mergeS(window.GAME.getS(), (data && data.data) || {});
    window.GAME.setS(merged);
    await pushProgress(merged);
  }
  async function syncDaily() {
    const n = window.GAME.dayNum();
    const { data } = await sb.from('runs').select('verdict,total,win').eq('user_id', user.id).eq('daily_day', n).limit(1);
    const r = data && data[0]; if (!r) return;
    const S = window.GAME.getS(); S.daily = S.daily || {};
    if (!S.daily[n] || !S.daily[n].verdict) { S.daily[n] = { verdict: r.verdict, total: r.total, grid: (S.daily[n] && S.daily[n].grid) || '', win: r.win }; window.GAME.setS(S); }
  }

  /* ---------- perfil ---------- */
  async function ensureProfile() {
    const { data } = await sb.from('profiles').select('alias').eq('id', user.id).maybeSingle();
    if (data && data.alias) { profile = data; return; }
    for (let i = 0; i < 6; i++) {
      const alias = 'Votante' + Math.floor(1000 + Math.random() * 9000);
      const { error } = await sb.from('profiles').upsert({ id: user.id, alias });
      if (!error) { profile = { alias }; return; }
      if (error.code !== '23505') { console.warn('[NET] profile', error); return; }
    }
  }
  async function setAlias(a) {
    a = String(a || '').trim();
    if (!ALIAS_RE.test(a)) return 'Entre 3 y 20 caracteres: letras, números, punto, guion o guion bajo. Sin espacios.';
    const { error } = await sb.from('profiles').upsert({ id: user.id, alias: a });
    if (error) return error.code === '23505' ? 'Ese alias ya lo tiene otra persona.' : 'No se pudo guardar el alias. Inténtalo de nuevo.';
    profile = { alias: a }; return null;
  }

  /* ---------- sesión ---------- */
  async function afterLogin() {
    try {
      await ensureProfile();
      await new Promise(r => whenGame(r));
      await pullAndMerge();
      const n = await flushPending();
      await syncDaily();
      window.GAME.refresh();
      if (n) {
        toast(`${n} partida${n === 1 ? '' : 's'} añadida${n === 1 ? '' : 's'} al ranking.`);
        document.querySelectorAll('.netline').forEach(l => { if (l.querySelector('[data-acct]')) l.innerHTML = `<span class="c-ok">✓ Partida guardada en el ranking como <b>${esc((profile && profile.alias) || 'tú')}</b></span>`; });
      }
    } catch (e) { console.warn('[NET] afterLogin', e); }
    paint();
  }
  if (on()) {
    sb.auth.onAuthStateChange((ev, session) => {
      const u = (session && session.user) || null;
      const changed = (u && u.id) !== (user && user.id);
      user = u;
      if (!u) profile = null;
      if (u && changed) { ui.step = 'start'; ui.msg = ''; setTimeout(afterLogin, 0); }
      paint();
    });
  }

  /* ---------- interfaz de cuenta ---------- */
  function chip() {
    const c = $('#b-acct'); if (!c) return;
    c.hidden = !on();
    c.classList.toggle('in', !!user);
    c.textContent = user ? ((profile && profile.alias) || 'Mi cuenta') : 'Entrar · Registrarse';
  }
  function toast(t) {
    let el = $('#net-toast');
    if (!el) { el = document.createElement('div'); el.id = 'net-toast'; el.className = 'net-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 4200);
  }
  const G_ICON = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.2 5.6c4.2-3.9 6.6-9.6 6.6-17z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2 1.4-4.7 2.3-8.7 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
  function view() {
    const msg = ui.msg ? `<div class="msg ${ui.msgKind}">${esc(ui.msg)}</div>` : '<div class="msg"></div>';
    const fine = `<p class="fine">Al crear una cuenta aceptas la <a href="/privacidad" target="_blank" rel="noopener">política de privacidad</a>. Solo guardamos tu correo, tu alias y tus partidas.</p>`;
    if (!on()) return `<h2>Ranking no disponible</h2><p>El juego funciona igual, pero ahora mismo no se puede entrar con cuenta.</p>`;
    if (user) {
      const alias = (profile && profile.alias) || '';
      if (ui.confirmDelete) return `<h2>¿Borrar tu cuenta?</h2>
        <p>Se borrarán tu alias, tus partidas del ranking y tu progreso guardado en la nube. Tu progreso en este navegador se queda. No se puede deshacer.</p>
        ${msg}<div class="row2"><button class="btn danger" data-net="delete-yes" ${ui.busy ? 'disabled' : ''}>Sí, borrar mi cuenta</button><button class="btn" data-net="delete-no">Cancelar</button></div>`;
      return `<h2>Tu cuenta</h2>
        <p>Has entrado como <b>${esc(user.email || 'jugador')}</b>. Tus partidas van al ranking y tu progreso se guarda en la nube.</p>
        <label for="net-alias">Alias público (sale en el ranking)</label>
        <div class="row2"><input id="net-alias" maxlength="20" value="${esc(alias)}" autocomplete="nickname"><button class="btn primary" data-net="alias" style="flex:0 0 auto" ${ui.busy ? 'disabled' : ''}>Guardar</button></div>
        ${msg}
        <div class="row2"><button class="btn" data-net="logout">Cerrar sesión</button><button class="btn danger" data-net="delete">Borrar mi cuenta</button></div>
        <p class="fine"><a href="/privacidad" target="_blank" rel="noopener">Política de privacidad</a></p>`;
    }
    const perks = `<div class="perks"><div><b>Ranking</b>Compite con todo el país y en el reto del día.</div><div><b>Nube</b>Tu nivel y tu colección en cualquier dispositivo.</div><div><b>Sin contraseña</b>Entras con un código que te llega al correo.</div></div>`;
    if (ui.step === 'code') return `<h2>Mira tu correo</h2>
      <p>Te hemos enviado un código a <b>${esc(ui.email)}</b>. Escríbelo aquí. También puedes pulsar el enlace del correo si lo abres en este mismo navegador.</p>
      <label for="net-code">Código de 6 dígitos</label>
      <input id="net-code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="······">
      ${msg}
      <button class="btn primary big" data-net="verify" ${ui.busy ? 'disabled' : ''}>Entrar ▸</button>
      <div class="row2"><button class="btn" data-net="resend" ${ui.busy ? 'disabled' : ''}>Reenviar código</button><button class="btn" data-net="back">Cambiar correo</button></div>`;
    return `<h2>Guarda tu campaña</h2>
      <p>Puedes jugar sin cuenta. Con cuenta entras en el ranking y no pierdes tu progreso.</p>
      ${perks}
      <label for="net-email">Tu correo</label>
      <input id="net-email" type="email" inputmode="email" autocomplete="email" placeholder="tu@correo.com" value="${esc(ui.email)}">
      ${msg}
      <button class="btn primary big" data-net="send" ${ui.busy ? 'disabled' : ''}>Enviarme el código ▸</button>
      ${INAPP ? `<p class="fine">Para entrar con Google, abre la página en tu navegador (menú ··· → «Abrir en el navegador»).</p>` : `<div class="sep">o</div><button class="btn gbtn" data-net="google">${G_ICON} Entrar con Google</button>`}
      ${fine}`;
  }
  function paint() {
    chip();
    const ov = $('#acct'), box = $('#acct-box'); if (!ov || ov.hidden || !box) return;
    const focusId = document.activeElement && document.activeElement.id;
    const sig = (user ? user.id + ':' + ((profile && profile.alias) || '') : 'out') + ':' + ui.step + ':' + ui.confirmDelete;
    const keep = {}; if (sig === paint._sig) ['net-email', 'net-code', 'net-alias'].forEach(id => { const el = $('#' + id); if (el) keep[id] = el.value; });
    paint._sig = sig;
    box.innerHTML = '<button class="x" data-net="close" aria-label="Cerrar">✕</button>' + view();
    Object.entries(keep).forEach(([id, v]) => { const el = $('#' + id); if (el) el.value = v; });
    const f = (focusId && $('#' + focusId)) || box.querySelector('input');
    if (f) try { f.focus(); } catch (e) {}
  }
  function openAccount() { const ov = $('#acct'); if (!ov) return; ui.confirmDelete = false; if (!user) { ui.msg = ''; } ov.hidden = false; paint(); }
  function closeAccount() { const ov = $('#acct'); if (ov) ov.hidden = true; ui.msg = ''; ui.confirmDelete = false; }

  function errText(error, fallback) {
    const m = (error && (error.message || '')) + '';
    if (error && (error.status === 429 || /rate limit|too many/i.test(m))) return 'Demasiados intentos seguidos. Espera un minuto y vuelve a probar.';
    if (/invalid.*email|email.*invalid/i.test(m)) return 'Ese correo no parece válido.';
    if (/expired|invalid.*token|token.*invalid|otp/i.test(m)) return 'El código no es correcto o ha caducado. Pide otro.';
    return fallback;
  }
  async function act(kind) {
    const busy = v => { ui.busy = v; paint(); };
    const say = (t, k) => { ui.msg = t; ui.msgKind = k || 'err'; paint(); };
    if (kind === 'close') return closeAccount();
    if (kind === 'back') { ui.step = 'start'; ui.msg = ''; return paint(); }
    if (kind === 'send' || kind === 'resend') {
      const el = $('#net-email'); const email = ((el && el.value) || ui.email || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('Escribe un correo válido.');
      ui.email = email; busy(true);
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo(), shouldCreateUser: true } });
      ui.busy = false;
      if (error) return say(errText(error, 'No se pudo enviar el correo. Inténtalo en un rato.'));
      ui.step = 'code'; return say(kind === 'resend' ? 'Código reenviado.' : 'Correo enviado. Puede tardar un minuto; mira también en spam.', 'ok');
    }
    if (kind === 'verify') {
      const token = (($('#net-code') || {}).value || '').replace(/\D/g, '');
      if (token.length < 6) return say('Escribe el código completo.');
      busy(true);
      const { error } = await sb.auth.verifyOtp({ email: ui.email, token, type: 'email' });
      ui.busy = false;
      if (error) return say(errText(error, 'No se pudo entrar. Pide otro código.'));
      ui.step = 'start'; toast('Has entrado. Guardando tu progreso…'); return say('Dentro. Guardando tu progreso…', 'ok');
    }
    if (kind === 'google') {
      busy(true);
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } });
      ui.busy = false; if (error) say(errText(error, 'No se pudo abrir Google. Prueba con el correo.'));
      return;
    }
    if (kind === 'alias') {
      busy(true); const e = await setAlias(($('#net-alias') || {}).value); ui.busy = false;
      if (e) return say(e);
      window.GAME && window.GAME.refresh(); return say('Alias guardado.', 'ok');
    }
    if (kind === 'logout') { await sb.auth.signOut(); ui.msg = ''; closeAccount(); window.GAME && window.GAME.refresh(); return; }
    if (kind === 'delete') { ui.confirmDelete = true; ui.msg = ''; return paint(); }
    if (kind === 'delete-no') { ui.confirmDelete = false; ui.msg = ''; return paint(); }
    if (kind === 'delete-yes') {
      busy(true);
      const { error } = await sb.rpc('delete_my_account');
      ui.busy = false;
      if (error) { console.warn('[NET] delete', error); return say('No se pudo borrar la cuenta. Escríbenos y la borramos a mano.'); }
      await sb.auth.signOut(); ui.confirmDelete = false; closeAccount(); window.GAME && window.GAME.refresh(); return;
    }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-net]'); if (b) { e.preventDefault(); act(b.dataset.net); return; }
    const ov = $('#acct'); if (ov && !ov.hidden && e.target === ov) closeAccount();
  });
  document.addEventListener('keydown', e => {
    const ov = $('#acct'); if (!ov || ov.hidden) return;
    e.stopImmediatePropagation(); // con la ventana abierta, las teclas no llegan al juego
    if (e.key === 'Escape') { e.preventDefault(); closeAccount(); return; }
    if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') {
      e.preventDefault();
      act(e.target.id === 'net-email' ? 'send' : e.target.id === 'net-code' ? 'verify' : 'alias');
    }
  }, true);

  /* ---------- lecturas públicas ---------- */
  async function ranking(tab, day) {
    let q = tab === 'day' ? sb.from('ranking_diario').select('*').eq('daily_day', day) : sb.from('ranking_universal').select('*');
    const { data, error } = await q.order('puntos', { ascending: false }).limit(100);
    if (error) throw error;
    return data || [];
  }
  async function dailyStats(day) {
    if (!on()) return null;
    const { data, error } = await sb.from('ranking_diario').select('total,win').eq('daily_day', day).order('total', { ascending: false }).limit(1000);
    if (error || !data) return null;
    return { n: data.length, wins: data.filter(r => r.win).length, best: data.length ? data[0].total : 0 };
  }
  async function interest(opcion) {
    if (!on()) return;
    try { await sb.from('interes').insert({ opcion: cut(opcion, 20), user_id: user ? user.id : null }); } catch (e) {}
  }

  window.NET = {
    configured: on(),
    userId: () => (user ? user.id : null),
    alias: () => (profile && profile.alias) || '',
    submitRun, queueSave, ranking, dailyStats, interest, openAccount,
    _mergeS: mergeS
  };
  document.addEventListener('DOMContentLoaded', chip);
})();
