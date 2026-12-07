// TuneForge self-test extension: shows an on-screen result a few seconds after Spotify loads. No network, no data collection.
(function () {
  var T = window.TuneForge, S = window.Spicetify;
  if (T && T.mark) T.mark('ext');
  setTimeout(function () {
    var captured = !!window.__TF_CONTAINER__;
    var apis = Object.keys((S && S.Platform) || {});
    var player = !!(S && S.Player && typeof S.Player.getDuration === 'function');
    var msg = 'TuneForge self-test: ' + (captured ? 'Spotify container captured, ' + apis.length + ' APIs, player state ' + (player ? 'bound' : 'NOT bound') : 'container NOT captured (API layer inactive)') +
      '; script errors: ' + (T && T.errors ? T.errors.length : '?');
    S.showNotification(msg, !captured || !player, 15000);
    T.selftest = { captured: captured, apis: apis, player: player };
  }, 6000);
})();
