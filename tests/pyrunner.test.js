// Python worker runner (js/pyrunner.js). Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const { createPyRunner } = require('../js/pyrunner.js');

class FakeWorker {
  static reset() {
    FakeWorker.instances = [];
    FakeWorker.attempts = 0;
    FakeWorker.startupError = null;
  }

  constructor() {
    FakeWorker.attempts++;
    if (FakeWorker.startupError) throw FakeWorker.startupError;
    this.messages = [];
    this.terminated = false;
    FakeWorker.instances.push(this);
  }

  postMessage(message) {
    this.messages.push(message);
  }

  emit(data) {
    this.onmessage({ data });
  }

  terminate() {
    this.terminated = true;
  }
}

FakeWorker.reset();

function withFakeWorker(run) {
  const previousWorker = global.Worker;
  const previousURL = global.URL;
  FakeWorker.reset();
  global.Worker = FakeWorker;
  global.URL = { createObjectURL: () => 'blob:fake-worker' };
  return Promise.resolve()
    .then(run)
    .finally(() => {
      global.Worker = previousWorker;
      global.URL = previousURL;
    });
}

function nextTurn() {
  return new Promise((resolve) => setImmediate(resolve));
}

async function startRun(worker, runner, code) {
  worker.emit({ ready: true });
  const result = runner.run(code);
  await nextTurn();
  assert.strictEqual(worker.messages.length, 1, 'runner should post one request');
  return { request: worker.messages[0], result };
}

test('UT-E4 stdout response is returned from the worker', () => withFakeWorker(async () => {
  const runner = createPyRunner();
  const worker = FakeWorker.instances[0];
  const { request, result } = await startRun(worker, runner, 'print(42)');
  worker.emit({ id: request.id, out: '42\n' });
  assert.deepStrictEqual(await result, { id: request.id, out: '42\n' });
}));

test('UT-E5 Python error response is returned from the worker', () => withFakeWorker(async () => {
  const runner = createPyRunner();
  const worker = FakeWorker.instances[0];
  const { request, result } = await startRun(worker, runner, 'raise ValueError("bad")');
  worker.emit({ id: request.id, out: '', err: 'ValueError: bad' });
  assert.deepStrictEqual(await result, { id: request.id, out: '', err: 'ValueError: bad' });
}));

test('UT-E6 a 5000ms timeout returns TimeoutError and restarts the worker', () => withFakeWorker(async () => {
  const runner = createPyRunner();
  const worker = FakeWorker.instances[0];
  worker.emit({ ready: true });
  const started = Date.now();
  const result = runner.run('while True: pass');
  await nextTurn();

  const output = await result;
  assert.ok(Date.now() - started >= 4900, 'timeout should wait for the configured five seconds');
  assert.deepStrictEqual(output, {
    err: 'TimeoutError: the code ran for more than 5 seconds. Check for an infinite loop.'
  });
  assert.strictEqual(worker.terminated, true);
  assert.strictEqual(FakeWorker.instances.length, 2, 'timeout should start a replacement worker');
  assert.strictEqual(runner.ready, false);
  assert.strictEqual(runner.failed, false);
}));

test('UT-E7 worker startup failure is exposed as an unavailable Python result', () => withFakeWorker(async () => {
  FakeWorker.startupError = new Error('worker startup failed');
  const runner = createPyRunner();
  assert.strictEqual(runner.ready, false);
  assert.strictEqual(runner.failed, true);
  assert.match(runner.error, /worker startup failed/);
  assert.deepStrictEqual(await runner.run('print(1)'), {
    sys: 'Python is not available: Error: worker startup failed'
  });
}));

test('UT-E8 restart resets readiness and failure state and creates a fresh worker', () => withFakeWorker(async () => {
  const runner = createPyRunner();
  const first = FakeWorker.instances[0];
  first.emit({ ready: true });
  assert.strictEqual(runner.ready, true);

  runner.restart();
  const second = FakeWorker.instances[1];
  assert.strictEqual(first.terminated, true);
  assert.strictEqual(runner.ready, false);
  assert.strictEqual(runner.failed, false);
  assert.strictEqual(runner.error, '');
  second.emit({ fatal: 'Python failed to load' });
  assert.strictEqual(runner.failed, true);

  runner.restart();
  const third = FakeWorker.instances[2];
  assert.strictEqual(second.terminated, true);
  assert.strictEqual(runner.ready, false);
  assert.strictEqual(runner.failed, false);
  assert.strictEqual(runner.error, '');
  third.emit({ ready: true });
  assert.strictEqual(runner.ready, true);
}));
