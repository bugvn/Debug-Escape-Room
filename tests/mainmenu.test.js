// Main-menu and shared browser settings behavior. Run with: node --test tests/mainmenu.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { makeBrowser } = require('./helpers/fake-supabase.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

function makeStorage(initial = {}) {
  const values = Object.create(null);
  const storage = {
    getItem(key) { return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null; },
    setItem(key, value) {
      key = String(key);
      values[key] = String(value);
      Object.defineProperty(storage, key, { configurable: true, enumerable: true, value: String(value), writable: true });
    },
    removeItem(key) {
      key = String(key);
      delete values[key];
      delete storage[key];
    }
  };
  Object.entries(initial).forEach(([key, value]) => storage.setItem(key, value));
  return storage;
}

function makeClassList(initial = '') {
  const values = new Set(initial.split(/\s+/).filter(Boolean));
  return {
    add(...names) { names.forEach((name) => values.add(name)); },
    remove(...names) { names.forEach((name) => values.delete(name)); },
    contains(name) { return values.has(name); },
    toggle(name, force) {
      const add = force === undefined ? !values.has(name) : Boolean(force);
      if (add) values.add(name); else values.delete(name);
      return add;
    },
    set(value) { values.clear(); value.split(/\s+/).filter(Boolean).forEach((name) => values.add(name)); }
  };
}

function makeElement(className = '') {
  const attributes = Object.create(null);
  const element = {
    dataset: {},
    style: { setProperty() {} },
    classList: makeClassList(className),
    children: [],
    handlers: {},
    disabled: false,
    addEventListener(name, fn) { this.handlers[name] = fn; },
    setAttribute(name, value) { attributes[name] = String(value); },
    getAttribute(name) { return attributes[name] || null; },
    appendChild(child) { this.children.push(child); return child; },
    insertBefore(child) { this.children.push(child); return child; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    focus() {},
    contains() { return false; }
  };
  Object.defineProperty(element, 'className', {
    get() { return [...element.classListValues()].join(' '); },
    set(value) { element.classList.set(String(value)); }
  });
  element.classListValues = () => {
    const names = ['hidden', 'rc-hidden', 'ask-d', 'ask-r', 'on', 'sh-um--open'];
    return names.filter((name) => element.classList.contains(name));
  };
  return element;
}

function settingsSandbox({ storedValue = null, reducedMotion = false } = {}) {
  const localStorage = makeStorage(storedValue === null ? {} : { 'remediate.settings.v1': storedValue });
  const elements = new Map();
  const events = [];
  const document = {
    body: makeElement(),
    head: makeElement(),
    documentElement: Object.assign(makeElement(), { dataset: {}, style: {} }),
    addEventListener() {},
    dispatchEvent(event) { events.push(event); },
    createElement() { return makeElement(); },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeElement());
      return elements.get(id);
    }
  };
  class CustomEvent {
    constructor(type, options = {}) { this.type = type; this.detail = options.detail; }
  }
  const context = vm.createContext({
    localStorage,
    document,
    CustomEvent,
    matchMedia: () => ({ matches: reducedMotion }),
    addEventListener() {},
    console
  });
  vm.runInContext(read('js/settings.js'), context, { filename: 'js/settings.js' });
  return {
    context,
    events,
    settings: vm.runInContext('RemediateSettings', context),
    localStorage
  };
}

