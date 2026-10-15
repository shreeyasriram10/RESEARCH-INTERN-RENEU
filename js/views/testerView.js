/**
 * RenewAI View: Automated Test Suite & QA Workbench
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const TestSuite = window.RenewAI.TestSuite;

  let testRunResults = null;
  let isRunning = false;
  let progressPercent = 0;

  exports.render = function(state) {
    // If not run yet, perform an initial run automatically
    if (!testRunResults && !isRunning) {
      setTimeout(() => exports.runTests(), 100);
    }

    const suites = testRunResults ? testRunResults.suites : TestSuite.TEST_SUITES.map(s => ({
      id: s.id,
      name: s.name,
      tests: s.tests.map(t => ({
        id: t.id,
        name: t.name,
        desc: t.desc,
        pass: true,
        expected: 'Pending run',
        actual: 'Pending run',
        detail: 'Run tests to evaluate',
        elapsedMs: 0
      }))
    }));

    const passedCount = testRunResults ? testRunResults.passed : 0;
    const totalCount = testRunResults ? testRunResults.total : 15;
    const duration = testRunResults ? testRunResults.durationMs : 0;

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Automated Test Suite &amp; QA Workbench
            ${UI.badge('15 Active Assertions', 'cyan')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Physics boundary checks, first-law energy conservation, battery constraints, and ML inference validation
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-primary" id="btn-run-all-tests" onclick="RenewAI.Views.TesterView.runTests()" ${isRunning ? 'disabled' : ''}>
            <span>${isRunning ? '⏳ Running Test Suite...' : '▶ Run All Test Suites'}</span>
          </button>
        </div>
      </div>

      <!-- Test Stats Overview Bar -->
      <div class="tester-stats-bar flex-between mb-md">
        <div class="flex-row" style="gap:24px;">
          <div>
            <div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Total Tests</div>
            <div style="font-size:20px; font-weight:800; color:var(--text-main); font-family:var(--font-heading);">${totalCount}</div>
          </div>
          <div>
            <div style="font-size:11px; text-transform:uppercase; color:var(--emerald); font-weight:700;">Passed</div>
            <div style="font-size:20px; font-weight:800; color:var(--emerald); font-family:var(--font-heading);">${passedCount}</div>
          </div>
          <div>
            <div style="font-size:11px; text-transform:uppercase; color:var(--rose); font-weight:700;">Failed</div>
            <div style="font-size:20px; font-weight:800; color:var(--rose); font-family:var(--font-heading);">${testRunResults ? testRunResults.failed : 0}</div>
          </div>
          <div>
            <div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Execution Time</div>
            <div style="font-size:20px; font-weight:800; color:var(--text-main); font-family:var(--font-heading);">${duration} ms</div>
          </div>
        </div>

        <div style="text-align:right;">
          <span class="badge ${passedCount === totalCount ? 'badge-emerald' : 'badge-amber'}" style="font-size:12px; padding:6px 12px;">
            ${passedCount === totalCount ? '✓ All Assertions Passing (100%)' : 'Assertions in progress'}
          </span>
        </div>
      </div>

      <!-- Animated Progress Bar -->
      <div class="test-progress-bar mb-md">
        <div class="test-progress-fill" id="test-progress-line" style="width: ${progressPercent}%;"></div>
      </div>

      <!-- Test Suites Container -->
      <div style="display:flex; flex-direction:column; gap:16px;">
        ${suites.map(suite => `
          <div class="test-suite-group">
            <div class="test-suite-header">
              <span>${suite.name}</span>
              <span class="badge badge-subtle">${suite.tests.length} tests</span>
            </div>
            <div>
              ${suite.tests.map(t => `
                <div class="test-row">
                  <div style="max-width: 420px;">
                    <div style="font-weight:700; color:var(--text-main);">${t.name}</div>
                    <div style="font-size:12px; color:var(--text-muted);">${t.desc}</div>
                    <div style="font-size:11.5px; color:var(--text-subtle); margin-top:2px;"><i>${t.detail}</i></div>
                  </div>
                  <div style="font-size:12px; font-family:var(--font-mono); color:var(--text-muted); text-align:right;">
                    <div>Expected: <b>${t.expected}</b></div>
                    <div>Actual: <b>${t.actual}</b></div>
                  </div>
                  <div class="flex-row">
                    <span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">${t.elapsedMs} ms</span>
                    <span class="badge ${t.pass ? 'badge-emerald' : 'badge-rose'}">
                      ${t.pass ? 'PASS ✓' : 'FAIL ✕'}
                    </span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  };

  exports.runTests = function() {
    if (isRunning) return;
    isRunning = true;
    progressPercent = 0;

    const btn = document.getElementById('btn-run-all-tests');
    const bar = document.getElementById('test-progress-line');
    if (btn) btn.disabled = true;

    TestSuite.runAll(
      (completed, total, latestItem) => {
        progressPercent = Math.round((completed / total) * 100);
        if (bar) bar.style.width = progressPercent + '%';
      },
      results => {
        testRunResults = results;
        isRunning = false;
        progressPercent = 100;
        UI.toast(`Test Suite Complete: ${results.passed}/${results.total} Passed (${results.durationMs} ms)`);
        const App = window.RenewAI.App;
        if (App) App.render();
      }
    );
  };

})(window.RenewAI.Views.TesterView = {});
