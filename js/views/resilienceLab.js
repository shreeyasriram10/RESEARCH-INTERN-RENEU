/**
 * RenewAI View: Weather Uncertainty & Resilience Lab
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;
  const Dataset = window.RenewAI.Dataset;

  const DISTURBANCE_FIELDS = [
    { id: 'sol', label: 'Solar Output Drop (%)', min: -30, max: 90 },
    { id: 'wind', label: 'Wind Output Drop (%)', min: -30, max: 90 },
    { id: 'spk', label: 'Evening Peak Demand Spike (%)', min: 0, max: 60 },
    { id: 'imp', label: 'Grid Import Ceiling (% of nominal)', min: 20, max: 100 },
    { id: 'cap', label: 'Effective Battery Capacity (%)', min: 40, max: 120 },
    { id: 'sg', label: 'Forecast Volatility Sigma (%)', min: 0, max: 40 }
  ];

  exports.render = function(state) {
    const { D, LB, runs } = state;
    if (!D.lab) {
      RenewAI.App.runLab('Expected');
    }
    const lab = D.lab;
    const x = lab;

    const genChart = Charts.renderTimeSeries([
      { n: 'Planned Generation (kW)', v: D.g, c: '#10b981', d: 1 },
      { n: 'Perturbed Generation (kW)', v: x.g, c: '#ef4444', f: 1 },
      { n: 'Perturbed Demand (kW)', v: x.d, c: '#64748b' }
    ], { label: 'Generation Before vs After Disturbance', unit: ' kW' });

    const socChart = Charts.renderTimeSeries([
      { n: 'Optimized Battery SOC (kWh)', v: x.o.records.map(r => r.E), c: '#10b981' },
      { n: 'Baseline Battery SOC (kWh)', v: x.b.records.map(r => r.E), c: '#64748b', d: 1 }
    ], { label: 'Battery Response to Disturbance', min: 0, unit: ' kWh' });

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Weather Uncertainty & Resilience Lab
            ${UI.badge('Monte Carlo · 300 Draws', 'cyan')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Evaluate plan durability under extreme weather dropoffs, heat waves, and transmission outages
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.applyPreset('favorable')">Favorable Preset</button>
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.applyPreset('expected')">Expected Preset</button>
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.applyPreset('adverse')">Adverse Storm</button>
        </div>
      </div>

      <!-- Disturbance Inputs & Result Grid -->
      <div class="grid grid-cols-2 gap-md">
        ${UI.card('Stress Test Parameters & Perturbations', `
          <div class="grid grid-cols-2 gap-md">
            ${DISTURBANCE_FIELDS.map(f => `
              <label class="form-group">
                <div class="flex-between">
                  <span>${f.label}</span>
                  <b id="val-${f.id}">${LB[f.id]}%</b>
                </div>
                <input type="range" min="${f.min}" max="${f.max}" value="${LB[f.id]}" oninput="RenewAI.App.updateDisturbance('${f.id}', +this.value); document.getElementById('val-${f.id}').textContent=this.value+'%'">
              </label>
            `).join('')}
          </div>
          <div class="flex-row mt-md">
            <button class="btn btn-primary" onclick="RenewAI.App.runLab('Custom Run')">
              <span>⚡ Execute Stress Simulation</span>
            </button>
            <button class="btn btn-outline" onclick="RenewAI.App.clearRuns()">
              <span>Clear Run History</span>
            </button>
          </div>
          <p style="font-size:12px; color:var(--text-muted); margin-top:10px; line-height:1.4;">
            The planned schedule is frozen from day-ahead forecasts, then executed against actual observed conditions plus your specified disturbances.
          </p>
        `, 'Simulate microgrid islanding, cloud cover spikes, and demand surges')}

        ${UI.card('Monte Carlo Probabilistic Results', `
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Performance Metric</th>
                  <th class="align-right">Baseline Strategy</th>
                  <th class="align-right">Optimized Schedule</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>Net Cost ($)</b></td>
                  <td class="align-right">$${UI.format(x.b.totals.net, 2)}</td>
                  <td class="align-right" style="color:var(--emerald); font-weight:700;">$${UI.format(x.o.totals.net, 2)}</td>
                </tr>
                <tr>
                  <td>Unserved Load (kWh)</td>
                  <td class="align-right">${UI.format(x.b.totals.un, 1)} kWh</td>
                  <td class="align-right">${UI.format(x.o.totals.un, 1)} kWh</td>
                </tr>
                <tr>
                  <td>Curtailed Energy (kWh)</td>
                  <td class="align-right">${UI.format(x.b.totals.cu, 1)} kWh</td>
                  <td class="align-right">${UI.format(x.o.totals.cu, 1)} kWh</td>
                </tr>
                <tr>
                  <td>Grid Dependence (%)</td>
                  <td class="align-right">${UI.format(x.b.totals.dep * 100, 1)}%</td>
                  <td class="align-right">${UI.format(x.o.totals.dep * 100, 1)}%</td>
                </tr>
                <tr>
                  <td>System Power Reliability</td>
                  <td class="align-right">${UI.format(x.b.totals.rel * 100, 2)}%</td>
                  <td class="align-right">${UI.format(x.o.totals.rel * 100, 2)}%</td>
                </tr>
                <tr style="background:var(--bg-input);">
                  <td><b>MC Cost (P10 / P50 / P90)</b></td>
                  <td class="align-right">${x.mc.baseQuantiles.map(v => '$' + UI.format(v, 0)).join(' / ')}</td>
                  <td class="align-right"><b>${x.mc.optQuantiles.map(v => '$' + UI.format(v, 0)).join(' / ')}</b></td>
                </tr>
                <tr style="background:var(--bg-input);">
                  <td><b>P(Unserved Demand > 0)</b></td>
                  <td class="align-right">${UI.format(x.mc.pUnmetBase * 100, 1)}%</td>
                  <td class="align-right"><b>${UI.format(x.mc.pUnmetOpt * 100, 1)}%</b></td>
                </tr>
              </tbody>
            </table>
          </div>
        `, 'Stochastic simulation with 300 weather uncertainty draws')}
      </div>

      <!-- Stress Charts -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('Generation & Demand Perturbation (kW)', genChart, 'Observed generation scaled down by disturbance factors')}
        ${UI.card('Battery State of Charge Response (kWh)', socChart, 'Comparing optimized reserve preservation vs reactive baseline')}
      </div>

      <!-- Run Comparison History -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Stress Test Execution History (Up to 8 Runs)</div>
          <button class="btn btn-outline btn-sm" onclick="RenewAI.App.clearRuns()">Clear Runs</button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Run Name</th>
                <th class="align-right">Solar -%</th>
                <th class="align-right">Wind -%</th>
                <th class="align-right">Spike %</th>
                <th class="align-right">Import %</th>
                <th class="align-right">Capacity %</th>
                <th class="align-right">Sigma %</th>
                <th class="align-right">Optimized Cost</th>
                <th class="align-right">Baseline Cost</th>
                <th class="align-right">Opt Unmet</th>
              </tr>
            </thead>
            <tbody>
              ${runs.map(r => `
                <tr>
                  <td><b>${r.name}</b></td>
                  <td class="align-right">${r.L.sol}%</td>
                  <td class="align-right">${r.L.wind}%</td>
                  <td class="align-right">${r.L.spk}%</td>
                  <td class="align-right">${r.L.imp}%</td>
                  <td class="align-right">${r.L.cap}%</td>
                  <td class="align-right">${r.L.sg}%</td>
                  <td class="align-right" style="color:var(--emerald); font-weight:700;">$${UI.format(r.o.net, 2)}</td>
                  <td class="align-right">$${UI.format(r.b.net, 2)}</td>
                  <td class="align-right">${UI.format(r.o.un, 1)} kWh</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

})(window.RenewAI.Views.ResilienceLab = {});
