// TuneForge app: Session Stats. Counts what you play from the moment Spotify starts. Kept in memory only; nothing is saved or sent.
(function () {
  var W = window, T = W.TuneForge, S = W.Spicetify; if (!T || !T.apps) return;
  var st = { start: Date.now(), listened: 0, tracks: 0, skips: 0, artists: {}, lastUri: null, lastProgress: 0, lastDur: 0 };
  function tick() {
    try {
      var P = S && S.Player, it = P && P.data && P.data.item; if (!it) return;
      if (it.uri !== st.lastUri) {
        if (st.lastUri && st.lastProgress < 30000 && st.lastDur > 60000) st.skips++;
        st.tracks++; (it.artists || []).forEach(function (a) { if (a && a.name) st.artists[a.name] = (st.artists[a.name] || 0) + 1; }); st.lastUri = it.uri;
      }
      if (P.isPlaying()) st.listened++; st.lastProgress = P.getProgress(); st.lastDur = P.getDuration();
    } catch (e) {}
  }
  W.setInterval(tick, 1000);
  function fmt(s) { var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ' h ' : '') + m + ' min ' + (s % 60) + ' s'; }
  T.apps.register({ id: 'session-stats', mount: function (el, api) {
    var h = api.h, box = h('div'); el.appendChild(box);
    function paint() {
      box.textContent = '';
      var rows = [['Time listened', fmt(st.listened)], ['Tracks played', String(st.tracks)], ['Skipped early (under 30 s)', String(st.skips)], ['Spotify open for', fmt(Math.floor((Date.now() - st.start) / 1000))]];
      rows.forEach(function (r) { var row = h('div', 'display:flex;justify-content:space-between;max-width:420px;padding:8px 0;border-bottom:1px solid #2a2a2a'); row.appendChild(h('div', 'font:13px sans-serif;color:#b3b3b3', r[0])); row.appendChild(h('div', 'font:700 14px sans-serif', r[1])); box.appendChild(row); });
      var top = Object.keys(st.artists).sort(function (a, b) { return st.artists[b] - st.artists[a]; }).slice(0, 8);
      box.appendChild(h('div', 'font:700 12px sans-serif;color:#b3b3b3;margin:18px 0 6px;text-transform:uppercase', 'Top artists this session'));
      if (!top.length) box.appendChild(h('div', 'font:13px sans-serif;color:#b3b3b3', 'Play something and this fills in.'));
      top.forEach(function (n) { var row = h('div', 'display:flex;justify-content:space-between;max-width:420px;padding:4px 0'); row.appendChild(h('div', 'font:13px sans-serif', n)); row.appendChild(h('div', 'font:13px sans-serif;color:#b3b3b3', st.artists[n] + (st.artists[n] === 1 ? ' track' : ' tracks'))); box.appendChild(row); });
      box.appendChild(h('div', 'font:11px sans-serif;color:#b3b3b3;margin-top:16px', 'Counted since this Spotify session started. Not saved anywhere.'));
    }
    paint(); api.every(1000, paint);
  } });
})();
