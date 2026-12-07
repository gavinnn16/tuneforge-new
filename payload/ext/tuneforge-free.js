// TuneForge "Free Enhancements" first cut. Uses only controls Spotify already exposes to your account; any refusal by Spotify is shown, never hidden.
(function () {
  var S = window.Spicetify, T = window.TuneForge, open = false, last = 'ready', lastUri = null, KEY = 'tuneforge:skiplist';
  if (T && T.mark) T.mark('free');
  function list() { try { return JSON.parse(S.LocalStorage.get(KEY) || '[]'); } catch (e) { return []; } }
  function names(o) { var out = [], seen = {}; try { for (var p = o; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) Object.getOwnPropertyNames(p).forEach(function (n) { if (n !== 'constructor' && !seen[n]) { seen[n] = 1; out.push(n); } }); } catch (e) {} return out; }
  function shape(v, d) { if (v == null) return String(v); var t = typeof v; if (t !== 'object') return t; if (Array.isArray(v)) return 'array(' + v.length + ')' + (v.length && d > 0 ? '[' + JSON.stringify(shape(v[0], d - 1)) + ']' : ''); if (d <= 0) return 'object'; var o = {}; Object.keys(v).slice(0, 40).forEach(function (k) { o[k] = shape(v[k], d - 1); }); return o; }
  function css(top) { return 'position:fixed;top:' + top + 'px;right:8px;z-index:2147483647;font:600 11px/1.3 sans-serif;color:#1ed760;background:rgba(0,0,0,.85);padding:4px 6px;border-radius:4px;max-width:600px;white-space:pre-wrap'; }
  var el = document.createElement('div'); el.setAttribute('data-tf-free-status', '1'); el.style.cssText = css(98); el.addEventListener('click', function () { open = !open; paint(); }); document.documentElement.appendChild(el);
  function cur() { try { return S.Player.data && S.Player.data.item; } catch (e) { return null; } }
  function line() {
    try { var P = S.Player, it = cur(), v = P.getVolume && P.getVolume(), nm = it && it.name ? String(it.name).slice(0, 26) : '?';
      return (P.isPlaying() ? 'play ' : 'pause ') + P.formatTime(P.getProgress()) + '/' + P.formatTime(P.getDuration()) + ' vol=' + (typeof v === 'number' ? Math.round(v * 100) : '?') + ' | ' + nm + ' | skiplist:' + list().length;
    } catch (e) { return 'state unavailable: ' + (e && e.message); }
  }
  function statusVisible() { try { var c = JSON.parse(window.localStorage.getItem('tuneforge:config') || '{}'); return c.freeStatus !== false; } catch (e) { return true; } }
  function paint() {
    var visible = statusVisible(); el.style.display = visible ? '' : 'none';
    var t = 'TF free: ' + line() + ' | ' + last + (open ? '' : '  (click)');
    if (open && visible) try { var c = T.compat(), P = function (x) { return x.indexOf('Player.') === 0; };
      t += '\nHotkeys (Ctrl+Alt): Right next, Left back, Space play/pause, S shuffle, R repeat, ] +15s, [ -15s, Up/Down volume, M mute, Q add current to queue, W remove it from queue, T toggle auto-skip for current track' +
        '\nPlayer available: ' + c.available.filter(P).map(function (x) { return x.slice(7); }).join(', ') + '\nPlayer missing: ' + c.missing.filter(P).map(function (x) { return x.slice(7); }).join(', ') +
        '\naddToQueue: ' + (typeof S.addToQueue) + ', removeFromQueue: ' + (typeof S.removeFromQueue); } catch (e) { t += '\ndetail error: ' + e.message; }
    try { if (pbtn) { var c2 = cur(); pbtn.active = !!(c2 && list().indexOf(c2.uri) >= 0); } } catch (e) {}
    try { btn.style.display = open ? '' : 'none'; } catch (e) {}
    el.textContent = t;
  }
  function act(label, fn, key) {
    var why = function () { var r = key && S.Player.explainRestriction ? S.Player.explainRestriction(key) : []; return r.length ? ' [Spotify reasons: ' + r.join(', ') + ']' : ''; };
    try { if (!fn) { last = label + ': not available'; paint(); return; } var r = fn(); last = label + ' sent';
      if (r && typeof r.then === 'function') r.then(function () { last = label + ' ok' + why(); paint(); }, function (e) { last = label + ' REFUSED by Spotify: ' + ((e && e.message) || e) + why(); paint(); });
    } catch (x) { last = label + ' error: ' + x.message; } paint();
  }
  function hk(key, label, getFn, rk) { S.Keyboard.registerImportantShortcut({ key: key, ctrl: true, alt: true }, function () { act(label, getFn(), rk); }); }
  var PL = function (n) { return function () { return S.Player[n] ? function () { return S.Player[n](); } : null; }; };
  hk('ArrowRight', 'next', PL('next'), 'next'); hk('ArrowLeft', 'back', PL('back'), 'prev'); hk('m', 'mute', PL('toggleMute')); hk(' ', 'play/pause', PL('togglePlay')); hk('s', 'shuffle', PL('toggleShuffle')); hk('r', 'repeat', PL('toggleRepeat'));
  hk(']', '+15s', PL('skipForward')); hk('[', '-15s', PL('skipBack')); hk('ArrowUp', 'volume up', PL('increaseVolume')); hk('ArrowDown', 'volume down', PL('decreaseVolume'));
  hk('q', 'queue add', function () { var it = cur(); return S.addToQueue && it ? function () { return S.addToQueue([it.uri]); } : null; });
  hk('w', 'queue remove', function () { var it = cur(); return S.removeFromQueue && it ? function () { return S.removeFromQueue([it.uri]); } : null; });
  function toggleSkip() { var it = cur(); if (!it) { last = 'auto-skip: no current track'; return paint(); } var l = list(), i = l.indexOf(it.uri); if (i >= 0) l.splice(i, 1); else l.push(it.uri); S.LocalStorage.set(KEY, JSON.stringify(l)); last = 'auto-skip ' + (i >= 0 ? 'removed' : 'added'); paint(); }
  hk('t', 'auto-skip toggle', function () { return function () { toggleSkip(); }; });
  // Real buttons in Spotify's bars (via TuneForge's Playbar.Button / Topbar.Button): player bar = auto-skip toggle, top bar = details panel.
  var pbtn = null;
  try {
    pbtn = new S.Playbar.Button('Auto-skip this track (TuneForge)', '<svg viewBox="0 0 16 16"><path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zM2.5 8a5.5 5.5 0 0 1 8.9-4.3l-7.7 7.7A5.5 5.5 0 0 1 2.5 8zm5.5 5.5a5.5 5.5 0 0 1-3.4-1.2l7.7-7.7A5.5 5.5 0 0 1 8 13.5z"/></svg>', toggleSkip);
    new S.Topbar.Button('TuneForge details', '<svg viewBox="0 0 16 16"><path d="M8 0l2 5h5l-4 3.5L12.5 14 8 11 3.5 14 5 8.5 1 5h5z"/></svg>', function () { open = !open; paint(); });
  } catch (e) { last = 'button setup error: ' + e.message; }
  // Auto-skip: polls the current track; a track on the list is skipped once when it starts (Spotify may refuse; that is reported).
  setInterval(function () { try { var it = cur(), u = it && it.uri; if (u && u !== lastUri) { lastUri = u; if (list().indexOf(u) >= 0) act('auto-skip', S.Player.next ? function () { return S.Player.next(); } : null); } } catch (e) {} }, 500);

  // API shape dump: field NAMES and types only, never values.
  var btn = document.createElement('div'); btn.style.cssText = 'display:none;position:fixed;top:132px;right:8px;z-index:2147483647;font:600 11px/1.3 sans-serif;color:#000;background:#1ed760;padding:5px 8px;border-radius:4px;cursor:pointer';
  btn.textContent = 'TF: click to copy shapes'; document.documentElement.appendChild(btn);
  btn.addEventListener('click', function () {
    var out = {}, P = S.Platform || {}, jobs = [];
    try { out.state = shape(P.PlayerAPI.getState(), 4); } catch (e) { out.state = 'err ' + e.message; }
    try { out.muteHelper = names(P.PlaybackAPI.getMuteHelper()); } catch (e) { out.muteHelper = 'err ' + e.message; }
    try { out.shuffleModes = shape(P.ShuffleAPI.getAvailableShuffleModes(), 3); } catch (e) { out.shuffleModes = 'err ' + e.message; }
    try { jobs.push(Promise.resolve(P.PlayerAPI.getQueue()).then(function (q) { out.queue = shape(q, 4); }, function (e) { out.queue = 'err ' + e.message; })); } catch (e) { out.queue = 'err ' + e.message; }
    try { jobs.push(Promise.resolve(P.PlaybackAPI.getVolume()).then(function (v) { out.volumeType = typeof v; }, function () {})); } catch (e) {}
    Promise.all(jobs).then(function () {
      var text = JSON.stringify(out), done = function (ok) { btn.textContent = ok ? 'TF: copied ' + text.length + ' chars, paste into chat' : 'TF: copy blocked, use the box below'; };
      function fb() { try { var ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;top:160px;right:8px;width:480px;height:140px;z-index:2147483647'; document.documentElement.appendChild(ta); ta.select(); done(document.execCommand('copy')); } catch (e) { done(false); } }
      try { navigator.clipboard.writeText(text).then(function () { done(true); }, fb); } catch (e) { fb(); }
    });
  });
  paint(); setInterval(paint, 1000);
})();
