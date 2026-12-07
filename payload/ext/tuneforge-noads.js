/*
 * TuneForge Audio Ad Control — experimental, TuneForge-native implementation.
 *
 * Inspired by the MIT-licensed spotify-no-ads project. This is an independent,
 * deliberately smaller implementation for TuneForge; it does not bundle the
 * upstream extension or installer. See THIRD-PARTY-NOTICES.txt.
 *
 * Safety boundaries:
 * - no remote downloads, telemetry, cookies, credentials, or account changes;
 * - no eval(), dynamic Function(), request interception, or external network calls;
 * - no volume muting, playback skipping, queue, shuffle, repeat, or quality changes;
 * - only changes Spotify's in-memory ad-server endpoint settings to a dead loopback URL;
 * - if the required Spotify APIs are absent, it reports Unsupported and does nothing.
 *
 * Spotify's internal APIs are undocumented and can change without notice. The
 * endpoint override is session-local; reload Spotify to return to normal routing.
 */
(function (W) {
  'use strict';

  var T = W.TuneForge || (W.TuneForge = {});
  var VERSION = '0.2.1';
  var SERVICE_ID = 'spotify.ads.esperanto.proto.Settings';
  var DEAD_ENDPOINT = 'http://127.0.0.1:49899/no-ads';
  var FALLBACK_SLOT_IDS = [
    'preroll', 'stream', 'stream-user-actions', 'hpto', 'leaderboard',
    'embedded-npv', 'embedded-playlist', 'embedded-playlist-leavebehind',
    'podcast-preroll', 'podcast-midroll-1', 'podcast-midroll-2',
    'podcast-midroll-3', 'podcast-midroll-4', 'podcast-midroll-5',
    'podcast-postroll'
  ];
  var RETRY_MS = 500;
  var MAX_RETRIES = 60;
  var WATCHDOG_MS = 30000;
  var OPERATION_TIMEOUT_MS = 5000;

  var state = {
    name: 'TuneForge Audio Ad Control',
    version: VERSION,
    status: 'starting',
    message: 'Waiting for Spotify ad services.',
    settingsService: false,
    connector: false,
    slots: [],
    applyCount: 0,
    attempts: 0,
    lastAppliedAt: null,
    lastError: null,
    errors: []
  };

  var stopped = false;
  var starting = false;
  var retryTimer = null;
  var watchdogTimer = null;
  var settingsClient = null;
  var connector = null;
  var api;

  function recordError(where, value) {
    var message = String(value && value.message ? value.message : value);
    state.lastError = where + ': ' + message;
    state.errors.push({ where: where, message: message, at: new Date().toISOString() });
    if (state.errors.length > 12) state.errors.shift();
  }

  function setStatus(status, message) {
    state.status = status;
    state.message = message;
    if (typeof T.mark === 'function') T.mark('no-ads:' + status);
  }

  function platform() {
    return (W.Spicetify && W.Spicetify.Platform) || {};
  }

  function getTransport() {
    var p = platform();
    var user = p.UserAPI || {};
    var product = p.ProductStateAPI || {};
    return (product.productStateApi && product.productStateApi.transport) ||
      (user._product_state_service && user._product_state_service.transport) ||
      (user._product_state && user._product_state.transport) || null;
  }

  function getWebpackRuntime() {
    var direct = W.__webpack_require__ || W.__webpackRequire__;
    if (typeof direct === 'function' && direct.m) return direct;

    var chunk = W.rspackChunk || W.webpackChunkclient_web || W.rspackChunkclient_web;
    if (!chunk || typeof chunk.push !== 'function') return null;
    try {
      var runtime = chunk.push([[Symbol('tuneforge-audio-ad-control')], {}, function (require) { return require; }]);
      if (typeof runtime === 'function' && runtime.m) return runtime;
    } catch (e) {
      recordError('webpack runtime discovery', e);
    }
    return null;
  }

  function findSettingsConstructor(runtime) {
    if (!runtime || !runtime.m) return null;
    var ids = Object.keys(runtime.m);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var factory = runtime.m[id];
      if (typeof factory !== 'function' || String(factory).indexOf(SERVICE_ID) < 0) continue;
      var exported;
      try { exported = runtime(id); }
      catch (e) { recordError('load matching Ads Settings module', e); continue; }

      var candidates = [exported];
      if (exported && typeof exported === 'object') {
        try {
          Object.keys(exported).forEach(function (key) { candidates.push(exported[key]); });
        } catch (e) { recordError('inspect Ads Settings exports', e); }
      }
      for (var j = 0; j < candidates.length; j++) {
        var candidate = candidates[j];
        if (typeof candidate === 'function' && candidate.SERVICE_ID === SERVICE_ID) return candidate;
      }
    }
    return null;
  }

  function getSettingsClient() {
    if (settingsClient) return settingsClient;
    var transport = getTransport();
    var runtime = getWebpackRuntime();
    if (!transport || !runtime) return null;
    var Constructor = findSettingsConstructor(runtime);
    if (!Constructor) return null;
    try {
      settingsClient = new Constructor(transport);
      return settingsClient;
    } catch (e) {
      recordError('create Ads Settings client', e);
      return null;
    }
  }

  function getAdsConnector() {
    var managers = platform().AdManagers;
    return (managers && managers.audio && managers.audio.inStreamApi && managers.audio.inStreamApi.adsCoreConnector) ||
      (managers && managers.inStreamApi && managers.inStreamApi.adsCoreConnector) || null;
  }

  function bounded(promise, label) {
    return new Promise(function (resolve) {
      var finished = false;
      var timer = W.setTimeout(function () {
        if (finished) return;
        finished = true;
        recordError(label, 'timed out after ' + OPERATION_TIMEOUT_MS + ' ms');
        resolve({ ok: false, value: null });
      }, OPERATION_TIMEOUT_MS);
      Promise.resolve(promise).then(function (value) {
        if (finished) return;
        finished = true;
        W.clearTimeout(timer);
        resolve({ ok: true, value: value });
      }, function (error) {
        if (finished) return;
        finished = true;
        W.clearTimeout(timer);
        recordError(label, error);
        resolve({ ok: false, value: null });
      });
    });
  }

  function getSlotIds(settings) {
    if (typeof settings.getAllSlotSettings !== 'function') {
      return Promise.resolve(FALLBACK_SLOT_IDS.slice());
    }
    var read;
    try { read = settings.getAllSlotSettings({}); }
    catch (e) {
      recordError('read Spotify ad slots', e);
      return Promise.resolve(FALLBACK_SLOT_IDS.slice());
    }
    return bounded(read, 'read Spotify ad slots').then(function (result) {
      var entries = result.ok && result.value && Array.isArray(result.value.slotSettings)
        ? result.value.slotSettings : [];
      var ids = entries.map(function (entry) { return entry && entry.id; })
        .filter(function (id) { return typeof id === 'string' && id.length > 0; });
      return ids.length ? Array.from(new Set(ids)) : FALLBACK_SLOT_IDS.slice();
    });
  }

  function applyToSlots(slotIds) {
    if (stopped) return Promise.resolve(false);
    if (!settingsClient || typeof settingsClient.updateAdServerEndpoint !== 'function') {
      setStatus('unsupported', 'Spotify does not expose the required ad-server endpoint setting. No changes were made.');
      return Promise.resolve(false);
    }
    if (!slotIds || !slotIds.length) {
      setStatus('unsupported', 'Spotify did not expose any ad slots. No changes were made.');
      return Promise.resolve(false);
    }
    return bounded(settingsClient.updateAdServerEndpoint({ slotIds: slotIds, url: DEAD_ENDPOINT }),
      'apply local ad endpoint override').then(function (result) {
      if (!result.ok) {
        setStatus('error', 'Spotify rejected the ad endpoint override. No playback controls or volume were changed.');
        return false;
      }
      state.slots = slotIds.slice();
      state.applyCount++;
      state.lastAppliedAt = new Date().toISOString();
      setStatus('active', 'Local ad endpoint override applied to ' + slotIds.length + ' Spotify ad slots. Coverage depends on Spotify version.');
      return true;
    });
  }

  function applyCurrentSettings() {
    return getSlotIds(settingsClient).then(applyToSlots);
  }

  function startWatchdog() {
    if (watchdogTimer) W.clearInterval(watchdogTimer);
    watchdogTimer = W.setInterval(function () {
      if (stopped || !settingsClient) return;
      applyCurrentSettings();
    }, WATCHDOG_MS);
  }

  function start() {
    if (stopped || starting) return;
    starting = true;
    state.attempts++;
    settingsClient = getSettingsClient();
    connector = getAdsConnector();

    if (!settingsClient || !connector) {
      starting = false;
      if (state.attempts >= MAX_RETRIES) {
        setStatus('unsupported', 'This Spotify build did not expose the required ad services. No changes were made.');
        return;
      }
      retryTimer = W.setTimeout(start, RETRY_MS);
      return;
    }

    state.settingsService = typeof settingsClient.updateAdServerEndpoint === 'function';
    state.connector = true;
    if (!state.settingsService) {
      starting = false;
      setStatus('unsupported', 'Spotify exposed an Ads Settings service, but not the reversible-to-reload endpoint API. No changes were made.');
      return;
    }

    applyCurrentSettings().then(function (applied) {
      starting = false;
      if (stopped) return;
      if (applied) startWatchdog();
    }).catch(function (e) {
      starting = false;
      recordError('initialize ad control', e);
      setStatus('error', 'Ad control could not initialize. Playback volume and controls were not changed.');
    });
  }

  function status() {
    return {
      name: state.name,
      version: state.version,
      status: state.status,
      message: state.message,
      settingsService: state.settingsService,
      connector: state.connector,
      slots: state.slots.slice(),
      applyCount: state.applyCount,
      attempts: state.attempts,
      lastAppliedAt: state.lastAppliedAt,
      lastError: state.lastError,
      recentErrors: state.errors.slice(-5),
      note: 'Disable the Store item and reload Spotify to restore the client’s normal ad routing.'
    };
  }

  function disable() {
    stopped = true;
    if (retryTimer) W.clearTimeout(retryTimer);
    if (watchdogTimer) W.clearInterval(watchdogTimer);
    retryTimer = null;
    watchdogTimer = null;
    setStatus('reload-required', 'Ad control has stopped reapplying. Reload Spotify to restore its normal ad endpoint settings.');
    return Promise.resolve(status());
  }

  function enable() {
    if (starting || (!stopped && state.status === 'active')) return Promise.resolve(status());
    stopped = false;
    state.attempts = 0;
    state.lastError = null;
    setStatus('starting', 'Retrying Spotify ad-service discovery.');
    start();
    return Promise.resolve(status());
  }

  function dispose() {
    return disable().then(function () {
      if (W.TuneForgeNoAds === api) delete W.TuneForgeNoAds;
    });
  }

  api = {
    version: VERSION,
    status: status,
    enable: enable,
    disable: disable,
    retry: enable,
    dispose: dispose
  };

  var previousApi = W.TuneForgeNoAds;
  W.TuneForgeNoAds = api;
  if (previousApi && typeof previousApi.dispose === 'function') {
    try { Promise.resolve(previousApi.dispose()).then(start, start); }
    catch (e) { recordError('dispose previous instance', e); start(); }
  } else {
    start();
  }
})(window);
