/**
 * RenewAI View: System Alerts & Event History
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  let severityFilter = 'all';

  exports.render = function(state) {
    const { alerts, acknowledgedAlerts } = state;
    const filtered = alerts.filter(x => severityFilter === 'all' || x.sev === severityFilter);

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            System Alerts &amp; Event History
            ${UI.badge(alerts.length + ' Total Generated', 'amber')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Real-time constraint violations, severe cloud depressions, and battery reserve warnings
          </p>
        </div>
        <div class="flex-row">
          <label class="form-group" style="flex-direction:row; align-items:center; gap:8px;">
            <span>Severity:</span>
            <select onchange="RenewAI.Views.AlertsView.setFilter(this.value)">
              <option value="all" ${severityFilter === 'all' ? 'selected' : ''}>All Severities</option>
              <option value="critical" ${severityFilter === 'critical' ? 'selected' : ''}>Critical Only</option>
              <option value="warning" ${severityFilter === 'warning' ? 'selected' : ''}>Warning Only</option>
              <option value="info" ${severityFilter === 'info' ? 'selected' : ''}>Info Only</option>
            </select>
          </label>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px;">
        ${filtered.map(x => {
          const isAck = acknowledgedAlerts.has(x.id);
          const colorClass = x.sev === 'critical' ? 'badge-rose' : (x.sev === 'warning' ? 'badge-amber' : 'badge-cyan');
          return `
            <div class="card" style="border-left: 4px solid var(--${x.sev === 'critical' ? 'rose' : (x.sev === 'warning' ? 'amber' : 'cyan')}); opacity:${isAck ? '0.6' : '1'};">
              <div class="flex-between">
                <div class="flex-row">
                  <span class="badge ${colorClass}" style="text-transform:uppercase;">${x.sev}</span>
                  <span style="font-size:12px; color:var(--text-muted);">Forecast Hour ${String(x.h).padStart(2, '0')}:00 · Synthetic Telemetry</span>
                </div>
                <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.toggleAlertAck('${x.id}')">
                  ${isAck ? 'Acknowledged ✓ (Undo)' : 'Acknowledge'}
                </button>
              </div>
              <div style="font-size:13.5px; font-weight:600; color:var(--text-main); margin-top:8px;">
                ${x.m}
              </div>
            </div>
          `;
        }).join('') || '<div class="card"><p style="color:var(--text-muted);">No alerts match the selected filter.</p></div>'}
      </div>
    `;
  };

  exports.setFilter = function(filter) {
    severityFilter = filter;
    const App = window.RenewAI.App;
    if (App) App.render();
  };

})(window.RenewAI.Views.AlertsView = {});
