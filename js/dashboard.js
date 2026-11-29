(function (root, factory) {
  const isCommonJS = typeof module !== 'undefined' && module.exports;
  const score = isCommonJS ? require('./score.js') : { scoreOf, rankOf, submitsOf };
  const puzzles = isCommonJS ? require('./puzzles.js') : { categoryOfTag };
  const api = factory(score, puzzles);

  if (isCommonJS) module.exports = api;
  else root.DashboardData = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (score, puzzles) {
  const MISTAKE_CATEGORIES = ['Index', 'Type', 'Recursion', 'Scope', 'Syntax', 'Logic', 'Other'];

  function compareSessions(a, b) {
    const aTime = Date.parse(a.created_at);
    const bTime = Date.parse(b.created_at);
    if (Number.isFinite(aTime) && Number.isFinite(bTime) && aTime !== bTime) return aTime - bTime;

    const aDate = String(a.created_at);
    const bDate = String(b.created_at);
    if (aDate !== bDate) return aDate < bDate ? -1 : 1;
    const aId = String(a.id);
    const bId = String(b.id);
    return aId === bId ? 0 : aId < bId ? -1 : 1;
  }

  function buildHistoryRows(sessions, allSubs) {
    const bySession = {};
    allSubs.forEach((submission) => {
      (bySession[submission.session_id] = bySession[submission.session_id] || []).push(submission);
    });

    return sessions.slice().sort(compareSessions).map((s, i) => {
      const points = score.scoreOf(s, bySession[s.id] || []);
      return {
        s,
        n: i + 1,
        score: points,
        rank: score.rankOf(points)[1],
        took: s.elapsed_sec
      };
    }).reverse();
  }

  function getScoreTrend(completedRows) {
    return completedRows.slice(-20).map((row) => ({
      n: row.n,
      score: row.score,
      result: row.s.result
    }));
  }

  function getSubmitAccuracy(allSubs) {
    const submissions = score.submitsOf(allSubs);
    const correct = submissions.filter((submission) => submission.is_correct).length;
    return {
      total: submissions.length,
      correct,
      percent: submissions.length ? Math.round(100 * correct / submissions.length) : 0
    };
  }

  function getMistakeBreakdown(allSubs) {
    const counts = {};
    score.submitsOf(allSubs).filter((submission) => !submission.is_correct).forEach((submission) => {
      const category = puzzles.categoryOfTag(submission.mistake_tag || 'Other');
      counts[category] = (counts[category] || 0) + 1;
    });

    return Object.keys(counts)
      .map((category) => ({ category, count: counts[category] }))
      .sort((a, b) => b.count - a.count || MISTAKE_CATEGORIES.indexOf(a.category) - MISTAKE_CATEGORIES.indexOf(b.category));
  }

  function buildDashboardData(sessions, allSubs) {
    const history = buildHistoryRows(sessions, allSubs);
    const done = history.slice().reverse().filter((row) => row.s.result !== 'in_progress');
    return {
      history,
      done,
      scoreTrend: getScoreTrend(done),
      submissions: score.submitsOf(allSubs),
      accuracy: getSubmitAccuracy(allSubs),
      mistakes: getMistakeBreakdown(allSubs)
    };
  }

  return {
    MISTAKE_CATEGORIES,
    buildHistoryRows,
    getScoreTrend,
    getSubmitAccuracy,
    getMistakeBreakdown,
    buildDashboardData
  };
});
