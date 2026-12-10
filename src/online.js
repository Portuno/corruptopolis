/* Corruptópolis · capa online (Supabase)
 * Cuentas opcionales: el juego funciona igual sin cuenta y sin conexión.
 * Con cuenta: usuario público, partidas en el ranking, progreso guardado en la nube
 * y reto del día una sola vez por cuenta (lo impone la base de datos).
 * Auth: usuario y contraseña, o el correo si se dejó al registrarse.
 * El correo es opcional y no hay que confirmarlo.
 * Sin cuenta: al terminar una partida se abre una sesión anónima de Supabase y la partida entra
 * en el ranking como «Anónimo». Si luego se registra o entra, esas partidas pasan a su cuenta.
 */
(function () {
  'use strict'; // i18n: no
  // textos para personas: catálogos de /i18n (claves net.*), en el idioma del jugador
  const T = (k, v) => (window.CORRUPTO_I18N ? CORRUPTO_I18N.t(k, v) : k);
  const CFG = window.CORRUPTO_CONFIG || {};
  const configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase && window.supabase.createClient);
  const PENDING = 'corruptopolis.pending.v1';
  const ANON = 'corruptopolis.anon.v1'; // partidas subidas como anónimo (para llevarlas a la cuenta real)
  const ALIAS_RE = /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_.-]{3,20}$/;

  let sb = null, user = null, profile = null, saveTimer = null, ui = { step: 'login', msg: '', msgKind: '', busy: false, confirmDelete: false };
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (configured) {
    try {
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    } catch (e) { console.warn('[NET] Supabase no se pudo iniciar', e); sb = null; }
  }
  const on = () => !!sb;
  const isAnon = () => !!(user && user.is_anonymous);
  const real = () => !!(user && !user.is_anonymous);
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const whenGame = fn => { if (window.GAME) fn(); else setTimeout(() => whenGame(fn), 60); };

  /* ---------- partidas pendientes (jugadas sin cuenta o sin conexión) ---------- */
  const readPending = () => { try { return JSON.parse(localStorage.getItem(PENDING)) || []; } catch (e) { return []; } };
  const writePending = a => { try { localStorage.setItem(PENDING, JSON.stringify(a.slice(-20))); } catch (e) {} };
  const readAnon = () => { try { return JSON.parse(localStorage.getItem(ANON)) || []; } catch (e) { return []; } };
  const writeAnon = a => { try { localStorage.setItem(ANON, JSON.stringify(a.slice(-20))); } catch (e) {} };
  const sameRun = (a, b) => a && b && a.ts === b.ts && a.seed === b.seed;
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
    if (!error) { if (isAnon()) writeAnon(readAnon().concat([r])); return 'ok'; }
    if (error.code === '23505') return 'dup';
    console.warn('[NET] runs', error);
    return 'error';
  }
  // Sesión anónima de Supabase (hay que activar «Allow anonymous sign-ins»). Si no está activada, la partida queda pendiente.
  let anonP = null;
  function ensureAnon() {
    if (user) return Promise.resolve(true);
    if (!anonP) anonP = sb.auth.signInAnonymously().then(({ data, error }) => {
      if (error || !data || !data.user) { console.warn('[NET] anónimo', error); return false; }
      user = data.user; return true;
    }).catch(() => false).finally(() => { anonP = null; });
    return anonP;
  }
  async function submitRun(r) {
    if (!on()) return 'off';
    if (!user) {
      const p = readPending(); p.push(r); writePending(p);
      if (!(await ensureAnon())) return 'pending';
      await flushPending();
      return readPending().some(x => sameRun(x, r)) ? 'pending' : 'anon';
    }
    let st = 'error';
    try { st = await insertRun(r); } catch (e) { st = 'error'; }
    if (st === 'error') { const p = readPending(); p.push(r); writePending(p); }
    return st === 'ok' && isAnon() ? 'anon' : st;
  }
  let flushing = null;
  function flushPending() {
    if (flushing) return flushing;
    flushing = (async () => {
      const p = readPending(); if (!p.length || !user) return 0;
      const keep = []; let n = 0;
      for (const r of p) { let st = 'error'; try { st = await insertRun(r); } catch (e) {} if (st === 'error') keep.push(r); else if (st === 'ok') n++; }
      writePending(keep.concat(readPending().filter(x => !p.some(y => sameRun(x, y))))); return n;
    })().finally(() => { flushing = null; });
    return flushing;
  }
  // Antes de entrar o registrarse con una cuenta real: las partidas anónimas vuelven a pendientes
  // (para subirlas a la cuenta) y la cuenta anónima se borra, así no salen repetidas en el ranking.
  async function dropAnon() {
    if (!isAnon()) return;
    const a = readAnon();
    writePending(readPending().concat(a.filter(x => !readPending().some(y => sameRun(x, y)))));
    writeAnon([]);
    try { await sb.rpc('delete_my_account'); } catch (e) {}
    try { await sb.auth.signOut(); } catch (e) {}
    user = null;
  }

  /* ---------- progreso en la nube ---------- */
  const num = v => (typeof v === 'number' && isFinite(v) ? v : 0);
  function mergeS(a, b) {
    a = a || {}; b = b || {};
    const o = Object.assign({}, b, a);
    ['runs', 'wins', 'best', 'clean'].forEach(k => { o[k] = Math.max(num(a[k]), num(b[k])); });
    const xpOf = s => s.xpVer ? num(s.xp) : Math.round(num(s.xp) / 700);
    o.xp = Math.max(xpOf(a), xpOf(b));
    o.xpVer = 1;
    ['seen', 'beaten', 'evos', 'secrets'].forEach(k => { o[k] = Object.assign({}, b[k] || {}, a[k] || {}); });
    ['mp', 'interest'].forEach(k => { const m = Object.assign({}, b[k] || {}); Object.entries(a[k] || {}).forEach(([x, v]) => { m[x] = Math.max(num(m[x]), num(v)); }); o[k] = m; });
    const fa = a.fam || [], fb = b.fam || []; o.fam = [0, 1, 2, 3, 4, 5].map(i => Math.max(num(fa[i]), num(fb[i])));
    const d = Object.assign({}, b.daily || {}); Object.entries(a.daily || {}).forEach(([k, v]) => { if (!d[k] || (v && v.verdict) || !d[k].verdict) d[k] = Object.assign({}, d[k], v); }); o.daily = d;
    const seenTs = new Set(); o.log = [].concat(a.log || [], b.log || []).filter(r => r && !seenTs.has(r.ts) && seenTs.add(r.ts)).sort((x, y) => num(y.ts) - num(x.ts)).slice(0, 60);
    o.tutDone = !!(a.tutDone || b.tutDone);
    // cada lado se normaliza antes de mezclar: un guardado antiguo con partidas cuenta como formación hecha
    const campOf = s => s.campV ? num(s.camp) : ((num(s.runs) > 0 || s.tutDone || num(s.xp) > 0) ? 3 : num(s.camp));
    o.camp = Math.max(campOf(a), campOf(b)); o.campV = 1;
    return o;
  }
  async function pushProgress(data) {
    if (!real()) return;
    const { error } = await sb.from('progress').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
    if (error) console.warn('[NET] progress', error);
  }
  function queueSave(S) {
    if (!on() || !real()) return;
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
    const { data } = await sb.from('runs').select('verdict,total,win').eq('user_id', user.id).eq('daily_day', n).limit(1); // i18n: no
    const r = data && data[0]; if (!r) return;
    const S = window.GAME.getS(); S.daily = S.daily || {};
    if (!S.daily[n] || !S.daily[n].verdict) { S.daily[n] = { verdict: r.verdict, total: r.total, grid: (S.daily[n] && S.daily[n].grid) || '', win: r.win }; window.GAME.setS(S); }
  }

  /* ---------- perfil ---------- */
  function contactEmail() {
    const meta = (user && user.user_metadata) || {};
    const saved = String(meta.contact_email || '').trim();
    if (saved) return saved;
    const authMail = String((user && user.email) || '');
    if (authMail && !/@cuenta\.invalid$/i.test(authMail)) return authMail;
    return '';
  }
  async function ensureProfile() {
    const { data } = await sb.from('profiles').select('alias').eq('id', user.id).maybeSingle();
    if (data && data.alias) { profile = data; return; }
    const wanted = String((user.user_metadata && user.user_metadata.username) || '').trim();
    if (ALIAS_RE.test(wanted)) {
      const { error } = await sb.from('profiles').upsert({ id: user.id, alias: wanted });
      if (!error) { profile = { alias: wanted }; return; }
      if (error.code !== '23505') { console.warn('[NET] profile', error); return; }
    }
    for (let i = 0; i < 6; i++) {
      const alias = T('net.alias_anon') + Math.floor(1000 + Math.random() * 9000);
      const { error } = await sb.from('profiles').upsert({ id: user.id, alias });
      if (!error) { profile = { alias }; return; }
      if (error.code !== '23505') { console.warn('[NET] profile', error); return; }
    }
  }
  function displayName() {
    const fromProfile = profile && profile.alias;
    const fromMeta = user && user.user_metadata && String(user.user_metadata.username || '').trim();
    return fromProfile || fromMeta || '';
  }

  /* ---------- sesión ---------- */
  async function afterLogin() {
    if (isAnon()) { paint(); return; } // el anónimo no tiene perfil ni progreso en la nube: sale como «Anónimo»
    try {
      await ensureProfile();
      await new Promise(r => whenGame(r));
      await pullAndMerge();
      const n = await flushPending();
      await syncDaily();
      window.GAME.refresh();
      if (n) {
        toast(T('net.anadidas', { n }));
        document.querySelectorAll('.netline').forEach(l => { if (l.querySelector('[data-acct]')) l.innerHTML = `<span class="c-ok">${T('net.guardada', { alias: esc((profile && profile.alias) || T('net.tu')) })}</span>`; });
      }
    } catch (e) { console.warn('[NET] afterLogin', e); }
    avisarCuenta();
    paint();
  }
  // Otras partes del juego (memes, medición) escuchan este aviso cuando entra o sale una cuenta
  function avisarCuenta() { try { window.dispatchEvent(new Event('corrupto:cuenta')); } catch (e) {} }
  async function token() {
    if (!on() || !real()) return '';
    try { const { data } = await sb.auth.getSession(); return (data && data.session && data.session.access_token) || ''; } catch (e) { return ''; }
  }
  if (on()) {
    sb.auth.onAuthStateChange((ev, session) => {
      const u = (session && session.user) || null;
      const changed = (u && u.id) !== (user && user.id);
      user = u;
      if (!u) profile = null;
      if (u && changed) { ui.step = 'login'; ui.msg = ''; setTimeout(afterLogin, 0); }
      if (changed) avisarCuenta();
      paint();
    });
  }

  /* ---------- interfaz de cuenta ---------- */
  function chip() {
    const box = $('#home-prof'), out = $('#home-out'), inn = $('#home-in');
    if (!box || !out || !inn) return;
    const show = on();
    box.hidden = !show;
    if (!show) return;
    const alias = displayName();
    box.classList.toggle('in', real());
    out.hidden = real();
    inn.hidden = !real();
    if (!real()) return;
    const name = $('#home-name'), sub = $('#home-sub');
    const mail = contactEmail();
    if (name) name.textContent = alias || T('ui.casa.mi-cuenta');
    if (sub) sub.textContent = mail ? T('net.en_nube_mail', { mail }) : T('net.en_nube');
  }
  function toast(t) {
    let el = $('#net-toast');
    if (!el) { el = document.createElement('div'); el.id = 'net-toast'; el.className = 'net-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 4200);
  }
  function view() {
    const msg = ui.msg ? `<div class="msg ${ui.msgKind}">${esc(ui.msg)}</div>` : '<div class="msg"></div>';
    const fine = `<p class="fine">${T('net.fine', { link: `<a href="/privacidad" target="_blank" rel="noopener">${T('net.politica')}</a>` })}</p>`;
    if (!on()) return `<h2>${T('net.no_disp_t')}</h2><p>${T('net.no_disp')}</p>`;
    if (real()) {
      const alias = displayName();
      const mail = contactEmail();
      if (ui.confirmDelete) return `<h2>${T('net.borrar_t')}</h2>
        <p>${T('net.borrar_txt')}</p>
        ${msg}<div class="row2"><button class="btn danger" data-net="delete-yes" ${ui.busy ? 'disabled' : ''}>${T('net.borrar_si')}</button><button class="btn" data-net="delete-no">${T('net.cancelar')}</button></div>`;
      return `<h2>${T('net.tu_cuenta')}</h2>
        <p>${T('net.entraste', { alias: esc(alias || T('net.jugador')) })}${mail ? T('net.correo', { mail: esc(mail) }) : ''}.</p>
        <p>${T('net.ese_usuario')}</p>
        ${msg}
        <div class="row2"><button class="btn" data-net="logout">${T('net.cerrar_sesion')}</button><button class="btn danger" data-net="delete">${T('net.borrar')}</button></div>
        <p class="fine"><a href="/privacidad" target="_blank" rel="noopener">${T('net.politica_may')}</a></p>`;
    }
    const perks = `<div class="perks"><div><b>${T('net.perk.ranking_t')}</b>${T('net.perk.ranking')}</div><div><b>${T('net.perk.nube_t')}</b>${T('net.perk.nube')}</div><div><b>${T('net.perk.auth_t')}</b>${T('net.perk.auth')}</div></div>`;
    const tabs = `<div class="tabs" role="tablist"><button class="btn ${ui.step === 'register' ? '' : 'primary'}" data-net="tab-login" role="tab">${T('net.tab_entrar')}</button><button class="btn ${ui.step === 'register' ? 'primary' : ''}" data-net="tab-register" role="tab">${T('net.tab_registro')}</button></div>`;
    const head = `<h2>${T('net.head_t')}</h2><p>${T('net.head')}</p>${perks}${tabs}`;
    if (ui.step === 'register') return `${head}
      <label for="net-user">${T('net.usuario')}</label>
      <input id="net-user" maxlength="20" autocomplete="username" placeholder="${T('net.usuario_ph')}">
      <label for="net-pass">${T('net.contrasena')}</label>
      <input id="net-pass" type="password" autocomplete="new-password" placeholder="${T('net.contrasena_ph')}">
      <p class="fine">${T('net.anotala')}</p>
      <label for="net-email">${T('net.correo_l')} <span class="opt">${T('net.opcional')}</span></label>
      <input id="net-email" type="email" inputmode="email" autocomplete="email" placeholder="${T('net.correo_ph')}">
      <p class="fine">${T('net.correo_fine')}</p>
      ${msg}
      <button class="btn primary big" data-net="register" ${ui.busy ? 'disabled' : ''}>${T('net.crear')}</button>
      ${fine}`;
    return `${head}
      <label for="net-ident">${T('net.ident')}</label>
      <input id="net-ident" autocomplete="username" placeholder="${T('net.ident_ph')}">
      <label for="net-pass">${T('net.contrasena')}</label>
      <input id="net-pass" type="password" autocomplete="current-password">
      ${msg}
      <button class="btn primary big" data-net="login" ${ui.busy ? 'disabled' : ''}>${T('net.entrar_btn')}</button>
      ${fine}`;
  }
  function paint() {
    chip();
    const ov = $('#acct'), box = $('#acct-box'); if (!ov || ov.hidden || !box) return;
    const focusId = document.activeElement && document.activeElement.id;
    const sig = (real() ? user.id + ':' + ((profile && profile.alias) || '') : 'out') + ':' + ui.step + ':' + ui.confirmDelete;
    const keep = {}; if (sig === paint._sig) ['net-ident', 'net-user', 'net-pass', 'net-email'].forEach(id => { const el = $('#' + id); if (el) keep[id] = { v: el.value, s: el.selectionStart, e: el.selectionEnd }; });
    paint._sig = sig;
    box.innerHTML = '<button class="x" data-net="close" aria-label="Cerrar">✕</button>' + view();
    Object.entries(keep).forEach(([id, k]) => { const el = $('#' + id); if (!el) return; el.value = k.v; try { el.setSelectionRange(k.s, k.e); } catch (e) {} });
    const f = (focusId && $('#' + focusId)) || box.querySelector('input');
    if (f) try { f.focus(); } catch (e) {}
  }
  function openAccount(step) {
    const ov = $('#acct'); if (!ov) return;
    ui.confirmDelete = false;
    if (!real()) {
      ui.msg = '';
      ui.step = step === 'register' ? 'register' : 'login';
    }
    ov.hidden = false;
    paint();
  }
  function closeAccount() { const ov = $('#acct'); if (ov) ov.hidden = true; ui.msg = ''; ui.confirmDelete = false; }

  function errText(error, fallback) {
    const m = (error && (error.message || '')) + '';
    if (error && (error.status === 429 || /rate limit|too many/i.test(m))) return T('net.err.muchos');
    if (/username_taken|already registered|already been registered|user already/i.test(m)) return T('net.err.usuario_existe');
    if (/email_taken/i.test(m)) return T('net.err.correo_existe');
    if (/email_invalid|invalid email|unable to validate email/i.test(m)) return T('net.err.correo_invalido');
    if (/password/i.test(m) && /at least|weak|short|6/i.test(m)) return T('net.err.pass_corta');
    if (/invalid login|invalid credentials|invalid_credentials/i.test(m)) return T('net.err.credenciales');
    if (/email not confirmed/i.test(m)) return T('net.err.confirmar');
    if (/signup_available|resolve_login|schema cache|PGRST202|could not find the function/i.test(m)) return T('net.err.migracion');
    return fallback;
  }
  function authMail() {
    const id = (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(16) + Math.random().toString(16).slice(2));
    return id + '@cuenta.invalid'; // i18n: no (dominio técnico)
  }
  async function act(kind) {
    const busy = v => { ui.busy = v; paint(); };
    const say = (t, k) => { ui.msg = t; ui.msgKind = k || 'err'; paint(); };
    const field = id => (($('#' + id) || {}).value || '');
    if (kind === 'close') return closeAccount();
    if (kind === 'tab-login') { ui.step = 'login'; ui.msg = ''; return paint(); }
    if (kind === 'tab-register') { ui.step = 'register'; ui.msg = ''; return paint(); }
    if (kind === 'login') {
      const ident = field('net-ident').trim();
      const password = field('net-pass');
      if (!ident || !password) return say(T('net.err.faltan'));
      busy(true);
      await dropAnon();
      const { data: email, error: rerr } = await sb.rpc('resolve_login', { ident });
      if (rerr || !email) { ui.busy = false; return say(errText(rerr, T('net.err.no_entrar'))); }
      const { error } = await sb.auth.signInWithPassword({ email, password });
      ui.busy = false;
      if (error) return say(errText(error, T('net.err.credenciales')));
      closeAccount();
      toast(T('net.entraste_toast'));
      return;
    }
    if (kind === 'register') {
      const username = field('net-user').trim();
      const password = field('net-pass');
      const email = field('net-email').trim().toLowerCase();
      if (!ALIAS_RE.test(username)) return say(T('net.err.usuario_formato'));
      if (password.length < 6 || password.length > 72) return say(T('net.err.pass_largo'));
      if (email && (!EMAIL_RE.test(email) || /@cuenta\.invalid$/i.test(email))) return say(T('net.err.correo_invalido'));
      busy(true);
      const { data: avail, error: avErr } = await sb.rpc('signup_available', { p_username: username, p_email: email });
      if (avErr) { ui.busy = false; return say(errText(avErr, T('net.err.no_crear'))); }
      if (avail === 'username') { ui.busy = false; return say(T('net.err.usuario_existe')); }
      if (avail === 'email') { ui.busy = false; return say(T('net.err.correo_existe')); }
      if (avail !== 'ok') { ui.busy = false; return say(avail === 'bad_email' ? T('net.err.correo_invalido') : T('net.err.usuario_formato')); }
      await dropAnon();
      const emailAuth = authMail();
      const { data, error } = await sb.auth.signUp({
        email: emailAuth,
        password,
        options: { data: email ? { username, contact_email: email } : { username } }
      });
      let session = data && data.session;
      let signErr = error;
      if (!session) {
        const second = await sb.auth.signInWithPassword({ email: emailAuth, password });
        session = second.data && second.data.session;
        if (!session && !signErr) signErr = second.error;
      }
      ui.busy = false;
      if (!session) return say(errText(signErr, T('net.err.no_crear_confirm')));
      closeAccount();
      toast(T('net.creada'));
      return;
    }
    if (kind === 'logout') { await sb.auth.signOut(); ui.step = 'login'; ui.msg = ''; closeAccount(); window.GAME && window.GAME.refresh(); return; }
    if (kind === 'delete') { ui.confirmDelete = true; ui.msg = ''; return paint(); }
    if (kind === 'delete-no') { ui.confirmDelete = false; ui.msg = ''; return paint(); }
    if (kind === 'delete-yes') {
      busy(true);
      // Primero las imágenes de tus memes (el almacén no se borra solo con la cuenta)
      try { const t = await token(); if (t) await fetch('/api/memes?accion=borrar', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: '{}' }); } catch (e) {} // i18n: no (petición)
      const { error } = await sb.rpc('delete_my_account');
      ui.busy = false;
      if (error) { console.warn('[NET] delete', error); return say(T('net.err.no_borrar')); }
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
      if (!real()) act(ui.step === 'register' ? 'register' : 'login');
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
    const { data, error } = await sb.from('ranking_diario').select('total,win').eq('daily_day', day).order('total', { ascending: false }).limit(1000); // i18n: no
    if (error || !data) return null;
    return { n: data.length, wins: data.filter(r => r.win).length, best: data.length ? data[0].total : 0 };
  }
  async function interest(opcion) {
    if (!on()) return;
    try { await sb.from('interes').insert({ opcion: cut(opcion, 20), user_id: user ? user.id : null }); } catch (e) {}
  }

  /* ---------- foro: uno mundial y uno por bandera (sql/009_foro.sql) ---------- */
  // Los errores llegan como códigos (foro_rapido, foro_enlaces…): la pantalla los traduce con las claves foro.error.*
  function foroError(error) {
    const m = String((error && (error.message || error.details || error.hint)) || '');
    const c = (m.match(/foro_[a-z_]+/) || [''])[0];
    if (c) return c;
    if (error && (['42P01', '42883', 'PGRST202', 'PGRST205'].includes(error.code) || /does not exist|schema cache/i.test(m))) return 'foro_cerrado';
    return 'foro_error';
  }
  const foroFallo = e => { const x = new Error(foroError(e)); x.original = e; return x; };
  const foro = {
    async leer(sala, antes) {
      if (!on()) throw new Error('foro_sin_red');
      let q = sb.from('foro_mensajes').select('id,sala,user_id,alias,bandera,texto,creado').eq('sala', sala).order('id', { ascending: false }).limit(40); // i18n: no
      if (antes) q = q.lt('id', antes);
      const { data, error } = await q;
      if (error) throw foroFallo(error);
      return data || [];
    },
    async publicar(sala, texto, bandera) {
      if (!on()) throw new Error('foro_sin_red');
      if (!real()) throw new Error('foro_solo_cuentas');
      const { data, error } = await sb.rpc('foro_publicar', { p_sala: sala, p_texto: cut(texto, 600), p_bandera: bandera || null });
      if (error) throw foroFallo(error);
      return (Array.isArray(data) ? data[0] : data) || null;
    },
    async borrar(id) {
      const { error } = await sb.rpc('foro_borrar', { p_id: id });
      if (error) throw foroFallo(error);
    },
    async denunciar(id, motivo) {
      if (!real()) throw new Error('foro_solo_cuentas');
      const { data, error } = await sb.rpc('foro_denunciar', { p_id: id, p_motivo: motivo ? cut(motivo, 40) : null });
      if (error) throw foroFallo(error);
      return data;
    },
    // La bandera con la que la cuenta escribe en el foro (la de la base; puede ir hasta 7 días por detrás de la del juego)
    async miBandera() {
      if (!on() || !real()) return '';
      try { const { data } = await sb.from('profiles').select('grupo').eq('id', user.id).maybeSingle(); return (data && data.grupo) || ''; } catch (e) { return ''; }
    },
    // Mensajes nuevos en tiempo real; devuelve la función para dejar de escuchar
    escuchar(sala, cb) {
      if (!on() || typeof sb.channel !== 'function') return () => {};
      try {
        const ch = sb.channel('foro-' + sala + '-' + Math.random().toString(36).slice(2, 8))
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'foro_mensajes', filter: 'sala=eq.' + sala }, p => { if (p && p.new && p.new.estado !== 'oculto') cb(p.new); }) // i18n: no
          .subscribe();
        return () => { try { sb.removeChannel(ch); } catch (e) {} };
      } catch (e) { return () => {}; }
    }
  };

  window.NET = {
    configured: on(),
    userId: () => (user ? user.id : null),
    alias: () => (real() && profile && profile.alias) || '',
    anonimo: isAnon,
    real, token,
    submitRun, queueSave, ranking, dailyStats, interest, openAccount, foro,
    _mergeS: mergeS
  };
  document.addEventListener('DOMContentLoaded', chip);
})();
