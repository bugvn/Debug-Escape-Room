// Run with:  node --test
// No real Pyodide, browser or waiting: Worker / Blob / URL.createObjectURL and the timers are faked.
const test = require('node:test');
const assert = require('node:assert');
const { createPyRunner, PY_TIMEOUT_MS } = require('../js/pyrunner.js');

// ---- fakes ----------------------------------------------------------------
class FakeWorker {
  constructor(url) {
    if (FakeWorker.constructError) throw FakeWorker.constructError;
    this.url = url; this.terminated = false; this.sent = [];
    this.onmessage = null; this.onerror = null;
    FakeWorker.instances.push(this);
  }
  postMessage(msg) { this.sent.push(msg); }
  terminate() { this.terminated = true; }
  // helpers for tests: pretend the worker thread talked to the page
  emit(data) { this.onmessage({ data }); }
  crash(message) { this.onerror({ message }); }
}
FakeWorker.instances = [];
FakeWorker.constructError = null;

class FakeBlob { constructor(parts, opts) { this.parts = parts; this.opts = opts; } }

// Sets up the fakes, runs fn, always puts the real globals back.
async function withEnv(fn) {
  const saved = [];
  const setGlobal = (obj, key, value) => {
    saved.push([obj, key, Object.getOwnPropertyDescriptor(obj, key)]);
    Object.defineProperty(obj, key, { value, writable: true, configurable: true, enumerable: false });
  };

  // fake clock: timers only fire when the test calls tick()
  let now = 0, seq = 0;
  const timers = new Map();
  const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };
  const tick = async (ms) => {
    const end = now + ms;
    await flush();
    for (;;) {
      const due = [...timers.values()].filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!due) break;
      timers.delete(due.id); now = Math.max(now, due.at); due.fn();
      await flush();
    }
    now = end; await flush();
  };

  FakeWorker.instances = []; FakeWorker.constructError = null;
  setGlobal(globalThis, 'Worker', FakeWorker);
  setGlobal(globalThis, 'Blob', FakeBlob);
  setGlobal(URL, 'createObjectURL', () => 'blob:fake-' + (FakeWorker.instances.length + 1));
  setGlobal(globalThis, 'setTimeout', (fn, ms = 0) => { const id = ++seq; timers.set(id, { id, at: now + ms, fn }); return id; });
  setGlobal(globalThis, 'clearTimeout', (id) => { timers.delete(id); });

  try {
    await fn({ tick, flush, last: () => FakeWorker.instances[FakeWorker.instances.length - 1] });
  } finally {
    saved.reverse().forEach(([obj, key, desc]) => { if (desc) Object.defineProperty(obj, key, desc); else delete obj[key]; });
    FakeWorker.constructError = null;
  }
}

test('timeout constant is 5000 ms', () => {
  assert.strictEqual(PY_TIMEOUT_MS, 5000);
});

// ---- UT-E4 ----------------------------------------------------------------
test('UT-E4: worker returns print output -> run() resolves with { out } and no err', () => withEnv(async ({ flush, last }) => {
  const py = createPyRunner();
  const w = last();
  w.emit({ ready: true });

  const p = py.run('print("hello")');
  await flush();
  assert.strictEqual(w.sent.length, 1);
  assert.strictEqual(w.sent[0].code, 'print("hello")');

  w.emit({ id: w.sent[0].id, out: 'hello\n' });
  const d = await p;
  assert.strictEqual(d.out, 'hello\n');
  assert.strictEqual(d.err, undefined);
  assert.strictEqual(d.sys, undefined);
  assert.strictEqual(w.terminated, false);
}));

// ---- UT-E5 ----------------------------------------------------------------
test('UT-E5: worker returns a Python error -> run() resolves with { err } and the message', () => withEnv(async ({ flush, last }) => {
  const py = createPyRunner();
  const w = last();
  w.emit({ ready: true });

  const p = py.run('print(oops)');
  await flush();
  const msg = "NameError: name 'oops' is not defined";
  w.emit({ id: w.sent[0].id, out: '', err: msg });

  const d = await p;
  assert.strictEqual(d.err, msg);
  assert.strictEqual(d.sys, undefined);
  assert.strictEqual(w.terminated, false, 'a normal Python error does not kill the worker');
}));

// ---- UT-E6 ----------------------------------------------------------------
test('UT-E6: worker never replies -> TimeoutError after 5000 ms, old worker terminated, new one started', () => withEnv(async ({ tick, flush, last }) => {
  const py = createPyRunner();
  const old = last();
  old.emit({ ready: true });

  let settled = false;
  const p = py.run('while True: pass');
  p.then(() => { settled = true; });
  await flush();
  assert.strictEqual(old.sent.length, 1, 'the code was sent to the worker');

  await tick(PY_TIMEOUT_MS - 1);
  assert.strictEqual(settled, false, 'still waiting just before the limit');
  assert.strictEqual(old.terminated, false);
  assert.strictEqual(FakeWorker.instances.length, 1);

  await tick(1);
  const d = await p;
  assert.ok(typeof d.err === 'string' && d.err.startsWith('TimeoutError'), d.err);
  assert.ok(d.err.includes('5 seconds'));
  assert.strictEqual(d.out, undefined);

  assert.strictEqual(old.terminated, true, 'old worker terminated');
  assert.strictEqual(FakeWorker.instances.length, 2, 'a new worker was started');
  const fresh = last();
  assert.notStrictEqual(fresh, old);
  assert.strictEqual(fresh.terminated, false);
  assert.strictEqual(py.ready, false, 'new worker is not ready until it reports ready');
}));