function sharedSettingsSandbox() {
  const localStorage = makeStorage();
  const events = [];
  const selectors = new Map();
  const tabs = ['audio', 'display', 'controls', 'gameplay'].map((pane) => {
    const tab = makeElement();
    tab.dataset.pane = pane;
    return tab;
  });
  const panes = ['audio', 'display', 'controls', 'gameplay'].map((id) => {
    const pane = makeElement();
    pane.id = 'rpane-' + id;
    return pane;
  });
  const root = makeElement();
  root.querySelector = (selector) => {
    if (selector === '.tab[aria-selected=true]') return tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0];
    if (!selectors.has(selector)) selectors.set(selector, makeElement());
    return selectors.get(selector);
  };
  root.querySelectorAll = (selector) => selector === '.tab' ? tabs : selector === '.pane' ? panes : [];
  root.classList = makeClassList('rc-hidden');
  const document = {
    body: {
      style: {},
      appendChild(element) {
        if (element.id === 'rcfg') {
          selectors.set('#rcfg', element);
          element.querySelector = root.querySelector;
          element.querySelectorAll = root.querySelectorAll;
          element.classList = root.classList;
          element.addEventListener = root.addEventListener.bind(root);
          element.handlers = root.handlers;
          element.innerHTML = root.innerHTML;
        }
      }
    },
    head: makeElement(),
    documentElement: Object.assign(makeElement(), { dataset: {}, style: {} }),
    fullscreenElement: null,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent(event) { events.push(event); },
    createElement() { return makeElement(); },
    getElementById(id) {
      if (id === 'cb-protanopia' || id === 'cb-deuteranopia' || id === 'cb-tritanopia') return null;
      if (!selectors.has('#' + id)) selectors.set('#' + id, makeElement());
      return selectors.get('#' + id);
    },
    querySelectorAll() { return []; }
  };
  const window = { addEventListener() {} };
  class CustomEvent {
    constructor(type, options = {}) { this.type = type; this.detail = options.detail; }
  }
  const context = vm.createContext({
    localStorage,
    document,
    window,
    CustomEvent,
    addEventListener() {},
    setTimeout,
    clearTimeout,
    console
  });
  vm.runInContext(read('js/shared-settings.js'), context, { filename: 'js/shared-settings.js' });
  const api = vm.runInContext('RemediateSharedSettings', context);
  const click = (action) => selectors.get('#rcfg').handlers.click({
    target: { closest: (selector) => selector === '[data-act]' ? { dataset: { act: action } } : null }
  });
  const input = (key, value) => selectors.get('#rcfg').handlers.input({ target: { type: 'range', dataset: { k: key }, value: String(value) } });
  return { api, click, events, input, localStorage, selectors };
}

function supabaseSandbox(href = 'https://example.test/room/index.html?x=1') {
  const localStorage = makeStorage();
  const sessionStorage = makeStorage();
  const context = vm.createContext({
    location: { href, hash: '' },
    localStorage,
    sessionStorage,
    URL,
    window: { supabase: { createClient: () => ({ auth: {} }) } },
    console
  });
  vm.runInContext(read('js/supabase-config.js'), context, { filename: 'js/supabase-config.js' });
  return { context, localStorage, sessionStorage, run: (code) => vm.runInContext(code, context) };
}

test('UT-M1 settings defaults include audio, display, gameplay, and OS motion preference', () => {
  const { settings } = settingsSandbox({ reducedMotion: true });
  const values = settings.get();
  assert.equal(values.master, 100);
  assert.equal(values.bgm, 80);
  assert.equal(values.sfx, 95);
  assert.equal(values.uiSounds, true);
  assert.equal(values.quality, 'high');
  assert.equal(values.crt, true);
  assert.equal(values.vignette, false);
  assert.equal(values.colorblind, 'off');
  assert.equal(values.captions, true);
  assert.equal(values.timer, true);
  assert.equal(values.hints, true);
  assert.equal(values.reduceMotion, true);
});

test('UT-M2 settings merge saved values and nested keys, and invalid JSON falls back safely', () => {
  const saved = settingsSandbox({
    storedValue: JSON.stringify({ master: 42, hints: false, keys: { hint: 'KeyJ' } })
  }).settings.get();
  assert.equal(saved.master, 42);
  assert.equal(saved.bgm, 80);
  assert.equal(saved.hints, false);
  assert.deepEqual({ ...saved.keys }, { interact: 'Space', hint: 'KeyJ', inventory: 'KeyI' });

  const broken = settingsSandbox({ storedValue: '{bad json', reducedMotion: true }).settings.get();
  assert.equal(broken.master, 100);
  assert.equal(broken.reduceMotion, false);
  assert.deepEqual({ ...broken.keys }, { interact: 'Space', hint: 'KeyH', inventory: 'KeyI' });
});

test('UT-M3 settings apply calls onChange listeners and dispatches the settings event', () => {
  const { settings, events } = settingsSandbox();
  const observed = [];
  settings.onChange((value) => observed.push(value));
  settings.apply();
  assert.equal(observed.length, 1);
  assert.equal(observed[0].master, 100);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'remediate:settings');
  assert.equal(events[0].detail.master, 100);
});

test('UT-M4 shared settings load/apply, save drafts, and discard unsaved drafts', () => {
  const { api, click, events, input, localStorage, selectors } = sharedSettingsSandbox();
  assert.equal(api.get().master, 100);
  api.apply();
  assert.equal(events[0].type, 'remediate:settings');

  api.open();
  input('master', 37);
  assert.equal(api.get().master, 100);
  click('save');
  assert.equal(JSON.parse(localStorage.getItem('remediate.settings.v1')).master, 37);
  assert.equal(selectors.get('#rcfg').classList.contains('rc-hidden'), true);

  api.open();
  input('bgm', 23);
  click('back');
  click('discard');
  const persisted = JSON.parse(localStorage.getItem('remediate.settings.v1'));
  assert.equal(persisted.master, 37);
  assert.equal(persisted.bgm, 80);
  assert.equal(api.get().bgm, 80);
});

