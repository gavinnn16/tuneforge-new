/* TuneForge Apps: opens bundled apps as full pages over Spotify's main view. Apps are first-party files declared in manifest.js
   (nothing else is ever loaded). This is NOT Spotify's own router: an app has no sidebar entry and no back/forward history.
   Open the launcher with the Apps button in the top bar or Ctrl+Alt+A. */
(function () {
  var W = window, D = document, T = W.TuneForge || (W.TuneForge = {}), reg = {}, loaded = {}, page = null, menu = null, live = null, cleanups = [], posTimer = null;
  if (T.mark) T.mark('apps');
  function declared() { return (W.TuneForgeManifest && W.TuneForgeManifest.apps) || []; }
  function installed() { var inst = (T.config && T.config.get().installed) || {}; return declared().filter(function (a) { return !a.optional || inst[a.id]; }); }
  function find(id) { return installed().filter(function (a) { return a.id === id; })[0]; }
  function h(tag, css, txt) { var e = D.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  function btn(label, fn, primary) { var b = h('button', 'cursor:pointer;border:0;border-radius:14px;padding:5px 12px;font:600 12px sans-serif;background:' + (primary ? '#1ed760' : '#2a2a2a') + ';color:' + (primary ? '#000' : '#fff'), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function loadFile(a) {
    if (loaded[a.id]) return loaded[a.id];
    loaded[a.id] = new Promise(function (res, rej) { var s = D.createElement('script'); s.src = '/tuneforge/' + a.file; s.onload = function () { res(); }; s.onerror = function () { delete loaded[a.id]; rej(new Error('the app file could not be loaded')); }; D.head.appendChild(s); });
    return loaded[a.id];
  }
  function area() { var m = D.querySelector && D.querySelector('.main-view-container'), r = m && m.getBoundingClientRect && m.getBoundingClientRect(); return r && r.width > 120 && r.height > 120 ? r : null; }
  function place() {
    if (!page) return; var r = area();
    if (r) { page.style.top = r.top + 'px'; page.style.left = r.left + 'px'; page.style.width = r.width + 'px'; page.style.height = r.height + 'px'; }
    else { page.style.top = '64px'; page.style.left = '8px'; page.style.width = 'calc(100vw - 16px)'; page.style.height = 'calc(100vh - 160px)'; }
  }
  function api(a) {
    var key = function (k) { return 'tuneforge:app:' + a.id + ':' + k; };
    return { Spicetify: W.Spicetify, h: h, button: btn, close: close,
      storage: { get: function (k) { try { return W.localStorage.getItem(key(k)); } catch (e) { return null; } }, set: function (k, v) { try { W.localStorage.setItem(key(k), String(v)); } catch (e) {} } },
      every: function (ms, fn) { var id = W.setInterval(function () { try { fn(); } catch (e) { if (T.errors) T.errors.push({ src: 'app:' + a.id, error: String(e && e.message) }); } }, ms); cleanups.push(function () { W.clearInterval(id); }); return id; } };
  }
  function close() {
    try { if (live && typeof live.unmount === 'function') live.unmount(); } catch (e) {}
    live = null; cleanups.splice(0).forEach(function (f) { try { f(); } catch (e) {} });
    if (posTimer) { W.clearInterval(posTimer); posTimer = null; }
    if (page && page.parentNode) page.parentNode.removeChild(page); page = null;
  }
  function open(id) {
    var a = find(id); if (!a) return false; close(); closeMenu();
    page = h('div', 'position:fixed;z-index:2147483640;overflow:auto;background:var(--background-base,#121212);color:var(--text-base,#fff);border-radius:8px;font-family:sans-serif;box-sizing:border-box');
    var head = h('div', 'display:flex;justify-content:space-between;align-items:center;padding:14px 20px 6px'), body = h('div', 'padding:6px 20px 24px');
    head.appendChild(h('div', 'font:700 22px sans-serif', a.name)); head.appendChild(btn('Close', close)); page.appendChild(head); page.appendChild(body);
    D.documentElement.appendChild(page); place(); posTimer = W.setInterval(place, 500);
    loadFile(a).then(function () {
      var def = reg[id]; if (!def || typeof def.mount !== 'function') throw new Error('the app did not register itself');
      if (page) live = def.mount(body, api(a)) || {};
    }).catch(function (e) { if (page) { body.textContent = ''; body.appendChild(h('div', 'font:13px sans-serif;color:#f3c969', 'Could not open this app: ' + (e && e.message))); } });
    return true;
  }
  function closeMenu() { if (menu && menu.parentNode) menu.parentNode.removeChild(menu); menu = null; }
  function toggleMenu() {
    if (menu) return closeMenu();
    menu = h('div', 'position:fixed;top:52px;right:70px;min-width:220px;background:#282828;color:#fff;border-radius:8px;padding:6px;z-index:2147483641;box-shadow:0 8px 30px rgba(0,0,0,.6);font-family:sans-serif');
    var apps = installed(); menu.appendChild(h('div', 'font:700 11px sans-serif;color:#b3b3b3;padding:6px 8px;text-transform:uppercase', 'TuneForge apps'));
    apps.forEach(function (a) { var row = h('div', 'padding:8px;border-radius:6px;cursor:pointer;font:600 13px sans-serif', a.name); row.addEventListener('click', function () { open(a.id); }); menu.appendChild(row); });
    if (!apps.length) menu.appendChild(h('div', 'padding:8px;font:12px sans-serif;color:#b3b3b3', 'No apps installed yet.'));
    var more = h('div', 'padding:8px;border-radius:6px;cursor:pointer;font:12px sans-serif;color:#1ed760', 'Open the Store'); more.addEventListener('click', function () { closeMenu(); if (T.openSettings) T.openSettings(); }); menu.appendChild(more);
    D.documentElement.appendChild(menu);
  }
  T.apps = { register: function (def) { if (def && /^[\w-]{1,40}$/.test(def.id || '')) reg[def.id] = def; }, open: open, close: close, list: installed, toggleMenu: toggleMenu };
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (menu) closeMenu(); else if (page) close(); } });
  try {
    if (W.Spicetify && W.Spicetify.Keyboard) W.Spicetify.Keyboard.registerImportantShortcut({ key: 'a', ctrl: true, alt: true }, toggleMenu);
    if (W.Spicetify && W.Spicetify.Topbar) new W.Spicetify.Topbar.Button('TuneForge apps (Ctrl+Alt+A)', '<svg viewBox="0 0 16 16"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z" transform="translate(1 1) scale(.85)"/></svg>', toggleMenu);
  } catch (e) { if (T.errors) T.errors.push({ src: 'apps', error: String(e && e.message) }); }
  installed().forEach(function (a) { if (a.background) loadFile(a).catch(function (e) { if (T.errors) T.errors.push({ src: 'app:' + a.id, error: String(e && e.message) }); }); });
})();
