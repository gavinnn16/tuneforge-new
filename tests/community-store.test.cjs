'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'payload', 'community-store.js'), 'utf8');
const settingsSource = fs.readFileSync(path.join(__dirname, '..', 'payload', 'tuneforge-config.js'), 'utf8');
const data = new Map();
const localStorage = {
  getItem(key) { return data.has(key) ? data.get(key) : null; },
  setItem(key, value) { data.set(key, String(value)); }
};
const sessionStorage = { getItem() { return null; }, setItem() {} };
function element(tag) {
  return {
    tagName: tag, style: {}, children: [], parentNode: null, textContent: '',
    appendChild(child) { child.parentNode = this; this.children.push(child); return child; },
    removeChild(child) { this.children = this.children.filter(x => x !== child); child.parentNode = null; },
    addEventListener() {}, setAttribute() {}, remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  };
}
const head = element('head');
const document = {
  head, documentElement: element('html'),
  getElementById() { return null; },
  createElement: element
};
const window = {
  document, localStorage, sessionStorage,
  TuneForge: { mark() {} },
  fetch() { return Promise.reject(new Error('network should not be used in this test')); },
  confirm() { return false; },
  setTimeout, clearTimeout, AbortController,
  open() {}
};
vm.runInNewContext(source, { window, document, Promise, Date, Object, Array, String, Error, RegExp, Math, JSON });

const store = window.TuneForge.communityStore;
assert.ok(store, 'community store should register');
assert.equal(typeof store.view, 'function');
assert.equal(typeof store.installedView, 'function');

const sha = 'a'.repeat(40);
const safeUrl = 'https://raw.githubusercontent.com/example/repo/' + sha + '/src/extension.js';
localStorage.setItem('tuneforge:community:v1', JSON.stringify({
  extensions: {
    safe: { id: 'safe', name: 'Safe extension', owner: 'example', repo: 'repo', sha, url: safeUrl, enabled: true },
    unpinned: { id: 'unpinned', name: 'Unpinned', url: 'https://raw.githubusercontent.com/example/repo/main/src/bad.js', enabled: true },
    nonJs: { id: 'non-js', name: 'Not JavaScript', url: 'https://raw.githubusercontent.com/example/repo/' + sha + '/src/style.css', enabled: true },
    disabled: { id: 'disabled', name: 'Disabled', url: safeUrl, enabled: false }
  },
  themes: {}, snippets: {}
}));

const loaded = [];
store.loadInstalledExtensions(url => { loaded.push(url); return Promise.resolve(); }).then(() => {
  assert.deepEqual(loaded, [safeUrl], 'only enabled, commit-pinned JavaScript files should load');
  assert.match(source, /W\.confirm\(message\)/, 'extension installation must require explicit confirmation');
  assert.match(source, /credentials:\s*'omit'/, 'remote requests must omit credentials');
  assert.match(source, /CACHE_TTL\s*=\s*20\s*\*\s*60\s*\*\s*1000/, 'catalogue cache should be time limited');
  assert.match(source, /@import\b/i, 'CSS import rejection should be present');
  assert.match(settingsSource, /T\.communityStore\.installedView/, 'community installed view should be wired into settings');
  console.log('PASS: community store registers, exposes Installed view, and only loads enabled commit-pinned .js extensions');
  console.log('PASS: install confirmation, credential-free requests, bounded cache and CSS import guard are present');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
