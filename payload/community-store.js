/* TuneForge Community Store
 * Live discovery based on the public Spicetify Marketplace catalogue conventions.
 * Community extensions are third-party JavaScript and are loaded only after a
 * separate, explicit install confirmation. Community apps are directory entries only.
 */
(function (W) {
  'use strict';
  var D = W.document, T = W.TuneForge || (W.TuneForge = {});
  var API = 'https://api.github.com';
  var RAW = 'https://raw.githubusercontent.com';
  var SNIPPETS_URL = RAW + '/spicetify/marketplace/main/resources/snippets.json';
  var STORE_KEY = 'tuneforge:community:v1';
  var CACHE_PREFIX = 'tuneforge:community-cache:v1:';
  var CACHE_TTL = 20 * 60 * 1000;
  var PAGE_SIZE = 30;
  var MAX_TEXT = 700000;
  var TOPICS = { Extensions: 'spicetify-extensions', Themes: 'spicetify-themes', Apps: 'spicetify-apps' };
  var state = { tab: 'Extensions', q: '', sort: 'stars', page: 1, total: 0, rows: [], loading: false, error: '', open: '', archived: false, loaded: false, next: true };
  if (T.mark) T.mark('community-store');

  function h(tag, css, value) { var e = D.createElement(tag); if (css) e.style.cssText = css; if (value != null) e.textContent = String(value); return e; }
  function btn(label, fn, primary) { var b = h('button', 'cursor:pointer;border:0;border-radius:14px;padding:6px 12px;margin:2px;font:600 12px sans-serif;background:' + (primary ? '#1ed760' : '#2a2a2a') + ';color:' + (primary ? '#000' : '#fff')); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); return b; }
  function link(label, url) { var a = h('a', 'color:#1ed760;font:11px sans-serif;margin-right:10px'); a.textContent = label; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
  function safeText(x, max) { return typeof x === 'string' ? x.slice(0, max || 500) : ''; }
  function validName(x) { return typeof x === 'string' && /^[A-Za-z0-9_.-]{1,100}$/.test(x) && x !== '.' && x !== '..'; }
  function validPath(x) {
    if (typeof x !== 'string' || !x || x.length > 220 || /^https?:\/\//i.test(x) || x.charAt(0) === '/') return false;
    var parts = x.split('/');
    return parts.every(function (p) { return p && p !== '.' && p !== '..' && /^[A-Za-z0-9_.@+-]+$/.test(p); });
  }
  function rawUrl(owner, repo, branch, path) {
    if (!validName(owner) || !validName(repo) || !validPath(path) || typeof branch !== 'string' || !/^[A-Za-z0-9_.\/-]{1,120}$/.test(branch) || branch.indexOf('..') >= 0) return '';
    return RAW + '/' + owner + '/' + repo + '/' + branch.split('/').map(encodeURIComponent).join('/') + '/' + path.split('/').map(encodeURIComponent).join('/');
  }
  function fetchText(url, max) {
    if (typeof url !== 'string' || url.indexOf('https://') !== 0) return Promise.reject(new Error('Only HTTPS resources are allowed.'));
    var controller = typeof W.AbortController === 'function' ? new W.AbortController() : null;
    var timer = controller ? W.setTimeout(function () { controller.abort(); }, 12000) : null;
    return W.fetch(url, { method: 'GET', credentials: 'omit', redirect: 'follow', signal: controller ? controller.signal : undefined })
      .then(function (res) {
        if (!res.ok) {
          var e = new Error(res.status === 403 || res.status === 429 ? 'GitHub rate limit reached. Try again later.' : 'Request failed (' + res.status + ').');
          e.status = res.status; throw e;
        }
        var len = Number(res.headers && res.headers.get && res.headers.get('content-length') || 0);
        if (len && len > (max || MAX_TEXT)) throw new Error('The remote file is larger than TuneForge allows.');
        return res.text();
      }).then(function (txt) {
        if (txt.length > (max || MAX_TEXT)) throw new Error('The remote file is larger than TuneForge allows.');
        return txt;
      }).finally(function () { if (timer) W.clearTimeout(timer); });
  }
  function fetchJson(url, max) { return fetchText(url, max).then(function (s) { try { return JSON.parse(s); } catch (e) { throw new Error('GitHub returned invalid JSON.'); } }); }
  function getCache(key) {
    try {
      var x = JSON.parse(W.sessionStorage.getItem(CACHE_PREFIX + key) || 'null');
      if (x && Date.now() - x.at < CACHE_TTL) return x.value;
    } catch (e) {}
    return null;
  }
  function putCache(key, value) { try { W.sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ at: Date.now(), value: value })); } catch (e) {} }
  function readStore() {
    try {
      var x = JSON.parse(W.localStorage.getItem(STORE_KEY) || '{}');
      if (!x || typeof x !== 'object') return { extensions: {}, themes: {}, snippets: {} };
      return { extensions: x.extensions || {}, themes: x.themes || {}, snippets: x.snippets || {} };
    } catch (e) { return { extensions: {}, themes: {}, snippets: {} }; }
  }
  function writeStore(x) {
    try { W.localStorage.setItem(STORE_KEY, JSON.stringify(x)); return true; }
    catch (e) { return false; }
  }
  function idFor(type, owner, repo, path) { return 'community:' + type + ':' + owner + '/' + repo + ':' + path; }
  function authorText(m, owner) {
    if (Array.isArray(m.authors)) return m.authors.map(function (a) { return typeof a === 'string' ? a : a && a.name; }).filter(Boolean).join(', ') || owner;
    if (typeof m.authors === 'string') return m.authors;
    return owner;
  }
  function tagsOf(v) { if (Array.isArray(v)) return v.filter(function (x) { return typeof x === 'string'; }).slice(0, 12); if (typeof v === 'string') return [v]; return []; }
  function parseManifest(repo, m, type) {
    if (!m || typeof m !== 'object' || typeof m.name !== 'string' || typeof m.description !== 'string') return null;
    var entry = type === 'Extensions' ? m.main : type === 'Themes' ? m.usercss : null;
    if ((type === 'Extensions' || type === 'Themes') && !validPath(entry)) return null;
    if (type === 'Extensions' && !/\.js$/i.test(entry)) return null;
    if (type === 'Themes' && !validPath(m.schemes)) return null;
    var readme = validPath(m.readme) ? m.readme : 'README.md';
    var preview = validPath(m.preview) ? rawUrl(repo.owner, repo.name, m.branch || repo.branch, m.preview) : '';
    var branch = typeof m.branch === 'string' && /^[A-Za-z0-9_.\/-]{1,120}$/.test(m.branch) && m.branch.indexOf('..') < 0 ? m.branch : repo.branch;
    var itemPath = entry || (type === 'Themes' ? m.usercss : readme) || String(repo.items.length);
    return {
      id: idFor(type.toLowerCase(), repo.owner, repo.name, itemPath),
      type: type, name: safeText(m.name, 120), description: safeText(m.description, 700),
      owner: repo.owner, repo: repo.name, repoUrl: repo.url, branch: branch,
      path: entry || '', readmePath: readme,
      preview: validPath(m.preview) ? rawUrl(repo.owner, repo.name, branch, m.preview) : preview,
      stars: repo.stars, pushedAt: repo.pushedAt, createdAt: repo.createdAt, archived: repo.archived,
      author: authorText(m, repo.owner), tags: tagsOf(m.tags), manifest: m,
      rawEntry: entry ? rawUrl(repo.owner, repo.name, branch, entry) : ''
    };
  }
  function repoRows(category, page) {
    var key = category + ':' + page + ':' + (state.archived ? 'archived' : 'active');
    var cached = getCache(key); if (cached) return Promise.resolve(cached);
    var url = API + '/search/repositories?q=' + encodeURIComponent('topic:' + TOPICS[category]) + '&per_page=' + PAGE_SIZE + '&page=' + page + '&sort=stars&order=desc';
    return fetchJson(url, 1500000).then(function (data) {
      var all = Array.isArray(data.items) ? data.items : [];
      var rows = all.filter(function (r) { return state.archived || !r.archived; }).map(function (r) {
        return { owner: r.owner && r.owner.login, name: r.name, branch: r.default_branch, url: r.html_url,
          stars: Number(r.stargazers_count || 0), pushedAt: r.pushed_at || '', createdAt: r.created_at || '', archived: !!r.archived };
      }).filter(function (r) { return validName(r.owner) && validName(r.name) && validName(r.branch); });
      var result = { rows: rows, total: Number(data.total_count || 0), pageCount: all.length };
      putCache(key, result); return result;
    });
  }
  function manifestRows(repo, category) {
    var key = 'manifest:' + repo.owner + '/' + repo.name + ':' + repo.branch;
    var cached = getCache(key); if (cached) return Promise.resolve(cached);
    var url = rawUrl(repo.owner, repo.name, repo.branch, 'manifest.json');
    if (!url) return Promise.resolve([]);
    return fetchJson(url, 180000).then(function (data) {
      var list = Array.isArray(data) ? data : [data];
      var parsed = list.map(function (m) { return parseManifest(repo, m, category); }).filter(Boolean);
      putCache(key, parsed); return parsed;
    }).catch(function () { putCache(key, []); return []; });
  }
  function pool(list, limit, fn) {
    var at = 0, out = new Array(list.length);
    function worker() {
      var i = at++; if (i >= list.length) return Promise.resolve();
      return Promise.resolve(fn(list[i], i)).then(function (v) { out[i] = v; }, function () { out[i] = []; }).then(worker);
    }
    var jobs = []; for (var i = 0; i < Math.min(limit, list.length); i++) jobs.push(worker());
    return Promise.all(jobs).then(function () { return out.reduce(function (a, x) { return a.concat(x || []); }, []); });
  }
  function sortRows(rows) {
    var copy = rows.slice(), s = state.sort;
    copy.sort(function (a, b) {
      if (s === 'name') return a.name.localeCompare(b.name);
      if (s === 'newest') return String(b.createdAt).localeCompare(String(a.createdAt));
      if (s === 'updated') return String(b.pushedAt).localeCompare(String(a.pushedAt));
      return b.stars - a.stars;
    });
    return copy;
  }
  function loadSnippets() {
    var cached = getCache('snippets'); if (cached) return Promise.resolve(cached);
    return fetchJson(SNIPPETS_URL, 2500000).then(function (data) {
      if (!Array.isArray(data)) throw new Error('The official snippets catalogue has an unexpected format.');
      var rows = data.filter(function (x) { return x && typeof x.title === 'string' && typeof x.description === 'string' && typeof x.code === 'string'; })
        .map(function (x, i) { return { id: idFor('snippet', 'spicetify', 'marketplace', String(i) + '-' + x.title), type: 'Snippets',
          name: safeText(x.title, 120), description: safeText(x.description, 700), owner: 'spicetify', repo: 'marketplace',
          repoUrl: 'https://github.com/spicetify/marketplace', author: 'Spicetify community', stars: 0, tags: ['CSS'],
          code: x.code, preview: '', pushedAt: '', createdAt: '' }; });
      putCache('snippets', rows); return rows;
    });
  }
  function loadCategory(category, more) {
    if (state.loading) return;
    if (!more) { state.page = 1; state.rows = []; state.total = 0; state.next = true; }
    if (!state.next && more) return;
    state.loading = true; state.error = ''; repaint();
    if (category === 'Snippets') {
      loadSnippets().then(function (rows) { state.rows = rows; state.total = rows.length; state.next = false; state.loaded = true; })
        .catch(function (e) { state.error = e.message; }).finally(function () { state.loading = false; repaint(); });
      return;
    }
    var page = more ? state.page + 1 : 1;
    repoRows(category, page).then(function (feed) {
      return pool(feed.rows, 6, function (repo) { return manifestRows(repo, category); }).then(function (items) {
        state.rows = more ? state.rows.concat(items) : items;
        state.total = feed.total; state.page = page; state.next = feed.pageCount === PAGE_SIZE && page * PAGE_SIZE < feed.total;
      });
    }).then(function () { state.loaded = true; })
      .catch(function (e) { state.error = e.message || 'Could not load the community catalogue.'; })
      .finally(function () { state.loading = false; repaint(); });
  }
  function cssSafe(css) {
    if (typeof css !== 'string' || !css.trim() || css.length > 350000) throw new Error('CSS is empty or too large.');
    if (/@import\b/i.test(css) || /expression\s*\(/i.test(css) || /javascript\s*:/i.test(css) || /<\/style/i.test(css)) throw new Error('This CSS contains a construct TuneForge will not install.');
    return css;
  }
  function parseSchemes(text) {
    var out = {}, current = '', lines = String(text || '').split(/\r?\n/);
    lines.forEach(function (line) {
      var head = line.match(/^\s*\[([^\]]+)\]\s*$/);
      if (head) { current = safeText(head[1].trim(), 50); if (current) out[current] = {}; return; }
      var m = line.match(/^\s*([A-Za-z0-9_-]+)\s*=\s*(#[0-9a-fA-F]{6})\s*$/);
      if (m && current) out[current][m[1].toLowerCase()] = m[2].toLowerCase();
    });
    return out;
  }
  function schemeCss(scheme) {
    var map = { text: 'text', subtext: 'subtext', main: 'main', sidebar: 'sidebar', player: 'player', card: 'card',
      shadow: 'shadow', selectedrow: 'selected-row', button: 'button', buttonactive: 'button-active',
      buttondisabled: 'button-disabled', tabactive: 'tab-active', notification: 'notification',
      notificationerror: 'notification-error', misc: 'misc' };
    var out = [];
    Object.keys(scheme || {}).forEach(function (k) {
      var key = k.replace(/[-_]/g, '').toLowerCase();
      if (map[key] && /^#[0-9a-f]{6}$/i.test(scheme[k])) out.push('--spice-' + map[key] + ':' + scheme[k] + ' !important;');
    });
    return out.length ? ':root{' + out.join('') + '}' : '';
  }
  function applyCommunityCss() {
    var saved = readStore(), snippets = [];
    Object.keys(saved.snippets).forEach(function (id) {
      var x = saved.snippets[id]; if (x && x.enabled && typeof x.css === 'string') snippets.push(x.css);
    });
    var el = D.getElementById('tf-community-snippets');
    if (snippets.length) {
      if (!el) { el = h('style'); el.id = 'tf-community-snippets'; D.head.appendChild(el); }
      el.textContent = snippets.join('\n');
    } else if (el && el.parentNode) el.parentNode.removeChild(el);
    var active = Object.keys(saved.themes).map(function (id) { return saved.themes[id]; }).filter(function (x) { return x && x.active && typeof x.css === 'string'; })[0];
    var theme = D.getElementById('tf-community-theme');
    if (active) {
      if (!theme) { theme = h('style'); theme.id = 'tf-community-theme'; D.head.appendChild(theme); }
      theme.textContent = schemeCss(active.schemes && active.schemes[active.scheme]) + active.css;
    } else if (theme && theme.parentNode) theme.parentNode.removeChild(theme);
  }
  function renderDetails(box, it) {
    var detail = h('div', 'padding:9px;margin-top:8px;background:#202020;border-radius:8px;font:12px/1.45 sans-serif;color:#d0d0d0');
    detail.appendChild(h('div', 'white-space:pre-wrap', it.description));
    detail.appendChild(h('div', 'margin-top:6px;color:#aaa', 'Author: ' + it.author + '  ·  Stars: ' + it.stars + '  ·  ' + (it.archived ? 'Archived repository' : 'Community repository')));
    detail.appendChild(h('div', 'margin-top:6px'));
    detail.appendChild(link('Open repository', it.repoUrl));
    var readBtn = btn('Load README', function () {
      readBtn.disabled = true; readBtn.textContent = 'Loading README…';
      var url = rawUrl(it.owner, it.repo, it.branch || 'main', it.readmePath || 'README.md');
      fetchText(url, 180000).then(function (txt) {
        var pre = h('pre', 'white-space:pre-wrap;overflow-wrap:anywhere;max-height:240px;overflow:auto;background:#151515;padding:8px;border-radius:6px;color:#ddd;font:11px/1.45 monospace', txt);
        readBtn.parentNode.appendChild(pre); readBtn.textContent = 'README loaded';
      }).catch(function (e) { readBtn.textContent = 'README unavailable'; readBtn.parentNode.appendChild(h('div', 'color:#e7bd64', e.message)); });
    });
    if (it.type !== 'Snippets') detail.appendChild(readBtn);
    if (it.type === 'Extensions') detail.appendChild(h('div', 'margin-top:8px;color:#e7bd64', 'Security: this is third-party JavaScript. Once installed and enabled, it runs inside Spotify with access to the Spotify renderer. The permission list in its manifest is not a sandbox.'));
    if (it.type === 'Themes' || it.type === 'Snippets') detail.appendChild(h('div', 'margin-top:8px;color:#aaa', 'CSS can change Spotify’s appearance. TuneForge rejects @import and script-like CSS constructs, but styles can still load external image resources.'));
    if (it.type === 'Apps') detail.appendChild(h('div', 'margin-top:8px;color:#aaa', 'Community Apps are discovery links only. They are not installed into TuneForge because Spicetify Apps are not compatible with TuneForge’s app host.'));
    if (it.tags.length) detail.appendChild(h('div', 'margin-top:5px;color:#aaa', 'Tags: ' + it.tags.join(', ')));
    box.appendChild(detail);
  }
  function installExtension(it) {
    var message = 'Install ' + it.name + ' from ' + it.owner + '/' + it.repo + '?\n\nThis is third-party JavaScript. It will run inside Spotify and may read or change anything available to Spotify’s renderer. The permission list is not a sandbox. Install only if you trust the author and have reviewed the source.\n\nTuneForge pins the installed URL to a Git commit, does not auto-update it, and requires a Spotify reload.';
    if (!W.confirm(message)) return;
    var commitUrl = API + '/repos/' + it.owner + '/' + it.repo + '/commits/' + encodeURIComponent(it.branch || 'main');
    fetchJson(commitUrl, 180000).then(function (commit) {
      if (!commit || !/^[a-f0-9]{40}$/i.test(commit.sha || '')) throw new Error('Could not pin the extension to a Git commit. Nothing was installed.');
      var pinned = rawUrl(it.owner, it.repo, commit.sha, it.path);
      if (!pinned || pinned.indexOf(RAW + '/') !== 0) throw new Error('The extension source URL is not valid.');
      var saved = readStore();
      saved.extensions[it.id] = { id: it.id, name: it.name, owner: it.owner, repo: it.repo, repoUrl: it.repoUrl,
        author: it.author, sha: commit.sha, url: pinned, enabled: true, installedAt: new Date().toISOString(), version: commit.sha.slice(0, 7) };
      if (!writeStore(saved)) throw new Error('Could not save the extension. Your browser storage may be full.');
      state.error = ''; state.notice = 'Installed ' + it.name + '. Reload Spotify to start it.';
    }).catch(function (e) { state.error = e.message; }).finally(repaint);
  }
  function installTheme(it) {
    if (!W.confirm('Install the CSS theme "' + it.name + '" from ' + it.owner + '/' + it.repo + '?\n\nThis downloads CSS and a colour-scheme file. It does not execute JavaScript. CSS can still change Spotify’s appearance and may request external images.')) return;
    var cssUrl = rawUrl(it.owner, it.repo, it.branch, it.path), schemeUrl = rawUrl(it.owner, it.repo, it.branch, it.manifest.schemes);
    Promise.all([fetchText(cssUrl, 350000), fetchText(schemeUrl, 100000)]).then(function (parts) {
      var css = cssSafe(parts[0]), schemes = parseSchemes(parts[1]);
      if (!Object.keys(schemes).length) throw new Error('No usable colour schemes were found. Nothing was installed.');
      var saved = readStore(); saved.themes[it.id] = { id: it.id, name: it.name, owner: it.owner, repo: it.repo, repoUrl: it.repoUrl,
        author: it.author, css: css, schemes: schemes, scheme: Object.keys(schemes)[0], active: false, installedAt: new Date().toISOString() };
      if (!writeStore(saved)) throw new Error('Could not save the theme. Your browser storage may be full.');
      state.notice = 'Installed ' + it.name + '. Use Apply from Installed to activate it.';
    }).catch(function (e) { state.error = e.message; }).finally(repaint);
  }
  function installSnippet(it) {
    if (!W.confirm('Install CSS snippet "' + it.name + '" from the official Spicetify Marketplace catalogue?\n\nIt is CSS only, not JavaScript. CSS can change Spotify’s interface and may load external image resources.')) return;
    try {
      var css = cssSafe(it.code), saved = readStore();
      saved.snippets[it.id] = { id: it.id, name: it.name, owner: 'spicetify', repo: 'marketplace', css: css, enabled: true, installedAt: new Date().toISOString() };
      if (!writeStore(saved)) throw new Error('Could not save the snippet. Your browser storage may be full.');
      applyCommunityCss(); state.notice = 'Installed ' + it.name + '.';
    } catch (e) { state.error = e.message; }
    repaint();
  }
  function applyTheme(id) {
    var saved = readStore();
    Object.keys(saved.themes).forEach(function (key) { saved.themes[key].active = key === id; });
    if (!writeStore(saved)) { state.error = 'Could not save the active theme.'; return; }
    applyCommunityCss(); state.notice = 'Community theme applied. It replaces the previous community theme.';
    repaint();
  }
  function removeItem(type, id) {
    var saved = readStore();
    if (type === 'Extensions') delete saved.extensions[id];
    if (type === 'Themes') delete saved.themes[id];
    if (type === 'Snippets') delete saved.snippets[id];
    if (!writeStore(saved)) { state.error = 'Could not update local storage.'; return; }
    applyCommunityCss();
    state.notice = type === 'Extensions' ? 'Removed. Reload Spotify to stop the currently loaded extension.' : 'Removed ' + type.slice(0, -1).toLowerCase() + '.';
    repaint();
  }
  function installedView(box) {
    var saved = readStore(), groups = [['Extensions', saved.extensions], ['Themes', saved.themes], ['Snippets', saved.snippets]];
    groups.forEach(function (g) {
      var ids = Object.keys(g[1]); if (!ids.length) return;
      box.appendChild(h('div', 'font:700 11px sans-serif;color:#b3b3b3;margin:12px 0 4px;text-transform:uppercase', 'Community ' + g[0] + ' (' + ids.length + ')'));
      ids.forEach(function (id) {
        var it = g[1][id], controls = h('div', 'display:flex;align-items:center;gap:4px;flex:none');
        if (g[0] === 'Extensions') {
          var c = h('input'); c.type = 'checkbox'; c.checked = it.enabled !== false; c.title = 'Enable extension'; c.addEventListener('change', function () { var s = readStore(); s.extensions[id].enabled = c.checked; writeStore(s); state.notice = 'Extension state saved. Reload Spotify to apply.'; repaint(); }); controls.appendChild(c);
        } else if (g[0] === 'Snippets') {
          var sc = h('input'); sc.type = 'checkbox'; sc.checked = it.enabled !== false; sc.title = 'Enable snippet'; sc.addEventListener('change', function () { var s = readStore(); s.snippets[id].enabled = sc.checked; writeStore(s); applyCommunityCss(); repaint(); }); controls.appendChild(sc);
        } else {
          controls.appendChild(btn(it.active ? 'Active' : 'Apply', function () { applyTheme(id); }, !it.active));
          var names = Object.keys(it.schemes || {}), sel = h('select', 'background:#2a2a2a;color:#fff;border:0;border-radius:6px;padding:5px;max-width:110px');
          names.forEach(function (n) { var op = h('option'); op.value = n; op.textContent = n; sel.appendChild(op); }); sel.value = it.scheme;
          sel.addEventListener('change', function () { var s = readStore(); s.themes[id].scheme = sel.value; writeStore(s); applyCommunityCss(); });
          controls.appendChild(sel);
        }
        controls.appendChild(btn('Remove', function () { if (W.confirm('Remove ' + it.name + ' from TuneForge?')) removeItem(g[0], id); }));
        box.appendChild(h('div', 'display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #2a2a2a'));
        var row = box.lastChild, left = h('div', 'min-width:0'); left.appendChild(h('div', 'font:600 12px sans-serif', it.name)); left.appendChild(h('div', 'font:11px sans-serif;color:#aaa', it.owner + '/' + it.repo + ' · ' + (it.version || 'community') + (it.active ? ' · Active' : ''))); row.appendChild(left); row.appendChild(controls);
      });
    });
    if (!Object.keys(saved.extensions).length && !Object.keys(saved.themes).length && !Object.keys(saved.snippets).length) box.appendChild(h('div', 'font:12px sans-serif;color:#aaa;padding:10px 0', 'No community items installed yet.'));
  }
  function card(box, it) {
    var wrap = h('div', 'padding:10px 0;border-bottom:1px solid #2a2a2a'), head = h('div', 'display:flex;gap:10px;align-items:flex-start');
    if (it.preview) {
      var img = h('img', 'width:76px;height:58px;object-fit:cover;border-radius:6px;background:#242424;flex:none'); img.loading = 'lazy'; img.alt = ''; img.src = it.preview; img.onerror = function () { img.remove(); }; head.appendChild(img);
    }
    var info = h('div', 'min-width:0;flex:1'); info.appendChild(h('div', 'font:600 13px sans-serif;color:#fff', it.name));
    info.appendChild(h('div', 'font:11px sans-serif;color:#aaa;margin-top:2px', (it.type === 'Snippets' ? 'CSS snippet' : it.type.slice(0, -1)) + ' · ' + it.author + ' · ' + (it.stars ? it.stars + ' stars' : 'official catalogue') + (it.archived ? ' · Archived' : '')));
    info.appendChild(h('div', 'font:12px sans-serif;color:#d0d0d0;margin-top:4px', it.description));
    if (it.tags.length) info.appendChild(h('div', 'font:10px sans-serif;color:#999;margin-top:4px', it.tags.join(' · ')));
    head.appendChild(info); wrap.appendChild(head);
    var controls = h('div', 'display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;margin-top:5px');
    controls.appendChild(link('GitHub', it.repoUrl));
    var bucket = it.type === 'Extensions' ? 'extensions' : it.type === 'Themes' ? 'themes' : it.type === 'Snippets' ? 'snippets' : null;
    var isInstalled = !!(bucket && readStore()[bucket][it.id]);
    if (it.type === 'Extensions' && !isInstalled) controls.appendChild(btn('Install', function () { installExtension(it); }, true));
    else if (it.type === 'Themes' && !isInstalled) controls.appendChild(btn('Install CSS theme', function () { installTheme(it); }, true));
    else if (it.type === 'Snippets' && !isInstalled) controls.appendChild(btn('Install CSS', function () { installSnippet(it); }, true));
    else if (it.type === 'Apps') controls.appendChild(btn('Open GitHub', function () { W.open(it.repoUrl, '_blank', 'noopener'); }, true));
    else if (isInstalled) controls.appendChild(h('span', 'font:11px sans-serif;color:#1ed760;padding:5px', 'Installed'));
    controls.appendChild(btn(state.open === it.id ? 'Hide details' : 'Details', function () { state.open = state.open === it.id ? '' : it.id; repaint(); }));
    wrap.appendChild(controls);
    if (state.open === it.id) renderDetails(wrap, it);
    box.appendChild(wrap);
  }
  var host = null;
  function repaint() { if (!host) return; host.textContent = ''; render(host); }
  function render(box) {
    var cats = h('div', 'display:flex;flex-wrap:wrap;gap:3px;margin-bottom:8px');
    ['Extensions', 'Themes', 'Snippets', 'Apps', 'Installed'].forEach(function (cat) {
      cats.appendChild(btn(cat, function () { if (state.loading) return; state.tab = cat; state.q = ''; state.open = ''; if (cat !== 'Installed') loadCategory(cat, false); else repaint(); }, cat === state.tab));
    });
    box.appendChild(cats);
    if (state.tab === 'Installed') { installedView(box); box.appendChild(h('div', 'font:11px sans-serif;color:#aaa;margin-top:8px', 'Community Extensions require a Spotify reload after enable, disable, or removal.')); return; }
    var tools = h('div', 'display:flex;gap:6px;align-items:center;margin-bottom:6px');
    var search = h('input', 'background:#2a2a2a;color:#fff;border:0;border-radius:6px;padding:7px 8px;min-width:0;flex:1;box-sizing:border-box'); search.placeholder = 'Search loaded community items'; search.value = state.q;
    search.addEventListener('input', function () { state.q = search.value; list.textContent = ''; drawRows(); }); tools.appendChild(search);
    if (state.tab !== 'Snippets') {
      var sort = h('select', 'background:#2a2a2a;color:#fff;border:0;border-radius:6px;padding:6px;color:#fff');
      [['stars','Stars'],['newest','Newest'],['updated','Recently updated'],['name','A–Z']].forEach(function (p) { var o = h('option'); o.value = p[0]; o.textContent = p[1]; sort.appendChild(o); });
      sort.value = state.sort; sort.addEventListener('change', function () { state.sort = sort.value; list.textContent = ''; drawRows(); }); tools.appendChild(sort);
      var arch = h('input'); arch.type = 'checkbox'; arch.checked = state.archived; arch.title = 'Include archived repositories';
      arch.addEventListener('change', function () { state.archived = arch.checked; loadCategory(state.tab, false); }); tools.appendChild(arch);
      tools.appendChild(h('span', 'font:10px sans-serif;color:#999', 'Archived'));
    }
    box.appendChild(tools);
    var summary = h('div', 'font:11px sans-serif;color:#aaa;margin:3px 0 6px');
    box.appendChild(summary);
    var list = h('div'); box.appendChild(list);
    function drawRows() {
      list.textContent = '';
      var q = state.q.toLowerCase().trim();
      var rows = sortRows(state.rows).filter(function (it) {
        if (!q) return true;
        return (it.name + ' ' + it.description + ' ' + it.owner + ' ' + it.repo + ' ' + it.author + ' ' + it.tags.join(' ')).toLowerCase().indexOf(q) >= 0;
      });
      summary.textContent = state.loading ? 'Loading… ' + state.rows.length + ' items loaded' : state.error ? 'Could not refresh the catalogue' : rows.length + ' shown · ' + state.rows.length + ' items loaded' + (state.total ? ' · ' + state.total + ' repositories found' : '');
      if (state.error) list.appendChild(h('div', 'padding:8px;color:#e7bd64;font:12px sans-serif', state.error));
      if (state.notice) { list.appendChild(h('div', 'padding:7px;color:#1ed760;font:11px sans-serif', state.notice)); state.notice = ''; }
      rows.forEach(function (it) { card(list, it); });
      if (!rows.length && !state.loading && !state.error) list.appendChild(h('div', 'font:12px sans-serif;color:#aaa;padding:12px 0', state.loaded ? 'No matching items in the loaded results.' : 'No items loaded yet.'));
      if (state.next) list.appendChild(btn('Load more', function () { loadCategory(state.tab, true); }));
      if (state.error) list.appendChild(btn('Retry', function () { loadCategory(state.tab, false); }, true));
    }
    // A changing search must not replace the input; use a separate renderer for the list.
    var initialDraw = drawRows;
    drawRows = function () { initialDraw(); };
    if (state.loading) summary.textContent = 'Loading community catalogue…';
    drawRows();
    if (!state.loaded && !state.loading) loadCategory(state.tab, false);
    else if (state.tab !== 'Snippets' && state.next) {}
  }
  T.communityStore = {
    view: function (ctx) { host = h('div'); render(host); return host; },
    apply: applyCommunityCss,
    readStore: readStore,
    installedView: function () { var box = h('div'); installedView(box); return box; },
    loadInstalledExtensions: function (loadFn) {
      var saved = readStore(), list = Object.keys(saved.extensions).map(function (id) { return saved.extensions[id]; })
        .filter(function (it) {
          if (!it || it.enabled === false || typeof it.url !== 'string') return false;
          return /^https:\/\/raw\.githubusercontent\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/[a-f0-9]{40}\/(?:[A-Za-z0-9_.@+-]+\/)*[A-Za-z0-9_.@+-]+\.js$/i.test(it.url);
        });
      var p = Promise.resolve();
      list.forEach(function (it) { p = p.then(function () { return loadFn(it.url); }); });
      return p;
    }
  };
  applyCommunityCss();
  if (T.mark) T.mark('community-store-ready');
})(window);
