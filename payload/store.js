/* TuneForge Store: a first-party catalog bundled with TuneForge. Nothing is downloaded or fetched from anywhere:
   "Install" turns on an item that already ships inside the package, and "Uninstall" turns it off. Also provides the Installed page. */
(function () {
  var W = window, T = W.TuneForge || (W.TuneForge = {});
  var CATS = ['All', 'Installed', 'Extensions', 'Apps', 'Themes', 'Designs', 'Snippets'];
  var TYPE_OF = { Extensions: 'extension', Apps: 'app', Themes: 'theme', Designs: 'design', Snippets: 'snippet' };
  var LABEL = { extension: 'Extension', app: 'App', theme: 'Theme', design: 'UI design', snippet: 'Snippet' };
  var GROUPS = [['extension', 'Extensions'], ['app', 'Apps'], ['theme', 'Themes'], ['design', 'UI designs'], ['snippet', 'Snippets']];
  var SWATCH = ['background-base', 'background-elevated-highlight', 'text-subdued', 'essential-bright-accent'];
  var state = { q: '', cat: 'All', open: null };
  if (T.mark) T.mark('store');
  function norm(x, type) {
    var t = type === 'snippet' && x.kind === 'design' ? 'design' : type;
    return { id: x.id, type: t, name: x.name, summary: x.description || '', details: x.details || '', version: x.version || '1.0.0', author: x.author || 'TuneForge', tags: x.tags || [],
      permissions: x.permissions || [], optional: !!x.optional, tested: x.tested !== false, colors: x.colors || null, file: x.file || null, defaultEnabled: x.defaultEnabled };
  }
  function items() {
    var M = W.TuneForgeManifest || {}, out = [];
    (M.extensions || []).forEach(function (x) { out.push(norm(x, 'extension')); });
    (M.apps || []).forEach(function (x) { out.push(norm(x, 'app')); });
    (M.themes || []).forEach(function (x) { out.push(norm(x, 'theme')); });
    (M.snippets || []).forEach(function (x) { out.push(norm(x, 'snippet')); });
    return out;
  }
  function label(it) { return it.type === 'theme' && it.file ? 'UI theme' : LABEL[it.type]; }
  function isCss(it) { return it.type === 'snippet' || it.type === 'design'; }
  function filter(list, q, cat, isInst) {
    q = (q || '').toLowerCase().trim();
    return list.filter(function (it) {
      if (cat === 'Installed' && !isInst(it)) return false;
      if (TYPE_OF[cat] && it.type !== TYPE_OF[cat]) return false;
      if (!q) return true;
      return (it.name + ' ' + it.summary + ' ' + it.author + ' ' + label(it) + ' ' + it.tags.join(' ')).toLowerCase().indexOf(q) >= 0;
    });
  }
  function install(ctx, it) {
    var c = ctx.cfg(); c.installed[it.id] = it.version;
    if (it.type === 'extension') c.extensions[it.id] = true;
    if (isCss(it)) c.snippets[it.id] = true;
    ctx.commit(); if (isCss(it)) ctx.reapply();
    ctx.note(it.type === 'extension' ? 'Installed "' + it.name + '". Reload Spotify to start it.' : it.type === 'theme' ? 'Installed "' + it.name + '". Use Apply to switch to it.' : it.type === 'app' ? 'Installed "' + it.name + '". Open it from the Apps button in the top bar or press Ctrl+Alt+A.' : 'Installed "' + it.name + '".'); ctx.render();
  }
  function uninstall(ctx, it) {
    var c = ctx.cfg(); delete c.installed[it.id];
    if (it.type === 'extension') delete c.extensions[it.id];
    if (isCss(it)) delete c.snippets[it.id];
    if (it.type === 'theme' && c.theme === it.id) delete c.theme;
    if (it.type === 'app' && T.apps && T.apps.close) T.apps.close();
    ctx.commit(); if (isCss(it) || it.type === 'theme') ctx.reapply();
    ctx.note('Uninstalled "' + it.name + '".' + (it.type === 'extension' ? ' Reload Spotify to stop it.' : '')); ctx.render();
  }
  function applyTheme(ctx, it) {
    var c = ctx.cfg(); c.colors = T.config.clean({ colors: it.colors || {} }).colors; if (it.file) c.theme = it.id; else delete c.theme;
    ctx.commit(); ctx.reapply(); ctx.note('Applied "' + it.name + '".'); ctx.render();
  }
  function openApp(ctx, it) { if (T.apps && T.apps.open) { if (ctx.close) ctx.close(); T.apps.open(it.id); } else { ctx.note('The apps host did not load.'); ctx.render(); } }

  function view(ctx) {
    var h = ctx.h, box = h('div'), isInst = function (it) { return !it.optional || !!ctx.cfg().installed[it.id]; }, list = h('div');
    box.appendChild(h('div', 'font:11px sans-serif;color:#b3b3b3;margin-bottom:8px', 'First-party catalog bundled with TuneForge. Nothing is downloaded: Install turns on an item that already ships inside TuneForge.'));
    var q = h('input', 'background:#2a2a2a;color:#fff;border:0;border-radius:6px;padding:6px 8px;width:100%;box-sizing:border-box;margin-bottom:6px'); q.placeholder = 'Search the store'; q.value = state.q;
    q.addEventListener('input', function () { state.q = q.value; fill(); }); box.appendChild(q);
    var cats = h('div', 'margin-bottom:4px'); CATS.forEach(function (n) { cats.appendChild(ctx.button(n, function () { state.cat = n; ctx.render(); }, n === state.cat)); }); box.appendChild(cats);
    var count = h('div', 'font:11px sans-serif;color:#b3b3b3;margin:4px 0'); box.appendChild(count); box.appendChild(list);

    function card(it) {
      var inst = isInst(it), c = h('div', 'padding:10px 0;border-bottom:1px solid #2a2a2a'), top = h('div', 'display:flex;justify-content:space-between;gap:12px;align-items:flex-start'), left = h('div', 'min-width:0');
      var active = it.type === 'theme' && it.file && ctx.cfg().theme === it.id;
      left.appendChild(h('div', 'font:600 13px sans-serif', it.name));
      left.appendChild(h('div', 'font:11px sans-serif;color:#b3b3b3;margin-top:2px', label(it) + ' \u00b7 v' + it.version + ' \u00b7 ' + it.author + ' \u00b7 ' + (it.optional ? (inst ? 'Installed' : 'Not installed') : 'Built-in') + (active ? ' \u00b7 Active' : '') + (it.tested ? '' : ' \u00b7 Untested')));
      left.appendChild(h('div', 'font:12px sans-serif;color:#d0d0d0;margin-top:4px', it.summary));
      if (it.type === 'theme' && it.colors) { var sw = h('div', 'display:flex;gap:4px;margin-top:6px'); SWATCH.forEach(function (k) { if (it.colors[k]) sw.appendChild(h('div', 'width:22px;height:14px;border-radius:3px;border:1px solid #3a3a3a;background:' + it.colors[k])); }); left.appendChild(sw); }
      var right = h('div', 'flex:none;display:flex;flex-wrap:wrap;justify-content:flex-end;max-width:200px');
      if (it.optional && !inst) right.appendChild(ctx.button('Install', function () { install(ctx, it); }, true));
      if (it.type === 'app' && inst) right.appendChild(ctx.button('Open', function () { openApp(ctx, it); }, true));
      if (it.optional && inst && it.type === 'theme') right.appendChild(ctx.button('Apply', function () { applyTheme(ctx, it); }, true));
      if (it.optional && inst) right.appendChild(ctx.button('Uninstall', function () { uninstall(ctx, it); }));
      right.appendChild(ctx.button(state.open === it.id ? 'Hide' : 'Details', function () { state.open = state.open === it.id ? null : it.id; ctx.render(); }));
      top.appendChild(left); top.appendChild(right); c.appendChild(top);
      if (state.open === it.id) {
        var kind = it.type === 'extension' ? 'Runs JavaScript inside Spotify, with access to playback and what is playing.' : it.type === 'app' ? 'Runs JavaScript inside Spotify. It opens as a page over the main view (it does not add a sidebar entry).' : it.type === 'theme' ? (it.file ? 'Changes colours and layout. CSS only, no JavaScript.' : 'Changes colours only. No JavaScript.') : 'Changes how Spotify looks. CSS only, no JavaScript.';
        var d = h('div', 'margin-top:8px;padding:8px;background:#202020;border-radius:8px;font:12px/1.45 sans-serif;color:#d0d0d0');
        d.appendChild(h('div', '', it.details || it.summary));
        d.appendChild(h('div', 'margin-top:6px;color:#b3b3b3', 'Source: bundled with TuneForge (first-party). Nothing is downloaded.'));
        d.appendChild(h('div', 'color:#b3b3b3', 'Needs: ' + (it.permissions.length ? it.permissions.join(', ') : 'nothing special')));
        d.appendChild(h('div', 'margin-top:4px;color:' + (it.type === 'extension' || it.type === 'app' ? '#f3c969' : '#b3b3b3'), kind));
        if (!it.tested) d.appendChild(h('div', 'margin-top:4px;color:#f3c969', 'Not yet confirmed on a real Spotify. Please report anything that looks wrong.'));
        if (it.tags.length) d.appendChild(h('div', 'margin-top:4px;color:#b3b3b3', 'Tags: ' + it.tags.join(', ')));
        c.appendChild(d);
      }
      return c;
    }
    function fill() {
      var all = items(), shown = filter(all, state.q, state.cat, isInst); list.textContent = '';
      count.textContent = shown.length + ' of ' + all.length + ' items \u00b7 ' + all.filter(isInst).length + ' installed or built-in';
      shown.forEach(function (it) { list.appendChild(card(it)); });
      if (!shown.length) list.appendChild(h('div', 'font:12px sans-serif;color:#b3b3b3;padding:10px 0', 'Nothing matches.'));
    }
    fill(); return box;
  }

  /* The Installed page: everything that is active in TuneForge, grouped, with its controls. */
  function installedView(ctx) {
    var h = ctx.h, box = h('div'), c = ctx.cfg(), all = items(), isInst = function (it) { return !it.optional || !!c.installed[it.id]; }, mine = all.filter(isInst);
    var head = h('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px');
    head.appendChild(h('div', 'font:11px sans-serif;color:#b3b3b3', mine.filter(function (i) { return i.optional; }).length + ' installed from the Store \u00b7 ' + mine.filter(function (i) { return !i.optional; }).length + ' built-in'));
    head.appendChild(ctx.button('Reload Spotify', function () { W.location.reload(); })); box.appendChild(head);
    GROUPS.forEach(function (g) {
      var rows = mine.filter(function (i) { return i.type === g[0]; }); if (!rows.length) return;
      box.appendChild(h('div', 'font:700 11px sans-serif;color:#b3b3b3;margin:12px 0 2px;text-transform:uppercase', g[1] + ' (' + rows.length + ')'));
      rows.forEach(function (it) {
        var ctl = h('div', 'flex:none;display:flex;align-items:center;gap:4px'), active = it.type === 'theme' && it.file && c.theme === it.id;
        if (it.type === 'extension') ctl.appendChild(ctx.check(T.config.extOn(it), function (v) { c.extensions[it.id] = v; ctx.commit(); ctx.note('Extension changes apply after reloading Spotify.'); ctx.render(); }));
        if (isCss(it)) ctl.appendChild(ctx.check(T.config.snipOn(it), function (v) { c.snippets[it.id] = v; ctx.commit(); ctx.reapply(); }));
        if (it.type === 'app') ctl.appendChild(ctx.button('Open', function () { openApp(ctx, it); }, true));
        if (it.type === 'theme') ctl.appendChild(ctx.button(active ? 'Active' : 'Apply', function () { applyTheme(ctx, it); }, !active));
        if (it.optional) ctl.appendChild(ctx.button('Uninstall', function () { uninstall(ctx, it); }));
        box.appendChild(ctx.row(it.name, label(it) + ' \u00b7 v' + it.version + ' \u00b7 ' + (it.optional ? 'from the Store' : 'built-in') + (it.tested ? '' : ' \u00b7 Untested') + (active ? ' \u00b7 Active' : ''), ctl));
      });
    });
    if (!mine.length) box.appendChild(h('div', 'font:12px sans-serif;color:#b3b3b3;padding:10px 0', 'Nothing installed yet. Open the Store tab to add something.'));
    return box;
  }
  T.store = { items: items, filter: filter, view: view, installedView: installedView };
})();
