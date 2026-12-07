// TuneForge Sleep Timer: Ctrl+Alt+Z cycles Off > 15 > 30 > 45 > 60 minutes. When it ends, playback is paused. Not saved across restarts.
(function () {
  var S = window.Spicetify, T = window.TuneForge, D = document, chip = null, end = null, idx = -1, STEPS = [15, 30, 45, 60];
  if (T && T.mark) T.mark('sleep');
  function paint() {
    if (!chip) { chip = D.createElement('div'); chip.setAttribute('data-tf-sleep', '1'); chip.style.cssText = 'position:fixed;bottom:122px;right:16px;z-index:2147483642;font:600 11px sans-serif;color:#fff;background:rgba(0,0,0,.8);padding:4px 8px;border-radius:6px'; D.documentElement.appendChild(chip); }
    if (end == null) { chip.style.display = 'none'; return; }
    var s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); chip.style.display = ''; chip.textContent = 'Sleep in ' + Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }
  S.Keyboard.registerImportantShortcut({ key: 'z', ctrl: true, alt: true }, function () { idx++; if (idx >= STEPS.length) { idx = -1; end = null; } else end = Date.now() + STEPS[idx] * 60000; paint(); });
  setInterval(function () {
    if (end == null) return;
    if (Date.now() >= end) { end = null; idx = -1; try { var r = S.Player.pause && S.Player.pause(); if (r && r.then) r.then(null, function () {}); } catch (e) {} }
    paint();
  }, 1000);
})();
