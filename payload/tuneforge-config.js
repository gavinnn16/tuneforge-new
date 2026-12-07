/* TuneForge in-app settings: extensions, CSS snippets, colours (real Spotify design tokens) and profiles. Local only, no network. */
(function () {
  var W = window, D = document, T = W.TuneForge || (W.TuneForge = {}), M = W.TuneForgeManifest || { extensions: [], snippets: [] };
  var CK = 'tuneforge:config', PK = 'tuneforge:profiles';
  /* Branding core is a required TuneForge component. If it is removed, settings fail closed. */
  if (!T.brandingCore || typeof T.brandingCore.createFooter !== 'function') throw new Error('Required TuneForge branding core is missing.');
  if (T.mark) T.mark('config');
  /* [token, label, default]; tokens and defaults taken from the real 1.3.11 CSS (.encore-dark-theme). */
  var TOKENS = [['background-base', 'Background', '#121212'], ['background-highlight', 'Background hover', '#1f1f1f'], ['background-press', 'Background pressed', '#000000'],
    ['background-elevated-highlight', 'Cards hover', '#2a2a2a'], ['background-elevated-press', 'Cards pressed', '#191919'], ['text-base', 'Text', '#ffffff'],
    ['text-subdued', 'Subtext', '#b3b3b3'], ['essential-bright-accent', 'Accent', '#1ed760'], ['text-bright-accent', 'Accent text', '#1ed760'],
    ['essential-subdued', 'Subdued icons', '#7c7c7c'], ['decorative-subdued', 'Dividers', '#292929'],
    ['spice-star', 'StarryNight stars', '#ffffff'], ['spice-star-glow', 'Star glow', '#ffffff'],
    ['spice-shooting-star', 'Shooting stars', '#ffffff'], ['spice-shooting-star-glow', 'Shooting star glow', '#ffffff'],
    ['spice-main', 'StarryNight main', '#000000'], ['spice-main-elevated', 'StarryNight elevated', '#152238'],
    ['spice-card', 'StarryNight cards', '#152238'], ['spice-sidebar', 'StarryNight sky', '#142b44'],
    ['spice-sidebar-alt', 'StarryNight upper sky', '#000000'], ['spice-text', 'StarryNight text', '#ffffff'],
    ['spice-subtext', 'StarryNight subtext', '#adb5bd'], ['spice-button-active', 'StarryNight active button', '#fff3c4'],
    ['spice-button', 'StarryNight button', '#fff3c4'], ['spice-button-disabled', 'StarryNight disabled button', '#000000'],
    ['spice-highlight', 'StarryNight highlight', '#191919'], ['spice-highlight-elevated', 'StarryNight elevated highlight', '#152238'],
    ['spice-shadow', 'StarryNight shadow', '#000000'], ['spice-selected-row', 'StarryNight selected row', '#ffffff'],
    ['spice-misc', 'StarryNight misc', '#7f7f7f'], ['spice-notification-error', 'StarryNight error', '#e22134'],
    ['spice-notification', 'StarryNight notification', '#4687d6'], ['spice-tab-active', 'StarryNight active tab', '#333333'],
    ['spice-player', 'StarryNight player', '#181818']];
  var PRESETS = {
    'Spotify default': {},
    'Amoled black': { 'background-base': '#000000', 'background-highlight': '#0a0a0a', 'background-elevated-highlight': '#141414', 'background-elevated-press': '#050505', 'decorative-subdued': '#1a1a1a' },
    'Midnight blue': { 'background-base': '#0b1220', 'background-highlight': '#131c30', 'background-press': '#070b14', 'background-elevated-highlight': '#1a2540', 'background-elevated-press': '#0f1729', 'essential-bright-accent': '#4da3ff', 'text-bright-accent': '#4da3ff', 'decorative-subdued': '#1f2a44' },
    'Rose': { 'background-base': '#1a1014', 'background-highlight': '#2a1820', 'background-press': '#0e0709', 'background-elevated-highlight': '#3a2029', 'background-elevated-press': '#22121a', 'essential-bright-accent': '#ff6b9d', 'text-bright-accent': '#ff6b9d', 'decorative-subdued': '#3a2029' },
    'StarryNight — Base': { 'spice-star':'#ffffff','spice-star-glow':'#ffffff','spice-shooting-star':'#ffffff','spice-shooting-star-glow':'#ffffff','spice-main':'#000000','spice-main-elevated':'#152238','spice-card':'#152238','spice-sidebar':'#142b44','spice-sidebar-alt':'#000000','spice-text':'#ffffff','spice-subtext':'#adb5bd','spice-button-active':'#fff3c4','spice-button':'#fff3c4','spice-highlight':'#191919','spice-highlight-elevated':'#152238','background-base':'#07111f','background-highlight':'#152238','essential-bright-accent':'#fff3c4' },
    'StarryNight — Cotton Candy': { 'spice-star':'#ffffff','spice-star-glow':'#ffffff','spice-shooting-star':'#ffffff','spice-shooting-star-glow':'#ffffff','spice-main':'#000000','spice-main-elevated':'#9f45b0','spice-card':'#9f45b0','spice-sidebar':'#509be1','spice-sidebar-alt':'#ff71b2','spice-text':'#ffffff','spice-subtext':'#fff4f4','spice-button-active':'#d3e9ff','spice-button':'#d3e9ff','spice-highlight':'#a763b6','spice-highlight-elevated':'#7f78be','background-base':'#25122f','background-highlight':'#542d68','essential-bright-accent':'#d3e9ff' },
    'StarryNight — Forest': { 'spice-star':'#ffffff','spice-star-glow':'#ffffff','spice-shooting-star':'#ffffff','spice-shooting-star-glow':'#ffffff','spice-main':'#000000','spice-main-elevated':'#011502','spice-card':'#011502','spice-sidebar':'#14442b','spice-sidebar-alt':'#000000','spice-text':'#ffffff','spice-subtext':'#adb5bd','spice-button-active':'#9893da','spice-button':'#c4c6ff','spice-highlight':'#191919','spice-highlight-elevated':'#011502','background-base':'#06140b','background-highlight':'#102719','essential-bright-accent':'#c4c6ff' },
    'StarryNight — Galaxy': { 'spice-star':'#ffffff','spice-star-glow':'#ffffff','spice-shooting-star':'#ffffff','spice-shooting-star-glow':'#ffffff','spice-main':'#000000','spice-main-elevated':'#9f45b0','spice-card':'#9f45b0','spice-sidebar':'#b133c9','spice-sidebar-alt':'#00076f','spice-text':'#ffe4f2','spice-subtext':'#ffffff','spice-button-active':'#fff3c4','spice-button':'#fff3c4','spice-highlight':'#9d00ff','spice-highlight-elevated':'#9d00ff','background-base':'#09052a','background-highlight':'#26105b','essential-bright-accent':'#fff3c4' },
    'StarryNight — Orange': { 'spice-star':'#ffe234','spice-star-glow':'#fff3ad','spice-shooting-star':'#fff099','spice-shooting-star-glow':'#fffcea','spice-main':'#000000','spice-main-elevated':'#e69138','spice-card':'#c37728','spice-sidebar':'#e69138','spice-sidebar-alt':'#000000','spice-text':'#ffffff','spice-subtext':'#ffffff','spice-button-active':'#e06666','spice-button':'#fbe39b','spice-highlight':'#191919','spice-highlight-elevated':'#e69138','background-base':'#261306','background-highlight':'#60300b','essential-bright-accent':'#fbe39b' },
    'StarryNight — Sky': { 'spice-star':'#ffffff','spice-star-glow':'#ffffff','spice-shooting-star':'#ffffff','spice-shooting-star-glow':'#ffffff','spice-main':'#000000','spice-main-elevated':'#6b94f5','spice-card':'#6b94f5','spice-sidebar':'#62cff4','spice-sidebar-alt':'#1e48a9','spice-text':'#ffffff','spice-subtext':'#040a18','spice-button-active':'#fff3c4','spice-button':'#fff3c4','spice-highlight':'#95b3f8','spice-highlight-elevated':'#aac2f9','background-base':'#071c46','background-highlight':'#173d7d','essential-bright-accent':'#fff3c4' },
    'StarryNight — Sunrise': { 'spice-star':'#ffffff','spice-star-glow':'#ffffff','spice-shooting-star':'#ffffff','spice-shooting-star-glow':'#ffffff','spice-main':'#000000','spice-main-elevated':'#c49c48','spice-card':'#c49c48','spice-sidebar':'#f83d41','spice-sidebar-alt':'#ffae41','spice-text':'#ffffff','spice-subtext':'#e0e0e0','spice-button-active':'#fff3c4','spice-button':'#fff3c4','spice-highlight':'#191919','spice-highlight-elevated':'#c49c48','background-base':'#35100b','background-highlight':'#692016','essential-bright-accent':'#fff3c4' }
  };
  var HEX = /^#[0-9a-fA-F]{6}$/, ID = /^[\w-]{1,40}$/;
  function load(k, d) { try { var v = JSON.parse(W.localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { W.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* Whitelist sanitiser: used for stored config AND for imported profiles, so pasted JSON can never inject CSS or unknown keys. */
  function clean(c) {
    var o = { extensions: {}, snippets: {}, colors: {}, installed: {} }; c = c && typeof c === 'object' ? c : {};
    ['extensions', 'snippets'].forEach(function (g) { var s = c[g] && typeof c[g] === 'object' ? c[g] : {}; Object.keys(s).forEach(function (id) { if (ID.test(id) && typeof s[id] === 'boolean') o[g][id] = s[id]; }); });
    var col = c.colors && typeof c.colors === 'object' ? c.colors : {};
    TOKENS.forEach(function (t) { if (typeof col[t[0]] === 'string' && HEX.test(col[t[0]])) o.colors[t[0]] = col[t[0]].toLowerCase(); });
    if (typeof c.badge === 'boolean') o.badge = c.badge;
    if (typeof c.branding === 'boolean') o.branding = c.branding;
    if (typeof c.freeStatus === 'boolean') o.freeStatus = c.freeStatus;
    if (typeof c.theme === 'string' && ID.test(c.theme)) o.theme = c.theme;
    var inst = c.installed && typeof c.installed === 'object' ? c.installed : {}; Object.keys(inst).forEach(function (id) { if (ID.test(id) && typeof inst[id] === 'string' && /^[\w.+-]{1,20}$/.test(inst[id])) o.installed[id] = inst[id]; });
    return o;
  }
  function colorCss(colors) {
    var l = []; TOKENS.forEach(function (t) { var v = colors[t[0]]; if (v && HEX.test(v)) l.push('--' + t[0] + ':' + v + ' !important;'); });
    return l.length ? '.encore-dark-theme,.encore-dark-theme .encore-base-set{' + l.join('') + '}' : '';
  }
  var cfg = clean(load(CK, {}));
  function commit() { save(CK, cfg); }
  function applyColors() { var s = D.getElementById('tf-colors'); if (!s) { s = D.createElement('style'); s.id = 'tf-colors'; (D.head || D.documentElement).appendChild(s); } s.textContent = colorCss(cfg.colors); }
  function isInstalled(it) { return !it.optional || !!cfg.installed[it.id]; }
  function allPresets() { var p = {}; Object.keys(PRESETS).forEach(function (n) { p[n] = PRESETS[n]; }); (M.themes || []).filter(isInstalled).forEach(function (t) { p[t.name] = t.colors || {}; }); return p; }
  function snipOn(sn) { if (!isInstalled(sn)) return false; var v = cfg.snippets[sn.id]; return v === undefined ? sn.defaultEnabled !== false : v; }
  function extOn(x) { if (!isInstalled(x)) return false; var v = cfg.extensions[x.id]; return v === undefined ? x.defaultEnabled !== false : v; }
  function applySnippets() {
    (M.snippets || []).forEach(function (sn) { var id = 'tf-snip-' + sn.id, el = D.getElementById(id), on = snipOn(sn);
      if (on && !el) { el = D.createElement('link'); el.id = id; el.rel = 'stylesheet'; el.href = '/tuneforge/' + sn.file; el.onload = function () { if (T.mark) T.mark('css:' + sn.id + ':loaded'); }; el.onerror = function () { if (T.mark) T.mark('css:' + sn.id + ':FAILED'); }; D.head.appendChild(el); }
      else if (!on && el && el.parentNode) el.parentNode.removeChild(el); });
  }
  function applyThemeCss() {
    var t = (M.themes || []).filter(function (x) { return x.file && cfg.theme === x.id && isInstalled(x); })[0], el = D.getElementById('tf-theme-css');
    if (t && !el) { el = D.createElement('link'); el.id = 'tf-theme-css'; el.rel = 'stylesheet'; el.href = '/tuneforge/' + t.file; D.head.appendChild(el); }
    else if (t && el) el.href = '/tuneforge/' + t.file;
    else if (!t && el && el.parentNode) el.parentNode.removeChild(el);
  }
  applyColors(); applySnippets(); applyThemeCss();
  T.config = { clean: clean, colorCss: colorCss, get: function () { return cfg; }, TOKENS: TOKENS, PRESETS: PRESETS, extOn: extOn, snipOn: snipOn, isInstalled: isInstalled };

  /* ---------------- UI ---------------- */
  var overlay = null, tab = 'Extensions', note = '';
  function h(tag, css, txt) { var e = D.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  function button(label, fn, primary) { var b = h('button', 'cursor:pointer;border:0;border-radius:14px;padding:5px 12px;margin:2px;font:600 12px sans-serif;background:' + (primary ? '#1ed760' : '#2a2a2a') + ';color:' + (primary ? '#000' : '#fff'), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function row(label, sub, control) { var r = h('div', 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #2a2a2a'), t = h('div', 'min-width:0'); t.appendChild(h('div', 'font:600 13px sans-serif', label)); if (sub) t.appendChild(h('div', 'font:11px sans-serif;color:#b3b3b3', sub)); r.appendChild(t); r.appendChild(control); return r; }
  function check(on, fn) { var c = h('input', 'width:18px;height:18px;cursor:pointer;flex:none'); c.type = 'checkbox'; c.checked = on; c.addEventListener('change', function () { fn(c.checked); }); return c; }
  function copyText(text, done) { function fb() { try { var ta = h('textarea', 'position:fixed;top:0;left:0;width:300px;height:80px;z-index:2147483647'); ta.value = text; D.documentElement.appendChild(ta); ta.select(); var ok = D.execCommand('copy'); ta.remove(); done(ok); } catch (e) { done(false); } } try { W.navigator.clipboard.writeText(text).then(function () { done(true); }, fb); } catch (e) { fb(); } }
  function reapply() { applyColors(); applySnippets(); applyThemeCss(); }
  function profiles() { var p = load(PK, {}); return p && typeof p === 'object' ? p : {}; }

  function content() {
    var box = h('div');
    if (tab === 'Store' && T.store) { box.appendChild(T.store.view(T.config.ui)); }
    else if (tab === 'Community' && T.communityStore) { box.appendChild(T.communityStore.view(T.config.ui)); }
    else if (tab === 'Installed' && T.store && T.store.installedView) { box.appendChild(T.store.installedView(T.config.ui)); if (T.communityStore) { box.appendChild(h('div', 'font:700 12px sans-serif;margin-top:14px;padding-top:10px;border-top:1px solid #333', 'Community items')); box.appendChild(T.communityStore.installedView()); } }
    else if (tab === 'Extensions') {
      (M.extensions || []).filter(isInstalled).forEach(function (x) { box.appendChild(row(x.name, x.description, check(extOn(x), function (v) { cfg.extensions[x.id] = v; commit(); note = 'Extension changes apply after reloading Spotify.'; render(); }))); });
      box.appendChild(row('TuneForge footer', 'Show or hide the small TuneForge label at the bottom.', check(cfg.branding !== false, function (v) { cfg.branding = v; commit(); render(); })));
      box.appendChild(row('Free status line', 'Show or hide the "TF free: play/pause..." player status text', check(cfg.freeStatus !== false, function (v) { cfg.freeStatus = v; commit(); var b = D.querySelector && D.querySelector('[data-tf-free-status]'); if (b) b.style.display = v ? '' : 'none'; })));
      box.appendChild(row('Status badge (top right)', 'The small "TF: loader > shim ..." line', check(cfg.badge !== false, function (v) { cfg.badge = v; commit(); var b = D.querySelector && D.querySelector('[data-tf-badge]'); if (b) b.style.display = v ? '' : 'none'; })));
      var r = h('div', 'margin-top:10px'); r.appendChild(button('Reload Spotify now', function () { W.location.reload(); }, true)); box.appendChild(r);
    } else if (tab === 'Snippets') {
      (M.snippets || []).filter(isInstalled).forEach(function (sn) { box.appendChild(row(sn.name, sn.description, check(snipOn(sn), function (v) { cfg.snippets[sn.id] = v; commit(); applySnippets(); }))); });
      if (!(M.snippets || []).length) box.appendChild(h('div', 'font:12px sans-serif;color:#b3b3b3', 'No snippets installed. Put .css files in payload\\snippets and list them in the manifest.'));
    } else if (tab === 'Colors') {
      var pr = h('div', 'margin-bottom:8px'); var AP = allPresets(); Object.keys(AP).forEach(function (n) { pr.appendChild(button(n, function () { cfg.colors = clean({ colors: AP[n] }).colors; commit(); applyColors(); render(); })); }); box.appendChild(pr);
      TOKENS.forEach(function (t) { var c = h('input', 'width:44px;height:26px;border:0;padding:0;background:none;cursor:pointer;flex:none'); c.type = 'color'; c.value = cfg.colors[t[0]] || t[2];
        c.addEventListener('input', function () { if (HEX.test(c.value)) { cfg.colors[t[0]] = c.value.toLowerCase(); commit(); applyColors(); } }); box.appendChild(row(t[1], '--' + t[0] + (cfg.colors[t[0]] ? '' : '  (default)'), c)); });
    } else {
      var nm = h('input', 'background:#2a2a2a;color:#fff;border:0;border-radius:6px;padding:6px 8px;width:200px'); nm.placeholder = 'Profile name';
      var top = h('div', 'margin-bottom:8px'); top.appendChild(nm); top.appendChild(button('Save current as profile', function () { var n = nm.value.trim(); if (!ID.test(n.replace(/\s+/g, '-'))) { note = 'Use letters, numbers, spaces, - or _ (max 40).'; return render(); } var p = profiles(); p[n.replace(/\s+/g, '-')] = clean(cfg); save(PK, p); note = 'Saved profile "' + n + '".'; render(); }, true)); box.appendChild(top);
      var p = profiles(), names = Object.keys(p);
      names.forEach(function (n) { var ctl = h('div', 'flex:none'); ctl.appendChild(button('Load', function () { cfg = clean(p[n]); commit(); reapply(); note = 'Loaded "' + n + '". Extension changes apply after reloading Spotify.'; render(); }, true));
        ctl.appendChild(button('Delete', function () { var q = profiles(); delete q[n]; save(PK, q); render(); })); box.appendChild(row(n, null, ctl)); });
      if (!names.length) box.appendChild(h('div', 'font:12px sans-serif;color:#b3b3b3', 'No saved profiles yet.'));
      var io = h('div', 'margin-top:12px'); var ta = h('textarea', 'width:100%;height:70px;background:#2a2a2a;color:#fff;border:0;border-radius:6px;padding:6px;box-sizing:border-box'); ta.placeholder = 'Paste a profile here to import';
      io.appendChild(button('Copy current as text', function () { copyText(JSON.stringify(clean(cfg)), function (ok) { note = ok ? 'Copied to clipboard.' : 'Copy blocked by Spotify.'; render(); }); }));
      io.appendChild(button('Import pasted text', function () { try { cfg = clean(JSON.parse(ta.value)); commit(); reapply(); note = 'Imported (unknown or unsafe values were dropped).'; } catch (e) { note = 'That is not valid profile text.'; } render(); }));
      io.appendChild(ta); box.appendChild(io);
    }
    return box;
  }
  function render() {
    if (!overlay) return; overlay.textContent = '';
    var panel = h('div', 'width:540px;max-width:92vw;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;background:#181818;color:#fff;border-radius:12px;padding:16px;font-family:sans-serif;box-shadow:0 8px 40px rgba(0,0,0,.6)');
    panel.addEventListener('click', function (e) { e.stopPropagation(); });
    var head = h('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex:none'); head.appendChild(h('div', 'font:700 16px sans-serif', 'TuneForge settings')); head.appendChild(button('Close', close)); panel.appendChild(head);
    var tabs = h('div', 'margin-bottom:8px;flex:none'); (T.store ? ['Store', 'Community', 'Installed'] : []).concat(['Extensions', 'Snippets', 'Colors', 'Profiles']).forEach(function (n) { var b = button(n, function () { tab = n; note = ''; render(); }, n === tab); tabs.appendChild(b); }); panel.appendChild(tabs);
    var body = h('div', 'min-height:0;flex:1;overflow:auto;padding-right:3px');
    body.appendChild(content()); if (note) body.appendChild(h('div', 'margin-top:10px;font:600 12px sans-serif;color:#1ed760', note));
    panel.appendChild(body);
    /* Branding is rendered by a required core module; the user can hide it in settings. */
    if (cfg.branding !== false) panel.appendChild(T.brandingCore.createFooter(D, h));
    overlay.appendChild(panel);
  }
  function close() { if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); overlay = null; }
  function open() {
    if (overlay) return close(); overlay = h('div', 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:2147483646;display:flex;align-items:center;justify-content:center');
    overlay.addEventListener('click', close); D.documentElement.appendChild(overlay); render();
  }
  T.openSettings = open;
  T.config.ui = { h: h, button: button, row: row, check: check, cfg: function () { return cfg; }, commit: commit, reapply: reapply, render: render, close: close, note: function (n) { note = n; } };
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  try {
    if (W.Spicetify && W.Spicetify.Keyboard) W.Spicetify.Keyboard.registerImportantShortcut({ key: ',', ctrl: true, alt: true }, open);
    if (W.Spicetify && W.Spicetify.Topbar) new W.Spicetify.Topbar.Button('TuneForge settings (Ctrl+Alt+,)', '<svg viewBox="0 0 16 16"><path d="M8 5.5A2.5 2.5 0 1 0 8 10.5 2.5 2.5 0 0 0 8 5.5zM6.7 0l-.4 2a6 6 0 0 0-1.3.7L3.1 2 1.6 4.6l1.5 1.3a6 6 0 0 0 0 1.4L1.6 8.6 3.1 11.2l1.9-.7a6 6 0 0 0 1.3.7l.4 2h3l.4-2a6 6 0 0 0 1.3-.7l1.9.7 1.5-2.6-1.5-1.3a6 6 0 0 0 0-1.4l1.5-1.3L13.4 2l-1.9.7a6 6 0 0 0-1.3-.7l-.4-2z" transform="translate(0 1.5) scale(.9)"/></svg>', open);
  } catch (e) { if (T.errors) T.errors.push({ src: 'tuneforge-config', error: String(e && e.message) }); }
})();
