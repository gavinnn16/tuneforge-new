/* TuneForge Spicetify-compatibility shim (browser side). Implements ONLY what can be done without
   Spotify internals; everything else stays undefined so extensions can feature-detect.
   Spec source: spicetify/cli globals.d.ts (Player, Keyboard, LocalStorage). */
(function (W) {
  var T = W.TuneForge = W.TuneForge || { errors: [], loaded: [] };
  var S = W.Spicetify = W.Spicetify || {};
  S.__tuneforge = true;
  if (T.mark) T.mark('shim');
  function fail(where, e) { T.errors.push({ src: where, error: String(e && e.message || e) }); }

  /* ---------- Player: pure-JS parts ---------- */
  var P = S.Player = S.Player || {};
  P.eventListeners = P.eventListeners || {};
  P.addEventListener = function (type, cb) { (P.eventListeners[type] = P.eventListeners[type] || []).push(cb); };
  P.removeEventListener = function (type, cb) { var l = P.eventListeners[type]; if (l) P.eventListeners[type] = l.filter(function (x) { return x !== cb; }); };
  P.dispatchEvent = function (ev) { (P.eventListeners[ev.type] || []).slice().forEach(function (cb) { try { cb(ev); } catch (e) { fail('Player.' + ev.type, e); } }); };
  P.formatTime = function (ms) { var s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60), r = s % 60; return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; };

  /* Controls need Spotify's player object. bindPlayer(origin, getState) is called by whatever finds it;
     each method exists only if the matching origin function exists. Method names are candidates, to be
     confirmed on a real client. State fields follow PlayerState in globals.d.ts. */
  T.bindPlayer = function (origin, getState) {
    P.origin = origin;
    var st = function () { return getState() || {}; }, has = function (n) { return origin && typeof origin[n] === 'function'; };
    if (getState) {
      Object.defineProperty(P, 'data', { configurable: true, get: st });
      P.isPlaying = function () { return !st().isPaused; };
      P.getDuration = function () { return st().duration || 0; };
      P.getProgress = function () { var s = st(); return (s.positionAsOfTimestamp || 0) + (s.isPaused ? 0 : Date.now() - (s.timestamp || Date.now())); };
      P.getProgressPercent = function () { var d = P.getDuration(); return d ? P.getProgress() / d : 0; };
      P.getShuffle = function () { return !!st().shuffle; };
      P.getRepeat = function () { return st().repeat || 0; };
    }
    if (has('resume')) P.play = function () { return origin.resume(); };
    if (has('pause')) P.pause = function () { return origin.pause(); };
    if (has('skipToNext')) P.next = function () { return origin.skipToNext(); };
    if (has('skipToPrevious')) P.back = function () { return origin.skipToPrevious(); };
    if (has('seekTo') && getState) {
      P.seek = function (pos) { return origin.seekTo(pos > 0 && pos <= 1 ? Math.round(pos * P.getDuration()) : pos); };   // spec: 0..1 fraction or ms
      P.skipBack = function (a) { return P.seek(Math.max(0, P.getProgress() - (a == null ? 15000 : a))); };
      P.skipForward = function (a) { return P.seek(P.getProgress() + (a == null ? 15000 : a)); };
    }
    if (P.play && P.pause && getState) P.togglePlay = function () { return P.isPlaying() ? P.pause() : P.play(); };
    if (has('setShuffle') && getState) { P.setShuffle = function (b) { return origin.setShuffle(!!b); }; P.toggleShuffle = function () { return P.setShuffle(!P.getShuffle()); }; }
    if (has('setRepeat') && getState) { P.setRepeat = function (m) { return origin.setRepeat(m); }; P.toggleRepeat = function () { return P.setRepeat((P.getRepeat() + 1) % 3); }; }
  };

  /* Volume via PlaybackAPI (names confirmed present on 1.3.11: getVolume/setVolume/raiseVolume/lowerVolume).
     getVolume may be async, so the sync getter returns the last value read (refreshed every second). */
  T.bindVolume = function (api) {
    var vol = null;
    (function loop() { try { var r = api.getVolume(); if (r && typeof r.then === 'function') r.then(function (v) { vol = v; }, function () {}); else if (typeof r === 'number') vol = r; } catch (e) {} setTimeout(loop, 1000); })();
    if (typeof api.getVolume === 'function') P.getVolume = function () { return vol; };
    if (typeof api.setVolume === 'function') P.setVolume = function (v) { vol = Math.max(0, Math.min(1, v)); return api.setVolume(vol); };
    if (typeof api.raiseVolume === 'function') P.increaseVolume = function () { return api.raiseVolume(); };
    if (typeof api.lowerVolume === 'function') P.decreaseVolume = function () { return api.lowerVolume(); };
  };
  /* Mute via PlaybackAPI.getMuteHelper() (confirmed: isMuted, setMuted, mute, unmute, toggleMute). */
  T.bindMute = function (api) {
    var mh; try { mh = api.getMuteHelper(); } catch (e) { return; } if (!mh) return;
    if (typeof mh.isMuted !== 'undefined') P.getMute = function () { return typeof mh.isMuted === 'function' ? mh.isMuted() : mh.isMuted; };
    if (typeof mh.setMuted === 'function') P.setMute = function (b) { return mh.setMuted(!!b); };
    if (typeof mh.toggleMute === 'function') P.toggleMute = function () { return mh.toggleMute(); };
  };
  /* Why does Spotify restrict an action? Reasons come from PlayerState.restrictions (shape confirmed on a live client). */
  var RKEYS = { next: 'disallowSkippingNextReasons', prev: 'disallowSkippingPreviousReasons', seek: 'disallowSeekingReasons', pause: 'disallowPausingReasons', resume: 'disallowResumingReasons', shuffle: 'disallowTogglingShuffleReasons', repeat: 'disallowTogglingRepeatContextReasons', queue: 'disallowAddToQueueReasons' };
  /* Spicetify.Queue (PARTIAL: track/nextTracks/prevTracks from PlayerState; queueRevision not provided). */
  T.bindState = function (getState) {
    P.explainRestriction = function (kind) { try { var r = getState().restrictions; return (r && r[RKEYS[kind]]) || []; } catch (e) { return []; } };
    try { Object.defineProperty(S, 'Queue', { configurable: true, get: function () { var st = getState() || {}; return { track: st.item, nextTracks: st.nextItems || [], prevTracks: st.previousItems || [] }; } }); } catch (e) {}
  };

  /* Queue via PlayerAPI (names confirmed present). ARGUMENT SHAPE ({uri} objects) is an UNVERIFIED assumption until tested on a device. */
  T.bindQueue = function (api) {
    var wrap = function (u) { return [].concat(u).map(function (x) { return typeof x === 'string' ? { uri: x } : x; }); };
    if (typeof api.addToQueue === 'function') S.addToQueue = function (uris) { return api.addToQueue(wrap(uris)); };
    if (typeof api.removeFromQueue === 'function') S.removeFromQueue = function (uris) { return api.removeFromQueue(wrap(uris)); };
  };

  /* ---------- Platform from Spotify's DI container (captured by the expose-container patch) ---------- */
  var API_NAMES = ['ActionStoreAPI','ClipboardAPI','ConnectDeviceManagementAPI','ConnectDevicesAPI','ConnectTransferAPI','DeepLinkAPI','FollowAPI','LifecycleAPI','ListPlatformAPI','OSNotificationsAPI','OfflineAPI','PlayHistoryAPI','PlaybackAPI','PlayerAPI','PlaylistPermissionsAPI','PrivateSessionAPI','ProductStateAPI','PubSubAPI','RecentsAPI','RootlistAPI','ShuffleAPI','UserAPI','YourLibraryTagsAPI','ZoomAPI'];
  T.bindContainer = function (c) {
    var Pl = S.Platform = S.Platform || {}; T.platformErrors = [];
    API_NAMES.forEach(function (n) { try { var v = c.resolve(Symbol.for(n)); if (v) Pl[n] = v; } catch (e) { T.platformErrors.push(n + ': ' + (e && e.message)); } });
    /* Optional Spotify ad-manager bridge. Some client builds do not expose this
       DI token; in that case TuneForge's ad-control extension safely reports
       unsupported and makes no changes. */
    try { var adManagers = c.resolve(Symbol.for('AdManagers')); if (adManagers && typeof adManagers === 'object') Pl.AdManagers = adManagers; } catch (e) {}
    if (Pl.PlayerAPI && typeof Pl.PlayerAPI.getState === 'function') T.bindPlayer(Pl.PlayerAPI, function () { return Pl.PlayerAPI.getState(); });
    if (Pl.PlaybackAPI) { T.bindVolume(Pl.PlaybackAPI); T.bindMute(Pl.PlaybackAPI); }
    if (Pl.PlayerAPI && typeof Pl.PlayerAPI.getState === 'function') T.bindState(function () { return Pl.PlayerAPI.getState(); });
    if (Pl.PlayerAPI) T.bindQueue(Pl.PlayerAPI);
    if (T.mark) T.mark('api:' + Object.keys(Pl).length + (S.Player && typeof S.Player.getDuration === 'function' ? '+player' : ''));
    return Object.keys(Pl);
  };
  (function wait(n) { if (W.__TF_CONTAINER__) { try { T.bindContainer(W.__TF_CONTAINER__); } catch (e) { fail('bindContainer', e); } } else if (n < 120) setTimeout(function () { wait(n + 1); }, 250); else if (T.mark) T.mark('NO-API(30s)'); })(0);

  /* ---------- Playbar.Button / Topbar.Button (anchors: data-testid hooks present in the real 1.3.11 code) ---------- */
  function mk(label, icon, onClick) {
    var d = W.document, b = d.createElement('button'); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label);
    b.style.cssText = 'cursor:pointer;display:inline-flex;align-items:center;justify-content:center;background:none;border:0';
    b.innerHTML = icon || ''; var svg = b.querySelector && b.querySelector('svg'); if (svg) { svg.setAttribute('width', '16'); svg.setAttribute('height', '16'); svg.style.fill = 'currentColor'; }
    b.addEventListener('click', function (e) { try { onClick(e); } catch (x) { fail('button:' + label, x); } }); return b;
  }
  /* Current Spotify (1.3.6+) changed the nav and player markup. Prefer the
     older nearby-button anchors when present, then mount into the new stable
     global-nav / now-playing-bar containers as a fallback. */
  T.findPlaybarSlot = function (mute) { var n = mute; for (var i = 0; i < 6 && n && n.parentElement; i++) { if (n.parentElement.children && n.parentElement.children.length >= 4) return n; n = n.parentElement; } return null; };
  var mounts = [], observing = false;
  function styleFallbackButton(m, kind) {
    m.el.classList.add(kind === 'topbar' ? 'tf-topbar-control' : 'tf-playbar-control');
    m.el.setAttribute('data-tf-control-kind', kind);
    m.styled = 1;
  }
  function reportButton(m, where) {
    if (m._tfReported) return;
    m._tfReported = true;
    if (T.mark) T.mark('button:' + m.kind + ':' + where);
  }
  function place(m) {
    var d = W.document;
    if (m.el.isConnected) return;
    try {
      if (m.kind === 'playbar') {
        var mute = d.querySelector('[data-testid="volume-bar-toggle-mute-button"]');
        if (mute) {
          var slot = T.findPlaybarSlot(mute);
          if (slot && slot.parentElement) {
            if (!m.styled) { m.el.className = mute.className; m.styled = 1; }
            m.el.setAttribute('data-tf-control-kind', 'playbar');
            slot.parentElement.insertBefore(m.el, slot);
            reportButton(m, 'legacy');
            return;
          }
        }
        var bar = d.querySelector('[data-testid="now-playing-bar"]');
        if (bar) {
          var host = bar.querySelector('[data-testid="extra-controls"]') ||
            bar.querySelector(':scope > div > div:last-child > div') ||
            bar.querySelector('[data-testid="player-controls"]') || bar;
          styleFallbackButton(m, 'playbar');
          host.appendChild(m.el);
          reportButton(m, 'modern-fallback');
          return;
        }
      } else {
        var fw = d.querySelector('[data-testid="top-bar-forward-button"]');
        if (fw && fw.parentElement) {
          if (!m.styled) { m.el.className = fw.className; m.styled = 1; }
          m.el.setAttribute('data-tf-control-kind', 'topbar');
          fw.parentElement.insertBefore(m.el, fw.nextSibling);
          reportButton(m, 'legacy');
          return;
        }
        var nav = d.querySelector('#global-nav-bar');
        if (nav) {
          styleFallbackButton(m, 'topbar');
          nav.appendChild(m.el);
          reportButton(m, 'modern-fallback');
          return;
        }
      }
    } catch (e) { fail('place', e); }
  }
  function observe() { if (observing || !W.MutationObserver || !W.document) return; observing = true; var t = null;
    new W.MutationObserver(function () { if (t) return; t = setTimeout(function () { t = null; mounts.forEach(place); }, 300); }).observe(W.document.documentElement, { childList: true, subtree: true }); }
  function buttonClass(kind) {
    function B(label, icon, onClick, disabled, active, registerOnCreate) {
      var self = this; this.label = label; this.icon = icon; this.onClick = onClick; this._disabled = !!disabled; this._active = !!active;
      this.element = mk(label, icon, function (e) { if (!self._disabled && self.onClick) self.onClick(e, self); }); this._m = { kind: kind, el: this.element }; this._apply();
      if (registerOnCreate !== false) this.register();
    }
    B.prototype._apply = function () { this.element.disabled = this._disabled; this.element.style.opacity = this._disabled ? '.5' : ''; this.element.style.color = this._active ? '#1ed760' : ''; this.element.setAttribute('aria-pressed', String(this._active)); };
    Object.defineProperty(B.prototype, 'disabled', { get: function () { return this._disabled; }, set: function (v) { this._disabled = !!v; this._apply(); } });
    Object.defineProperty(B.prototype, 'active', { get: function () { return this._active; }, set: function (v) { this._active = !!v; this._apply(); } });
    B.prototype.register = function () { if (mounts.indexOf(this._m) < 0) mounts.push(this._m); observe(); place(this._m); };
    B.prototype.deregister = function () { var i = mounts.indexOf(this._m); if (i >= 0) mounts.splice(i, 1); if (this.element.remove) this.element.remove(); };
    return B;
  }
  S.Playbar = S.Playbar || {}; S.Playbar.Button = buttonClass('playbar'); S.Topbar = S.Topbar || {}; S.Topbar.Button = buttonClass('topbar');

  /* ---------- LocalStorage ---------- */
  var KEYS = 'tuneforge:ls-keys';
  function tracked() { try { return JSON.parse(W.localStorage.getItem(KEYS) || '[]'); } catch (e) { return []; } }
  S.LocalStorage = {
    get: function (k) { try { return W.localStorage.getItem(k); } catch (e) { fail('LocalStorage.get', e); return null; } },
    set: function (k, v) { try { W.localStorage.setItem(k, String(v)); var t = tracked(); if (t.indexOf(k) < 0) { t.push(k); W.localStorage.setItem(KEYS, JSON.stringify(t)); } } catch (e) { fail('LocalStorage.set', e); } },
    remove: function (k) { try { W.localStorage.removeItem(k); } catch (e) { fail('LocalStorage.remove', e); } },
    /* DEVIATION from the spec ("empties all pairs"): only removes keys written through this API, so extensions cannot wipe Spotify's own storage. */
    clear: function () { try { tracked().forEach(function (k) { W.localStorage.removeItem(k); }); W.localStorage.removeItem(KEYS); } catch (e) { fail('LocalStorage.clear', e); } }
  };

  /* ---------- Keyboard (registerIsolatedShortcut and KEYS intentionally omitted: semantics/values unverified) ---------- */
  var reg = [], installed = false;
  function norm(k) { var d = typeof k === 'string' ? { key: k } : k; return { key: String(d.key).toLowerCase(), ctrl: !!d.ctrl, shift: !!d.shift, alt: !!d.alt, meta: !!d.meta }; }
  function same(a, b) { return a.key === b.key && a.ctrl === b.ctrl && a.shift === b.shift && a.alt === b.alt && a.meta === b.meta; }
  function typing(t) { return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable === true); }
  function install() { if (installed || !W.document) return; installed = true;
    W.document.addEventListener('keydown', function (e) { var d = { key: String(e.key).toLowerCase(), ctrl: !!e.ctrlKey, shift: !!e.shiftKey, alt: !!e.altKey, meta: !!e.metaKey };
      reg.forEach(function (r) { if (same(r.def, d) && (r.important || !typing(e.target))) { try { r.cb(e); } catch (x) { fail('Keyboard', x); } } }); }); }
  function add(keys, cb, important) { install(); reg.push({ def: norm(keys), cb: cb, important: important }); }
  S.Keyboard = {
    registerShortcut: function (k, cb) { add(k, cb, false); },
    registerImportantShortcut: function (k, cb) { add(k, cb, true); },
    _deregisterShortcut: function (k) { var n = norm(k); reg = reg.filter(function (r) { return r.important || !same(r.def, n); }); },
    deregisterImportantShortcut: function (k) { var n = norm(k); reg = reg.filter(function (r) { return !r.important || !same(r.def, n); }); },
    changeShortcut: function (k, nk) { var n = norm(k), m = norm(nk); reg.forEach(function (r) { if (same(r.def, n)) r.def = m; }); }
  };

  /* ---------- Notification (string messages only; React nodes are stringified) ---------- */
  S.showNotification = function (msg, isError, ms) {
    try { var d = W.document, el = d.createElement('div'); el.textContent = String(msg);
      el.style.cssText = 'position:fixed;bottom:96px;left:50%;transform:translateX(-50%);padding:10px 16px;border-radius:8px;z-index:99999;color:#fff;background:' + (isError ? '#c0392b' : '#333');
      d.body.appendChild(el); setTimeout(function () { el.remove && el.remove(); }, ms || 3000); } catch (e) { fail('showNotification', e); }
  };

  /* ---------- Honest compatibility report, checked against the official API names ---------- */
  var SPEC = { Player: ['addEventListener','back','decreaseVolume','dispatchEvent','formatTime','getDuration','getHeart','getMute','getProgress','getProgressPercent','getRepeat','getShuffle','getVolume','increaseVolume','isPlaying','next','pause','play','playUri','removeEventListener','seek','setMute','setRepeat','setShuffle','setVolume','skipBack','skipForward','toggleHeart','toggleMute','togglePlay','toggleRepeat','toggleShuffle'],
    Keyboard: ['registerShortcut','registerIsolatedShortcut','registerImportantShortcut','_deregisterShortcut','deregisterImportantShortcut','changeShortcut','KEYS'],
    LocalStorage: ['clear','get','remove','set'] };
  T.compat = function () { var out = { available: [], missing: [] };
    Object.keys(SPEC).forEach(function (ns) { SPEC[ns].forEach(function (m) { ((S[ns] && typeof S[ns][m] !== 'undefined') ? out.available : out.missing).push(ns + '.' + m); }); });
    ['Playbar.Button','Topbar.Button'].forEach(function (m) { var p = m.split('.'); (S[p[0]] && typeof S[p[0]][p[1]] === 'function' ? out.available : out.missing).push(m); });
    ['showNotification'].forEach(function (m) { (typeof S[m] === 'function' ? out.available : out.missing).push(m); });
    ['addToQueue','removeFromQueue','colorExtractor','getAudioData','Platform','CosmosAsync','Queue','Menu','URI','ContextMenu','PopupModal','Panel','React','ReactDOM','ReactComponent','ReactHook','GraphQL','Config','SVGIcons','TippyProps','AppTitle'].forEach(function (m) { if (typeof S[m] === 'undefined') out.missing.push(m); else out.available.push(m); });
    return out; };
})(typeof window !== 'undefined' ? window : this);