// ---- UT-E7 ----------------------------------------------------------------
test('UT-E7: worker cannot be created -> failed is true and run() resolves with { sys }', () => withEnv(async () => {
  FakeWorker.constructError = new Error('workers are blocked');
  const py = createPyRunner();

  assert.strictEqual(py.failed, true);
  assert.strictEqual(py.ready, false);
  assert.ok(py.error.includes('workers are blocked'));

  const d = await py.run('print(1)');
  assert.ok(typeof d.sys === 'string' && d.sys.startsWith('Python is not available'), d.sys);
  assert.ok(d.sys.includes('workers are blocked'));
  assert.strictEqual(d.out, undefined);
  assert.strictEqual(d.err, undefined);
}));

test('UT-E7: worker reports a fatal load error -> failed is true and run() resolves with { sys }', () => withEnv(async ({ last }) => {
  const py = createPyRunner();
  last().emit({ fatal: 'Failed to fetch pyodide.js' });

  assert.strictEqual(py.failed, true);
  assert.strictEqual(py.ready, false);
  assert.strictEqual(py.error, 'Failed to fetch pyodide.js');

  const d = await py.run('print(1)');
  assert.ok(d.sys.startsWith('Python is not available'), d.sys);
  assert.ok(d.sys.includes('Failed to fetch pyodide.js'));
}));

test('UT-E7: a run waiting for Python gets { sys } as soon as loading fails', () => withEnv(async ({ tick, flush, last }) => {
  const py = createPyRunner();
  const w = last();

  let settled = false;
  const p = py.run('print(1)');
  p.then(() => { settled = true; });
  await tick(400);
  assert.strictEqual(settled, false, 'waits while Python is still loading');
  assert.strictEqual(w.sent.length, 0, 'nothing is sent to a worker that is not ready');

  w.emit({ fatal: 'out of memory' });
  await tick(200);
  const d = await p;
  assert.ok(d.sys.startsWith('Python is not available'), d.sys);
}));

// ---- UT-E8 ----------------------------------------------------------------
test('UT-E8: onChange is never called synchronously while the runner is being created', () => withEnv(async ({ tick }) => {
  let calls = 0, threw = null;
  const py = createPyRunner({ onChange: () => { calls++; try { py.ready; } catch (e) { threw = e; } } });
  assert.strictEqual(calls, 0, 'deferred, so the caller\'s `const py` already exists when it fires');
  await tick(0);
  assert.strictEqual(calls, 1);
  assert.strictEqual(threw, null);
}));

test('UT-E8: restart() terminates the old worker, ready stays false until the new worker is ready, onChange fires', () => withEnv(async ({ tick, last }) => {
  let calls = 0;
  const py = createPyRunner({ onChange: () => { calls++; } });
  const old = last();
  await tick(0);
  assert.strictEqual(calls, 1, 'onChange fires when loading starts');
  assert.strictEqual(py.ready, false);

  old.emit({ ready: true });
  await tick(0);
  assert.strictEqual(py.ready, true);
  assert.strictEqual(calls, 2, 'onChange fires when Python becomes ready');

  py.restart();
  assert.strictEqual(old.terminated, true, 'old worker terminated');
  assert.strictEqual(py.ready, false, 'not ready straight after restart');
  assert.strictEqual(FakeWorker.instances.length, 2, 'new worker started');
  const fresh = last();
  assert.notStrictEqual(fresh, old);

  await tick(0);
  assert.strictEqual(calls, 3, 'onChange fires when the restart begins');
  assert.strictEqual(py.ready, false, 'still not ready: the new worker has not reported yet');

  fresh.emit({ ready: true });
  await tick(0);
  assert.strictEqual(py.ready, true);
  assert.strictEqual(calls, 4, 'onChange fires when the new worker is ready');
  assert.strictEqual(fresh.terminated, false);
}));

test('UT-E8: onChange also fires when loading fails, and restart() clears the failure', () => withEnv(async ({ tick, last }) => {
  let calls = 0;
  const py = createPyRunner({ onChange: () => { calls++; } });
  await tick(0);
  const before = calls;

  last().emit({ fatal: 'boom' });
  await tick(0);
  assert.strictEqual(py.failed, true);
  assert.strictEqual(calls, before + 1);

  py.restart();
  assert.strictEqual(py.failed, false);
  assert.strictEqual(py.error, '');
  assert.strictEqual(py.ready, false);
}));

test('UT-E8: the runner works without any hooks', () => withEnv(async ({ tick, last }) => {
  const py = createPyRunner();
  last().emit({ ready: true });
  await tick(0);
  assert.strictEqual(py.ready, true);
  py.restart();
  await tick(0);
  assert.strictEqual(py.ready, false);
}));