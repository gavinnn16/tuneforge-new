// TuneForge A-B Loop: Ctrl+Alt+1 sets A, Ctrl+Alt+2 sets B and starts looping, Ctrl+Alt+0 clears. The loop clears when the track changes.
(function () {
  var S = window.Spicetify, T = window.TuneForge, D = document, A = null, B = null, chip = null, uri = null;
  if (T && T.mark) T.mark('loop');
  function show(m) {
    if (!chip) { chip = D.createElement('div'); chip.setAttribute('data-tf-loop', '1'); chip.style.cssText = 'position:fixed;bottom:96px;right:16px;z-index:2147483642;font:600 11px sans-serif;color:#fff;background:rgba(0,0,0,.8);padding:4px 8px;border-radius:6px'; D.documentElement.appendChild(chip); }
    chip.textContent = m; chip.style.display = m ? '' : 'none';
  }
  function status() { show(A == null ? '' : 'Loop A ' + S.Player.formatTime(A) + (B == null ? ' \u00b7 press Ctrl+Alt+2 to set B' : ' \u00b7 B ' + S.Player.formatTime(B))); }
  function hint(m) { show(m); setTimeout(status, 2500); }
  function reg(key, fn) { S.Keyboard.registerImportantShortcut({ key: key, ctrl: true, alt: true }, fn); }
  reg('1', function () { A = Math.max(1000, Math.round(S.Player.getProgress())); if (B != null && B <= A) B = null; status(); });
  reg('2', function () { var p = Math.round(S.Player.getProgress()); if (A == null) return hint('Set A first (Ctrl+Alt+1)'); if (p <= A + 500) return hint('B must be after A'); B = p; status(); });
  reg('0', function () { A = null; B = null; show(''); });
  setInterval(function () { try { if (A != null && B != null && S.Player.isPlaying() && S.Player.getProgress() >= B && S.Player.seek) S.Player.seek(A); } catch (e) {} }, 200);
  setInterval(function () { try { var it = S.Player.data && S.Player.data.item, u = it && it.uri; if (u !== uri) { if (uri !== null && A != null) { A = null; B = null; show(''); } uri = u; } } catch (e) {} }, 500);
})();