test('UT-M5 remember-me chooses a store and clears sb-* keys from the inactive store', () => {
  const { localStorage, sessionStorage, run } = supabaseSandbox();
  assert.equal(run('sessionStore()'), localStorage);
  localStorage.setItem('sb-old-local', 'old');
  localStorage.setItem('keep-local', 'keep');
  run('setRemember(false)');
  assert.equal(localStorage.getItem('remediate.remember'), 'no');
  assert.equal(run('sessionStore()'), sessionStorage);
  assert.equal(localStorage.getItem('sb-old-local'), null);
  assert.equal(localStorage.getItem('keep-local'), 'keep');

  sessionStorage.setItem('sb-old-session', 'old');
  sessionStorage.setItem('keep-session', 'keep');
  run('setRemember(true)');
  assert.equal(localStorage.getItem('remediate.remember'), 'yes');
  assert.equal(run('sessionStore()'), localStorage);
  assert.equal(sessionStorage.getItem('sb-old-session'), null);
  assert.equal(sessionStorage.getItem('keep-session'), 'keep');
});

test('UT-M6 pageUrl resolves the game room beside the current page URL', () => {
  const { run } = supabaseSandbox('https://example.test/app/index.html?from=menu');
  assert.equal(run('pageUrl("game-room.html")'), 'https://example.test/app/game-room.html');
});

test('UT-M7 local lesson completion is scoped to the matching player ID', () => {
  const { run, sessionStorage } = supabaseSandbox();
  sessionStorage.setItem('remediate.lessonSeen', 'player-1|INTERMEDIATE');
  assert.equal(run('lessonSeenLocally("player-1")'), 'INTERMEDIATE');
  assert.equal(run('lessonSeenLocally("player-2")'), null);
  sessionStorage.removeItem('remediate.lessonSeen');
  assert.equal(run('lessonSeenLocally("player-1")'), null);
});

test('UT-M8 play routing handles new, promoted, completed, missing, and failed account data', async () => {
  const uid = 'player-1';
  const profile = (overrides = {}) => ({
    id: uid,
    current_level: 'BEGINNER',
    difficulty: 'BEGINNER',
    lesson_seen_level: null,
    adaptive: true,
    ...overrides
  });

  const fresh = makeBrowser({ tables: { profiles: [profile()], game_sessions: [] }, offline: false });
  assert.equal(await fresh.run(`playRoute('${uid}')`), 'lesson.html?gate=1');

  const promoted = makeBrowser({
    tables: { profiles: [profile({ current_level: 'INTERMEDIATE', lesson_seen_level: 'BEGINNER' })], game_sessions: [] },
    offline: false
  });
  assert.equal(await promoted.run(`resolvePlayerLevel('${uid}')`), 'INTERMEDIATE');
  assert.equal(await promoted.run(`playRoute('${uid}')`), 'lesson.html?gate=1');

  const completed = makeBrowser({
    tables: { profiles: [profile({ current_level: 'INTERMEDIATE', lesson_seen_level: 'INTERMEDIATE' })], game_sessions: [] },
    offline: false
  });
  assert.equal(await completed.run(`resolvePlayerLevel('${uid}')`), 'INTERMEDIATE');
  assert.equal(await completed.run(`playRoute('${uid}')`), 'game-room.html');

  const missing = makeBrowser({ tables: { profiles: [], game_sessions: [] }, offline: false });
  assert.equal(await missing.run(`playRoute('${uid}')`), 'game-room.html');

  const failed = makeBrowser({ tables: { profiles: [profile()], game_sessions: [] }, offline: true });
  failed.run('console = { error() {} }');
  assert.equal(await failed.run(`playRoute('${uid}')`), 'game-room.html');
});

