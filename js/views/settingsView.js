/**
 * RenewAI View: Settings & Plant Configuration
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Dataset = window.RenewAI.Dataset;

  exports.render = function(state) {
    const P = state.P;
    const fields = Dataset.PARAM_FIELDS;

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            System Settings &amp; Plant Configuration
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Site nameplate capacities, electrochemical battery constraints, and inverter conversion parameters
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-outline btn-sm" onclick="RenewAI.App.resetParams()">
            <span>↺ Reset to Defaults</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">Plant Physical &amp; Electrical Parameters</div>
          <div class="card-subtitle">Values are automatically clamped to valid physical limits upon entry</div>
        </div>
        <div class="grid grid-cols-2 gap-md">
          ${fields.map(f => `
            <div style="background:var(--bg-card-subtle); padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-app);">
              <label class="form-group">
                <div class="flex-between">
                  <span style="font-weight:700; color:var(--text-main); font-size:13px;">${f.label}</span>
                  <span style="font-size:11px; color:var(--text-muted);">Range: [${f.min} – ${f.max}]</span>
                </div>
                <input 
                  type="number" 
                  min="${f.min}" 
                  max="${f.max}" 
                  step="${f.step}" 
                  value="${P[f.id]}" 
                  onchange="RenewAI.App.updateParam('${f.id}', this.value)"
                  style="margin-top:4px;"
                >
                <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">
                  ${f.desc}
                </div>
              </label>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Economic & Policy Fixed Assumptions -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Economic Rates &amp; Policy Constants (Benchmark Fixed)</div>
        </div>
        <div class="grid grid-cols-3 gap-md">
          <div style="background:var(--bg-input); padding:12px; border-radius:var(--radius-md); font-size:12.5px;">
            <b>Time-of-Use Grid Tariffs:</b>
            <div style="color:var(--text-muted); margin-top:4px;">
              Off-peak: $0.08/kWh (22:00–06:00)<br>
              Shoulder: $0.15/kWh (06:00–17:00)<br>
              Peak: $0.30/kWh (17:00–22:00)
            </div>
          </div>
          <div style="background:var(--bg-input); padding:12px; border-radius:var(--radius-md); font-size:12.5px;">
            <b>Wholesale &amp; Storage Penalties:</b>
            <div style="color:var(--text-muted); margin-top:4px;">
              Grid Export Feed-in: $0.04/kWh<br>
              VOLL Unserved Demand: $3.00/kWh<br>
              Battery Cycling Degradation: $0.02/kWh
            </div>
          </div>
          <div style="background:var(--bg-input); padding:12px; border-radius:var(--radius-md); font-size:12.5px;">
            <b>Emissions &amp; Residual Valuation:</b>
            <div style="color:var(--text-muted); margin-top:4px;">
              Marginal Carbon Factor: 0.70 kg CO₂/kWh<br>
              Terminal Stored Energy Credit: $0.10/kWh<br>
              Solar PR Performance Ratio: 0.86
            </div>
          </div>
        </div>
      </div>
    `;
  };

})(window.RenewAI.Views.SettingsView = {});
