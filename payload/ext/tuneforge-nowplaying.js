// TuneForge Full Screen Now Playing. Hotkey Ctrl+Alt+F; Esc closes. Shows the cover art Spotify already provides for the current track.
(function () {
  var S = window.Spicetify, T = window.TuneForge, D = document, ov = null, timer = null, els = {};
  if (T && T.mark) T.mark('nowplaying');
  function h(tag, css, txt) { var e = D.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  function img(u) { return u && u.indexOf('spotify:image:') === 0 ? 'https://i.scdn.co/image/' + u.slice(14) : u || ''; }
  function pick(it) {
    var l = (it && (it.images || (it.album && it.album.images))) || [], i, x;
    for (i = 0; i < l.length; i++) if (l[i] && l[i].label === 'xlarge') return img(l[i].url);
    for (i = 0; i < l.length; i++) if (l[i] && l[i].label === 'large') return img(l[i].url);
    x = l[l.length - 1]; return x ? img(x.url) : '';
  }
  function ctl(label, fn) { var b = h('button', 'cursor:pointer;border:0;border-radius:24px;padding:10px 20px;margin:0 6px;font:600 14px sans-serif;background:#1f1f1f;color:#fff', label); b.type = 'button'; b.addEventListener('click', function (e) { e.stopPropagation(); try { var r = fn(); if (r && r.then) r.then(null, function (x) { els.msg.textContent = 'Spotify refused: ' + ((x && x.message) || x); }); } catch (x) { els.msg.textContent = String(x && x.message); } }); return b; }
  function update() {
    try {
      var P = S.Player, it = P.data && P.data.item; if (!it || !ov) return;
      els.title.textContent = it.name || ''; els.artist.textContent = (it.artists || []).map(function (a) { return a.name; }).join(', ');
      var u = pick(it); if (els.img.src !== u) els.img.src = u;
      var d = P.getDuration(), p = P.getProgress(); els.bar.style.width = (d ? Math.min(100, p / d * 100) : 0) + '%'; els.time.textContent = P.formatTime(p) + ' / ' + P.formatTime(d);
      els.play.textContent = P.isPlaying() ? 'Pause' : 'Play';
    } catch (e) { els.msg.textContent = 'Cannot read playback: ' + (e && e.message); }
  }
  function close() { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); ov = null; clearInterval(timer); }
  function open() {
    if (ov) return close();
    ov = h('div', 'position:fixed;inset:0;background:#000;z-index:2147483643;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:sans-serif'); ov.addEventListener('click', close);
    els.img = h('img', 'width:min(52vh,70vw);height:min(52vh,70vw);object-fit:cover;border-radius:6px;box-shadow:0 10px 50px rgba(0,0,0,.7)');
    els.title = h('div', 'font:700 26px sans-serif;margin-top:22px;text-align:center;max-width:80vw'); els.artist = h('div', 'font:16px sans-serif;color:#b3b3b3;margin-top:6px');
    var track = h('div', 'width:min(60vw,520px);height:4px;background:#333;border-radius:2px;margin-top:22px'); els.bar = h('div', 'height:4px;background:#fff;border-radius:2px;width:0'); track.appendChild(els.bar);
    els.time = h('div', 'font:12px sans-serif;color:#b3b3b3;margin-top:6px'); var row = h('div', 'margin-top:18px');
    els.play = ctl('Play', function () { return S.Player.togglePlay(); }); row.appendChild(ctl('Previous', function () { return S.Player.back(); })); row.appendChild(els.play); row.appendChild(ctl('Next', function () { return S.Player.next(); }));
    els.msg = h('div', 'font:11px sans-serif;color:#f3c969;margin-top:10px;min-height:14px');
    [els.img, els.title, els.artist, track, els.time, row, els.msg].forEach(function (e) { ov.appendChild(e); }); D.documentElement.appendChild(ov); update(); timer = setInterval(update, 500);
  }
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  S.Keyboard.registerImportantShortcut({ key: 'f', ctrl: true, alt: true }, open);
})();