test('UT-M9 ambient mute state persists as true/false strings and audio can start', () => {
  let audioContexts = 0;
  const localStorage = makeStorage();
  const audioContext = function () {
    audioContexts += 1;
    this.currentTime = 0;
    this.sampleRate = 1;
    this.state = 'running';
    this.destination = {};
    this.createGain = () => ({
      gain: {
        value: 0,
        cancelScheduledValues() {},
        setTargetAtTime() {},
        setValueAtTime() {},
        exponentialRampToValueAtTime() {}
      },
      connect() {}
    });
    this.createOscillator = () => ({
      type: '',
      frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      detune: { value: 0 },
      connect() {},
      start() {},
      stop() {}
    });
    this.createBiquadFilter = () => ({ type: '', frequency: { value: 0 }, connect() {} });
    this.createBuffer = (channels, length) => ({ getChannelData: () => new Float32Array(length) });
    this.createBufferSource = () => ({ connect() {}, start() {} });
    this.resume = () => Promise.resolve();
    this.suspend = () => Promise.resolve();
  };
  const document = {
    addEventListener() {},
    querySelectorAll() { return []; }
  };
  const window = { AudioContext: audioContext, addEventListener() {} };
  const context = vm.createContext({
    localStorage,
    document,
    window,
    setInterval() { return 1; },
    console
  });
  vm.runInContext(read('js/ambient-music.js'), context, { filename: 'js/ambient-music.js' });
  const ambient = vm.runInContext('RemediateAmbient', context);

  assert.equal(ambient.getMuted(), false);
  ambient.setMuted(true);
  assert.equal(localStorage.getItem('remediate.bgmMuted'), 'true');
  assert.equal(ambient.getMuted(), true);
  ambient.setMuted(false);
  assert.equal(localStorage.getItem('remediate.bgmMuted'), 'false');
  ambient.ensureStarted();
  ambient.ensureStarted();
  assert.equal(audioContexts, 1);
});

async function renderHeader(page, user, profile, actions = '') {
  const host = makeElement();
  host.getAttribute = (name) => name === 'data-actions' ? actions : null;
  host.querySelector = () => null;
  host.querySelectorAll = () => [];
  const ids = new Map();
  for (const id of ['shUser', 'shPlayer', 'logoutBtn', 'authBtn', 'shRules', 'navAnalytics',
    'playerName', 'shWhoName', 'shInitial', 'shWhoInitial', 'shWhoRole']) {
    ids.set(id, makeElement(id === 'shUser' || id === 'navAnalytics' ? 'hidden' : ''));
  }
  const document = {
    readyState: 'complete',
    head: makeElement(),
    addEventListener() {},
    getElementById(id) {
      if (id === 'siteHeader') return host;
      if (!ids.has(id)) ids.set(id, makeElement());
      return ids.get(id);
    },
    createElement() { return makeElement(); }
  };
  const window = { addEventListener() {} };
  const context = vm.createContext({
    document,
    window,
    location: { pathname: '/' + page + '.html', hash: '', search: '' },
    history: { replaceState() {} },
    db: {},
    getUser: () => Promise.resolve(user),
    getProfile: () => Promise.resolve(profile),
    console,
    setTimeout
  });
  vm.runInContext(read('js/site-header.js'), context, { filename: 'js/site-header.js' });
  await new Promise((resolve) => setImmediate(resolve));
  return { html: host.innerHTML, ids };
}

test('UT-M10 header markup and hydration reflect signed-out, signed-in, admin, and analytics states', async () => {
  const signedOut = await renderHeader('index', null, null);
  assert.match(signedOut.html, /id="shRules"/);
  assert.match(signedOut.html, /id="authBtn" href="login\.html">Login \/ Register/);
  assert.match(signedOut.html, /class="sh-um hidden" id="shUser"/);
  assert.equal(signedOut.ids.get('shUser').classList.contains('hidden'), true);

  const login = await renderHeader('login', null, null, 'music');
  assert.match(login.html, /id="audio-toggle-btn"/);
  assert.doesNotMatch(login.html, /id="shRules"|id="authBtn"/);

  const indexPlayer = await renderHeader('index', { id: 'player-1' }, { player_name: 'Rae', is_admin: false });
  assert.equal(indexPlayer.ids.get('shUser').classList.contains('hidden'), false);
  assert.equal(indexPlayer.ids.get('authBtn').classList.contains('hidden'), true);
  assert.equal(indexPlayer.ids.get('shRules').classList.contains('hidden'), false);
  assert.match(indexPlayer.html, /id="shRules"/);
  assert.doesNotMatch(indexPlayer.html, /class="sh-menu__main-menu"/);
  assert.equal(indexPlayer.ids.get('navAnalytics').classList.contains('hidden'), true);

  const admin = await renderHeader('index', { id: 'admin-1' }, { player_name: 'Admin', is_admin: true });
  assert.equal(admin.ids.get('navAnalytics').classList.contains('hidden'), false);

  const analytics = await renderHeader('analytics', { id: 'player-2' }, { player_name: 'Rae', is_admin: false });
  assert.equal(analytics.ids.get('navAnalytics').classList.contains('hidden'), false);
  assert.match(analytics.html, /class="sh-menu__main-menu"/);
  assert.equal(analytics.ids.get('shRules').classList.contains('hidden'), true);
});
