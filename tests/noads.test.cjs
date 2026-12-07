'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const extensionPath = path.join(__dirname, '..', 'payload', 'ext', 'tuneforge-noads.js');
const source = fs.readFileSync(extensionPath, 'utf8');

function createHarness(options = {}) {
  const operations = [];
  let slotIds = ['preroll', 'stream', 'leaderboard', 'podcast-midroll-1'];
  let watchdog = null;
  let watchdogCleared = false;

  function AdsSettings(transport) {
    assert.ok(transport, 'Settings client should receive Spotify product-state transport');
    if (options.missingEndpointApi) return;
    this.getAllSlotSettings = () => Promise.resolve({ slotSettings: slotIds.map(id => ({ id })) });
    this.updateAdServerEndpoint = ({ slotIds: ids, url }) => {
      operations.push({ type: 'endpoint', slotIds: ids.slice(), url });
      return Promise.resolve();
    };
  }
  AdsSettings.SERVICE_ID = 'spotify.ads.esperanto.proto.Settings';

  const runtime = function (id) {
    assert.equal(id, 'ads-settings-module');
    return AdsSettings;
  };
  runtime.m = {
    'ads-settings-module': function ads_settings_factory() {
      return 'spotify.ads.esperanto.proto.Settings';
    }
  };

  const connector = {};
  const window = {
    TuneForge: { mark() {} },
    Spicetify: {
      Platform: {
        UserAPI: { _product_state_service: { transport: {} } },
        AdManagers: { audio: { inStreamApi: { adsCoreConnector: connector } } }
      }
    },
    rspackChunk: { push() { return runtime; } },
    setTimeout(fn, ms) {
      if (options.fastTimers) { queueMicrotask(fn); return 1; }
      return setTimeout(fn, ms);
    },
    clearTimeout,
    setInterval(fn, ms) { watchdog = fn; return 2; },
    clearInterval() { watchdogCleared = true; }
  };

  vm.runInNewContext(source, {
    window, console, Promise, Map, Set, WeakMap, Symbol, Date, Object, Array, String, Error
  });
  return {
    window, operations, connector,
    setSlots(ids) { slotIds = ids.slice(); },
    runWatchdog() { assert.equal(typeof watchdog, 'function'); watchdog(); },
    watchdogWasCleared() { return watchdogCleared; }
  };
}

async function waitFor(predicate, timeoutMs = 2000) {
  const started = Date.now();
  while (!predicate()) {
    if (Date.now() - started > timeoutMs) throw new Error('Timed out waiting for test condition');
    await new Promise(resolve => setTimeout(resolve, 5));
  }
}

(async () => {
  const h = createHarness();
  await waitFor(() => h.window.TuneForgeNoAds.status().status === 'active');
  const active = h.window.TuneForgeNoAds.status();

  assert.equal(active.version, '0.2.1');
  assert.deepEqual(Array.from(active.slots), ['preroll', 'stream', 'leaderboard', 'podcast-midroll-1']);
  assert.equal(h.operations.length, 1);
  assert.deepEqual(Array.from(h.operations[0].slotIds), Array.from(active.slots));
  assert.equal(h.operations[0].url, 'http://127.0.0.1:49899/no-ads');

  // The watchdog must reapply the override to the current live slot list.
  h.setSlots(['preroll', 'stream', 'new-podcast-slot']);
  h.runWatchdog();
  await waitFor(() => h.operations.length === 2);
  assert.deepEqual(Array.from(h.operations[1].slotIds), ['preroll', 'stream', 'new-podcast-slot']);

  const disabled = await h.window.TuneForgeNoAds.disable();
  assert.equal(disabled.status, 'reload-required');
  assert.equal(h.watchdogWasCleared(), true);
  assert.match(disabled.message, /Reload Spotify/);
  console.log('PASS: endpoint override, live slot refresh, loopback-only target, and reload-required disable state');

  const unsupported = createHarness({ missingEndpointApi: true, fastTimers: true });
  await waitFor(() => unsupported.window.TuneForgeNoAds.status().status === 'unsupported');
  assert.equal(unsupported.operations.length, 0, 'missing endpoint API must make no changes');
  console.log('PASS: missing endpoint API fails closed without changing Spotify settings');

  // Static scan executable source only; comments explain forbidden APIs and must not trigger it.
  const executable = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const forbidden = [
    /\bfetch\s*\(/i, /XMLHttpRequest/i, /WebSocket/i, /sendBeacon/i,
    /\beval\s*\(/i, /new\s+Function\s*\(/i, /document\.cookie/i,
    /https?:\/\/(?!127\.0\.0\.1:49899\/no-ads)/i,
    /child_process/i, /process\.env/i, /setVolume/i,
    /spicetify\s+apply/i, /Invoke-WebRequest/i, /\biex\b/i
  ];
  for (const pattern of forbidden) {
    assert.equal(pattern.test(executable), false, 'executable source must not contain ' + pattern);
  }
  console.log('PASS: executable source scan found no remote download, telemetry, credential, dynamic-code, installer, or volume-control indicators');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
