// TuneForge Copy Track Info: Ctrl+Alt+C copies "Artist - Title" for the current track to your clipboard.
(function () {
  var S = window.Spicetify, T = window.TuneForge, D = document, toast = null, tm = null;
  if (T && T.mark) T.mark('copy');
  function say(m) {
    if (!toast) { toast = D.createElement('div'); toast.style.cssText = 'position:fixed;bottom:150px;left:50%;transform:translateX(-50%);z-index:2147483642;font:600 12px sans-serif;color:#fff;background:rgba(0,0,0,.85);padding:6px 12px;border-radius:8px'; D.documentElement.appendChild(toast); }
    toast.textContent = m; toast.style.display = ''; clearTimeout(tm); tm = setTimeout(function () { toast.style.display = 'none'; }, 2500);
  }
  function copy(text) {
    function fb() { try { var ta = D.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px'; D.documentElement.appendChild(ta); ta.select(); var ok = D.execCommand('copy'); if (ta.parentNode) ta.parentNode.removeChild(ta); return ok ? Promise.resolve() : Promise.reject(new Error('blocked')); } catch (e) { return Promise.reject(e); } }
    try { return window.navigator.clipboard.writeText(text).then(null, fb); } catch (e) { return fb(); }
  }
  S.Keyboard.registerImportantShortcut({ key: 'c', ctrl: true, alt: true }, function () {
    var it = S.Player.data && S.Player.data.item; if (!it) return say('Nothing is playing');
    var text = (it.artists || []).map(function (a) { return a.name; }).join(', ') + ' - ' + (it.name || '');
    copy(text).then(function () { say('Copied: ' + text); }, function () { say('Copy was blocked by Spotify'); });
  });
})();
