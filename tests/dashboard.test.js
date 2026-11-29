const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildHistoryRows, getScoreTrend, getSubmitAccuracy, getMistakeBreakdown, buildDashboardData } = require('../js/dashboard.js');

const ROOT = path.join(__dirname, '..');
const session = (id, created_at, overrides = {}) => ({
  id,
  created_at,
  result: 'won',
  solved_count: 4,
  hints_used: 0,
  elapsed_sec: 0,
  ...overrides
});
const submission = (session_id, overrides = {}) => ({
  session_id,
  kind: 'submit',
  is_correct: true,
  ...overrides
});

test('UT-B1 history is newest first, numbered chronologically, and scored/ranked per game', () => {
  const sessions = [
    session('game-2', '2026-02-02T00:00:00Z', { solved_count: 3, elapsed_sec: 900 }),
    session('game-1', '2026-02-01T00:00:00Z', { solved_count: 2, elapsed_sec: 900 })
  ];
  const rows = buildHistoryRows(sessions, [
    submission('game-1', { is_correct: false }),
    submission('game-2', { kind: 'run', is_correct: false })
  ]);

  assert.deepEqual(rows.map(({ s, n, score, rank }) => [s.id, n, score, rank]), [
    ['game-2', 2, 60, 'B'],
    ['game-1', 1, 38, 'D']
  ]);
});

test('UT-B2 score trend is chronological and accuracy ignores Run Test rows', () => {
  const rows = buildHistoryRows([
    session('game-1', '2026-02-01T00:00:00Z', { solved_count: 2 }),
    session('game-2', '2026-02-02T00:00:00Z', { result: 'left', solved_count: 3 })
  ], []);
  const completed = rows.slice().reverse().filter((row) => row.s.result !== 'in_progress');
  const attempts = [
    submission('game-1', { is_correct: true }),
    submission('game-1', { is_correct: false }),
    submission('game-1', { kind: 'run', is_correct: false }),
    submission('game-2', { kind: 'run', is_correct: true })
  ];

  assert.deepEqual(getScoreTrend(completed), [
    { n: 1, score: 60, result: 'won' },
    { n: 2, score: 60, result: 'left' }
  ]);
  assert.deepEqual(getSubmitAccuracy(attempts), { total: 2, correct: 1, percent: 50 });
});

test('UT-B3 mistake breakdown maps wrong submits to categories and sorts worst first', () => {
  const mistakes = getMistakeBreakdown([
    submission('g1', { is_correct: false, mistake_tag: 'IndexError' }),
    submission('g1', { is_correct: false, mistake_tag: 'TypeError' }),
    submission('g1', { is_correct: false, mistake_tag: 'TypeError' }),
    submission('g1', { is_correct: false, mistake_tag: 'RecursionError' }),
    submission('g1', { is_correct: false, mistake_tag: 'NameError' }),
    submission('g1', { is_correct: false, mistake_tag: 'SyntaxError' }),
    submission('g1', { is_correct: false, mistake_tag: 'Wrong Output' }),
    submission('g1', { is_correct: false, mistake_tag: 'UnrecognizedError' }),
    submission('g1', { is_correct: true, mistake_tag: 'IndexError' }),
    submission('g1', { kind: 'run', is_correct: false, mistake_tag: 'IndexError' })
  ]);

  assert.deepEqual(mistakes, [
    { category: 'Type', count: 2 },
    { category: 'Index', count: 1 },
    { category: 'Recursion', count: 1 },
    { category: 'Scope', count: 1 },
    { category: 'Syntax', count: 1 },
    { category: 'Logic', count: 1 },
    { category: 'Other', count: 1 }
  ]);
});

test('UT-B4 empty dashboard data has clean zero values without NaN', () => {
  const data = buildDashboardData([], []);

  assert.deepEqual(data.history, []);
  assert.deepEqual(data.done, []);
  assert.deepEqual(data.scoreTrend, []);
  assert.deepEqual(data.submissions, []);
  assert.deepEqual(data.accuracy, { total: 0, correct: 0, percent: 0 });
  assert.deepEqual(data.mistakes, []);
  assert.equal(JSON.stringify(data).includes('NaN'), false);
});

test('dashboard page loads the dashboard helper after its score and puzzle dependencies', () => {
  const html = fs.readFileSync(path.join(ROOT, 'dashboard.html'), 'utf8');

  assert.match(html, /<script src="js\/score\.js"><\/script>[\s\S]*<script src="js\/puzzles\.js"><\/script>[\s\S]*<script src="js\/dashboard\.js"><\/script>/);
});
