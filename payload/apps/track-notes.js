// TuneForge app: Track Notes. Write a note about the current track. Saved only in Spotify's local storage on this computer.
(function () {
  var T = window.TuneForge, S = window.Spicetify; if (!T || !T.apps) return;
  T.apps.register({ id: 'track-notes', mount: function (el, api) {
    var h = api.h, notes = {};
    try { var raw = JSON.parse(api.storage.get('notes') || '{}'); if (raw && typeof raw === 'object') notes = raw; } catch (e) {}
    function save() { api.storage.set('notes', JSON.stringify(notes)); }
    function cur() { try { return S.Player.data && S.Player.data.item; } catch (e) { return null; } }
    function who(it) { return (it.artists || []).map(function (a) { return a.name; }).join(', '); }
    var title = h('div', 'font:700 15px sans-serif'), sub = h('div', 'font:12px sans-serif;color:#b3b3b3;margin-bottom:8px');
    var ta = h('textarea', 'width:100%;max-width:560px;height:120px;background:#2a2a2a;color:#fff;border:0;border-radius:8px;padding:10px;box-sizing:border-box;font:13px sans-serif'); ta.placeholder = 'Write a note about this track';
    var msg = h('div', 'font:600 11px sans-serif;color:#1ed760;margin-top:6px;min-height:14px'), list = h('div', 'margin-top:18px'), shown = null;
    var bar = h('div', 'margin-top:8px');
    bar.appendChild(api.button('Save note', function () { var it = cur(); if (!it) { msg.textContent = 'Nothing is playing.'; return; } var t = ta.value.trim(); if (!t) { delete notes[it.uri]; msg.textContent = 'Note removed.'; } else { notes[it.uri] = { title: it.name || '', artists: who(it), text: t.slice(0, 2000), ts: Date.now() }; msg.textContent = 'Saved.'; } save(); renderList(); }, true));
    bar.appendChild(api.button('Copy all notes', function () { var out = Object.keys(notes).map(function (u) { return notes[u].artists + ' - ' + notes[u].title + '\n' + notes[u].text; }).join('\n\n'); try { window.navigator.clipboard.writeText(out).then(function () { msg.textContent = 'Copied.'; }, function () { msg.textContent = 'Copy was blocked by Spotify.'; }); } catch (e) { msg.textContent = 'Copy was blocked by Spotify.'; } }));
    function renderList() {
      list.textContent = ''; var keys = Object.keys(notes).sort(function (a, b) { return notes[b].ts - notes[a].ts; }).slice(0, 100);
      list.appendChild(h('div', 'font:700 12px sans-serif;color:#b3b3b3;margin-bottom:6px;text-transform:uppercase', 'Saved notes (' + Object.keys(notes).length + ')'));
      if (!keys.length) list.appendChild(h('div', 'font:13px sans-serif;color:#b3b3b3', 'No notes yet.'));
      keys.forEach(function (u) { var n = notes[u], row = h('div', 'display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #2a2a2a;max-width:560px'), t = h('div', 'min-width:0');
        t.appendChild(h('div', 'font:600 13px sans-serif', n.title + (n.artists ? ' \u2014 ' + n.artists : ''))); t.appendChild(h('div', 'font:12px sans-serif;color:#b3b3b3', n.text.slice(0, 120))); row.appendChild(t);
        row.appendChild(api.button('Delete', function () { delete notes[u]; save(); renderList(); })); list.appendChild(row); });
    }
    function sync() { var it = cur(); if (!it) { title.textContent = 'Nothing is playing'; sub.textContent = ''; return; } title.textContent = it.name || ''; sub.textContent = who(it); if (shown !== it.uri) { shown = it.uri; ta.value = notes[it.uri] ? notes[it.uri].text : ''; msg.textContent = ''; } }
    [title, sub, ta, bar, msg, list].forEach(function (e) { el.appendChild(e); }); sync(); renderList(); api.every(1000, sync);
  } });
})();
