// Submission validation (game-room.html). Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { validateSubmission } = require('../js/validate.js');

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('UT-E1 empty submission is rejected with the existing required-field message', () => {
  assert.deepStrictEqual(validateSubmission(' \n\t', 'fix'), {
    title: 'SUBMISSION IS EMPTY',
    badge: 'REQUIRED FIELD',
    text: 'Your submission is empty. Write your fix in the form before submitting.'
  });
});

test('UT-E2 submission accepts 500 characters and rejects 501', () => {
  const prefix = 'def fix(x):\n';
  const atLimit = prefix + ' '.repeat(500 - prefix.length);
  assert.strictEqual(validateSubmission(atLimit, 'fix'), null);
  assert.deepStrictEqual(validateSubmission(atLimit + ' ', 'fix'), {
    title: 'CODE IS TOO LONG',
    badge: 'LENGTH LIMIT',
    text: 'Your code is 501 characters. The limit is 500.'
  });
});

test('UT-E3 required function definition is enforced only when requested', () => {
  assert.deepStrictEqual(validateSubmission('print("ready")', 'fix'), {
    title: 'FUNCTION NOT FOUND',
    badge: 'INVALID FORMAT',
    text: 'Your code must define the function, starting with: def fix('
  });
  assert.strictEqual(validateSubmission('print("ready")', null), null);
});

test('wiring: game-room loads validate.js before calling the extracted submission validator', () => {
  const html = read('game-room.html');
  const validatorScript = html.indexOf('<script src="js/validate.js"></script>');
  const inlineScript = html.indexOf('<script>', validatorScript);
  assert.ok(validatorScript >= 0 && inlineScript > validatorScript, 'validate.js must load before game-room code');
  assert.match(html.slice(inlineScript), /validateSubmission\(\$\('ed'\)\.value,\s*P\[id\]\.needDef\)/);
});
