// TuneForge app: Hotkeys. A reference page listing the TuneForge hotkeys and whether the item behind each one is switched on.
(function () {
  var T = window.TuneForge; if (!T || !T.apps) return;
  var GROUPS = [
    ['Playback (Free Enhancements)', 'free', [['Ctrl+Alt+Right', 'Next track'], ['Ctrl+Alt+Left', 'Previous track'], ['Ctrl+Alt+Space', 'Play / pause'], ['Ctrl+Alt+S', 'Shuffle'], ['Ctrl+Alt+R', 'Repeat'], ['Ctrl+Alt+]', 'Forward 15 seconds'], ['Ctrl+Alt+[', 'Back 15 seconds'], ['Ctrl+Alt+Up / Down', 'Volume'], ['Ctrl+Alt+M', 'Mute']]],
    ['Queue and skipping (Free Enhancements)', 'free', [['Ctrl+Alt+Q', 'Add the current track to the queue'], ['Ctrl+Alt+W', 'Remove it from the queue'], ['Ctrl+Alt+T', 'Add or remove the current track on the auto-skip list']]],
    ['Queue Manager', 'queue-manager', [['Ctrl+Alt+U', 'Show the queue']]],
    ['Full Screen Now Playing', 'now-playing', [['Ctrl+Alt+F', 'Open it (Esc closes)']]],
    ['A-B Loop', 'loop-ab', [['Ctrl+Alt+1', 'Mark the start'], ['Ctrl+Alt+2', 'Mark the end and loop'], ['Ctrl+Alt+0', 'Stop looping']]],
    ['Sleep Timer', 'sleep-timer', [['Ctrl+Alt+Z', 'Cycle 15 / 30 / 45 / 60 minutes / off']]],
    ['Copy Track Info', 'copy-track', [['Ctrl+Alt+C', 'Copy "Artist - Title"']]],
    ['TuneForge', null, [['Ctrl+Alt+,', 'Settings and Store'], ['Ctrl+Alt+A', 'Apps menu']]]];
  function on(id) {
    if (!id) return true; var M = window.TuneForgeManifest || {}, x = (M.extensions || []).filter(function (e) { return e.id === id; })[0];
    try { return !!(x && T.config && T.config.extOn(x)); } catch (e) { return false; }
  }
  T.apps.register({ id: 'hotkeys', mount: function (el, api) {
    var h = api.h;
    GROUPS.forEach(function (g) {
      var active = on(g[1]); el.appendChild(h('div', 'font:700 12px sans-serif;color:#b3b3b3;margin:16px 0 4px;text-transform:uppercase', g[0] + (active ? '' : '  \u00b7  not installed or switched off')));
      g[2].forEach(function (r) { var row = h('div', 'display:flex;gap:16px;padding:5px 0;border-bottom:1px solid #2a2a2a;opacity:' + (active ? '1' : '.5')); row.appendChild(h('div', 'width:190px;font:600 13px monospace', r[0])); row.appendChild(h('div', 'font:13px sans-serif', r[1])); el.appendChild(row); });
    });
  } });
})();
