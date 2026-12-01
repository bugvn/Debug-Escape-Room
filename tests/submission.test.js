// Run with:  node --test
// validate() lives inside game-room.html, so this test cuts it out of the page and runs it in a sandbox.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'game-room.html'), 'utf8');
const cut = (from, to) => { const a = html.indexOf(from); const b = html.indexOf(to, a); assert.ok(a >= 0 && b > a, 'game-room.html: ' + from); return html.slice(a, b); };
const SRC = cut('const MAX_CHARS = 500;', 'const KW =') + cut('function validate(id){', 'function showInvalid(');
const box = vm.createContext({});
vm.runInContext(SRC + '\nthis.MAX_CHARS = MAX_CHARS; this.validate = validate;', box);
const MAX_CHARS = box.MAX_CHARS;

// Same call the page makes: validate(id) reads the editor value and P[id].needDef.
function validateSubmission(code, needDef) {
  box.$ = () => ({ value: code == null ? '' : String(code) });   // a textarea value is always a string
  box.P = { x: { needDef } };
  return box.validate('x');
}

// Builds code of an exact length. With a needDef it starts with a real "def name(" line.
function codeOfLength(n, needDef) {
  const head = needDef ? `def ${needDef}(x):\n    return x  ` : '';
  return head + '#'.repeat(n - head.length);
}

test('limit is 500 characters', () => {
  assert.strictEqual(MAX_CHARS, 500);
});

// ---- UT-E1 ----------------------------------------------------------------
test('UT-E1: empty or whitespace-only code is rejected with a message', () => {
  ['', '   ', '\n\n', ' \t \r\n ', null, undefined].forEach((code) => {
    const bad = validateSubmission(code, null);
    assert.ok(bad, JSON.stringify(code));
    assert.strictEqual(bad.title, 'SUBMISSION IS EMPTY');
    assert.strictEqual(bad.badge, 'REQUIRED FIELD');
    assert.match(bad.text, /empty/i);
  });
});

test('UT-E1: empty code is rejected even when a function is required', () => {
  assert.strictEqual(validateSubmission('   ', 'fix_total').title, 'SUBMISSION IS EMPTY');
});

test('UT-E1: an invalid submission never starts a run (same guard as the Run / Submit buttons)', () => {
  // Same pattern as the click handlers in game-room.html: validate first, run only if it returns null.
  let runs = 0;
  const click = (code, needDef) => { const bad = validateSubmission(code, needDef); if (bad) return bad; runs++; return null; };

  assert.ok(click('   \n', null));
  assert.strictEqual(runs, 0, 'empty code must not start a run');
  assert.strictEqual(click('print(1)', null), null);
  assert.strictEqual(runs, 1, 'valid code does start a run');
});

test('UT-E1: game-room.html validates before it runs', () => {
  const between = (from, to) => { const a = html.indexOf(from); const b = html.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return html.slice(a, b); };

  const runHandler = between("$('sf-run').onclick", "$('sf-submit').onclick");
  const submitHandler = between("$('sf-submit').onclick", 'ed.focus(); refreshRun();');
  [['Run', runHandler], ['Submit', submitHandler]].forEach(([name, body]) => {
    const v = body.indexOf('validate(id)');
    const e = body.indexOf('evaluate(');
    assert.ok(v >= 0, name + ' handler calls validate(id)');
    assert.ok(e > v, name + ' handler runs evaluate() only after validate(id)');
  });

  assert.strictEqual(html.split('const MAX_CHARS = 500').length - 1, 1, 'MAX_CHARS is defined once in the page');
});

// ---- UT-E2 ----------------------------------------------------------------
test('UT-E2: exactly 500 characters passes the length check', () => {
  assert.strictEqual(codeOfLength(500).length, 500);
  assert.strictEqual(validateSubmission(codeOfLength(500), null), null);
  assert.strictEqual(validateSubmission(codeOfLength(500, 'fix_total'), 'fix_total'), null);
});

test('UT-E2: 501 characters is rejected against MAX_CHARS', () => {
  const code = codeOfLength(MAX_CHARS + 1);
  assert.strictEqual(code.length, 501);
  const bad = validateSubmission(code, null);
  assert.ok(bad);
  assert.strictEqual(bad.title, 'CODE IS TOO LONG');
  assert.strictEqual(bad.badge, 'LENGTH LIMIT');
  assert.ok(bad.text.includes('501'), 'message shows the actual length');
  assert.ok(bad.text.includes(String(MAX_CHARS)), 'message shows the limit');
});

test('UT-E2: the length limit also applies when the required function is present', () => {
  const bad = validateSubmission(codeOfLength(MAX_CHARS + 1, 'fix_total'), 'fix_total');
  assert.strictEqual(bad.title, 'CODE IS TOO LONG');
});

test('UT-E2: spaces and newlines count towards the limit', () => {
  assert.strictEqual(validateSubmission('x' + ' '.repeat(499), null), null);
  assert.strictEqual(validateSubmission('x' + ' '.repeat(500), null).title, 'CODE IS TOO LONG');
});

// ---- UT-E3 ----------------------------------------------------------------
test('UT-E3: missing required function returns FUNCTION NOT FOUND with "def <name>("', () => {
  const bad = validateSubmission('print("hello")', 'fix_total');
  assert.ok(bad);
  assert.strictEqual(bad.title, 'FUNCTION NOT FOUND');
  assert.strictEqual(bad.badge, 'INVALID FORMAT');
  assert.ok(bad.text.includes('def fix_total('));
  assert.strictEqual(bad.text, 'Your code must define the function, starting with: def fix_total(');
});

test('UT-E3: a different function name does not satisfy needDef', () => {
  assert.strictEqual(validateSubmission('def other(x):\n    return x', 'fix_total').title, 'FUNCTION NOT FOUND');
  assert.strictEqual(validateSubmission('fix_total = 3', 'fix_total').title, 'FUNCTION NOT FOUND');
});

test('UT-E3: the required function is accepted, including normal spacing variants', () => {
  assert.strictEqual(validateSubmission('def fix_total(a, b):\n    return a + b', 'fix_total'), null);
  assert.strictEqual(validateSubmission('def   fix_total  (a):\n    return a', 'fix_total'), null);
});

test('UT-E3: puzzles without needDef do not need any function', () => {
  assert.strictEqual(validateSubmission('print("hello")', undefined), null);
  assert.strictEqual(validateSubmission('print("hello")', null), null);
  assert.strictEqual(validateSubmission('print("hello")', ''), null);
});

test('UT-E3: the function check runs before the length check', () => {
  assert.strictEqual(validateSubmission(codeOfLength(MAX_CHARS + 50), 'fix_total').title, 'FUNCTION NOT FOUND');
});