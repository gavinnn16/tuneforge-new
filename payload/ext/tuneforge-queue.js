// TuneForge Queue Manager: shows your queue and removes queued tracks. Hotkey Ctrl+Alt+U. Uses only controls Spotify already provides.
(function () {
  var S = window.Spicetify, T = window.TuneForge, D = document, panel = null, timer = null, msg = '', last = null;
  if (T && T.mark) T.mark('queue');
  function h(tag, css, txt) { var e = D.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  function btn(label, fn) { var b = h('button', 'cursor:pointer;border:0;border-radius:12px;padding:3px 10px;margin-left:4px;font:600 11px sans-serif;background:#2a2a2a;color:#fff', label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function api() { return S.Platform && S.Platform.PlayerAPI; }
  function who(it) { return (it.artists || []).map(function (a) { return a.name; }).join(', '); }
  function done(p, okMsg) { Promise.resolve(p).then(function () { msg = okMsg; setTimeout(refresh, 400); }, function (e) { msg = 'Spotify refused: ' + ((e && e.message) || e); paint(); }); }
  function section(box, label, list, removable) {
    box.appendChild(h('div', 'font:700 11px sans-serif;color:#b3b3b3;margin:8px 0 4px;text-transform:uppercase', label + ' (' + list.length + ')'));
    list.slice(0, 50).forEach(function (it) {
      var r = h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0'), t = h('div', 'min-width:0;flex:1');
      t.appendChild(h('div', 'font:600 12px sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', it.name || '?')); t.appendChild(h('div', 'font:11px sans-serif;color:#b3b3b3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', who(it))); r.appendChild(t);
      if (removable) r.appendChild(btn('Remove', function () { done(S.removeFromQueue([{ uri: it.uri, uid: it.uid }]), 'Removed "' + it.name + '".'); }));
      box.appendChild(r);
    });
  }
  function paint() {
    if (!panel) return; panel.textContent = '';
    var head = h('div', 'display:flex;justify-content:space-between;align-items:center'), ctl = h('div'); head.appendChild(h('div', 'font:700 14px sans-serif', 'Queue'));
    if (last && (last.queued || []).length) ctl.appendChild(btn('Clear queue', function () { var a = api(); done(a && typeof a.clearQueue === 'function' ? a.clearQueue() : Promise.reject(new Error('clearQueue is not available')), 'Queue cleared.'); }));
    ctl.appendChild(btn('Close', toggle)); head.appendChild(ctl); panel.appendChild(head);
    if (last) { if (last.current) section(panel, 'Now playing', [last.current], false); section(panel, 'Queued', last.queued || [], true); section(panel, 'Next up', last.nextUp || [], false); }
    else panel.appendChild(h('div', 'font:12px sans-serif;color:#b3b3b3;margin-top:8px', 'Loading...'));
    if (msg) panel.appendChild(h('div', 'margin-top:8px;font:600 11px sans-serif;color:#1ed760', msg));
  }
  function refresh() {
    var a = api(); if (!panel) return;
    if (!a || typeof a.getQueue !== 'function') { msg = 'Queue access is not available.'; return paint(); }
    Promise.resolve(a.getQueue()).then(function (q) { last = q || {}; paint(); }, function (e) { msg = 'Could not read the queue: ' + ((e && e.message) || e); paint(); });
  }
  function toggle() {
    if (panel) { if (panel.parentNode) panel.parentNode.removeChild(panel); panel = null; clearInterval(timer); return; }
    panel = h('div', 'position:fixed;top:90px;right:16px;width:340px;max-height:60vh;overflow:auto;background:#181818;color:#fff;border-radius:10px;padding:12px;z-index:2147483644;box-shadow:0 8px 30px rgba(0,0,0,.6);font-family:sans-serif');
    D.documentElement.appendChild(panel); last = null; msg = ''; paint(); refresh(); timer = setInterval(refresh, 2000);
  }
  S.Keyboard.registerImportantShortcut({ key: 'u', ctrl: true, alt: true }, toggle);
})();
