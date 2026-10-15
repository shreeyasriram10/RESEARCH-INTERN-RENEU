/**
 * RenewAI View: Grid & Battery Optimizer
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;
  const Dataset = window.RenewAI.Dataset;

  exports.render = function(state) {
    const { D, P } = state;
    const { o, b } = D;
    const oTot = o.totals;
    const bTot = b.totals;
    const R = o.records;

    const okBadge = cond => cond ? `<span class="badge badge-emerald">PASS</span>` : `<span class="badge badge-rose">FAIL</span>`;

    // Chart: Grid Import vs Tariff
    const importChart = Charts.renderTimeSeries([
      { n: 'Baseline Reactive Import (kW)', v: D.b.records.map(r => r.imp), c: '#64748b', d: 1 },
      { n: 'Optimized Grid Import (kW)', v: R.map(r => r.imp), c: '#10b981', f: 1 },
      { n: 'Tariff Rate ($/kWh × 1000)', v: Dataset.TAR.map(x => x * 1000), c: '#f59e0b', d: 1 }
    ], { label: 'Grid Import & Tariff Correlation', unit: ' kW' });

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Grid & Battery Optimizer
            ${UI.badge('Dynamic Programming · Exact Solution', 'emerald')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            60-state dynamic programming Bellman solver over multi-period horizon · ${Dataset.getDayLabel(P.day)}
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-primary btn-sm" onclick="RenewAI.Views.OptimizerView.copyCsv()">
            <span>📋 Copy Schedule CSV</span>
          </button>
        </div>
      </div>

      <!-- Objective Function & Comparison Table -->
      <div class="grid grid-cols-2 gap-md">
        ${UI.card('Mathematical Objective Formulation', `
          <div style="font-size:13px; color:var(--text-main); line-height:1.6;">
            <p>
              <b>Objective:</b> Minimise total operational cost over 24 hours:
            </p>
            <div style="background:var(--bg-input); padding:10px 14px; border-radius:var(--radius-md); font-family:var(--font-mono); font-size:12px; margin:8px 0; border:1px solid var(--border-app);">
              min ∑<sub>h=0..23</sub> [ Import<sub>h</sub> · Tariff<sub>h</sub> − Export<sub>h</sub> · $0.04 + Unmet<sub>h</sub> · $3.00 + $0.02 · (Charge<sub>h</sub> + Discharge<sub>h</sub>) ] − $0.10 · ΔE<sub>stored</sub>
            </div>
            <p style="color:var(--text-muted); font-size:12.5px;">
              <b>Subject to:</b>
            </p>
            <ul style="padding-left:18px; color:var(--text-muted); font-size:12px; margin-top:4px;">
              <li>AC bus balance: <i>Gen + Discharge + Import = Demand + Charge + Export + Curtail + Unmet</i></li>
              <li>State of Charge bounds: <i>${UI.format(D.K.Emin, 0)} kWh ≤ E<sub>h</sub> ≤ ${UI.format(D.K.Emax, 0)} kWh</i></li>
              <li>Inverter throughput: <i>|Power<sub>h</sub>| ≤ ${P.pw} kW</i></li>
              <li>Grid interconnection ceiling: <i>Import<sub>h</sub> ≤ ${P.imp} kW</i></li>
            </ul>
          </div>
        `, 'Exact discrete DP Bellman solver')}

        ${UI.card('Baseline vs Optimized Dispatch Comparison', `
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Financial & Energy Metric</th>
                  <th class="align-right">Baseline Strategy</th>
                  <th class="align-right">Optimized Schedule</th>
                  <th class="align-center">Variance</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>Net Daily Cost ($)</b></td>
                  <td class="align-right">$${UI.format(bTot.net, 2)}</td>
                  <td class="align-right" style="color:var(--emerald); font-weight:700;">$${UI.format(oTot.net, 2)}</td>
                  <td class="align-center"><span class="badge badge-emerald">-$${UI.format(bTot.net - oTot.net, 2)}</span></td>
                </tr>
                <tr>
                  <td>Import Electricity Cost ($)</td>
                  <td class="align-right">$${UI.format(bTot.ic, 2)}</td>
                  <td class="align-right">$${UI.format(oTot.ic, 2)}</td>
                  <td class="align-center">-$${UI.format(bTot.ic - oTot.ic, 2)}</td>
                </tr>
                <tr>
                  <td>Export Feed-in Revenue ($)</td>
                  <td class="align-right">$${UI.format(bTot.er, 2)}</td>
                  <td class="align-right">$${UI.format(oTot.er, 2)}</td>
                  <td class="align-center">+$${UI.format(oTot.er - bTot.er, 2)}</td>
                </tr>
                <tr>
                  <td>Battery Degradation Cost ($)</td>
                  <td class="align-right">$${UI.format(bTot.dg, 2)}</td>
                  <td class="align-right">$${UI.format(oTot.dg, 2)}</td>
                  <td class="align-center">-$${UI.format(bTot.dg - oTot.dg, 2)}</td>
                </tr>
                <tr>
                  <td>Grid Energy Imported (kWh)</td>
                  <td class="align-right">${UI.format(bTot.imp, 0)} kWh</td>
                  <td class="align-right">${UI.format(oTot.imp, 0)} kWh</td>
                  <td class="align-center">-${UI.format(bTot.imp - oTot.imp, 0)} kWh</td>
                </tr>
                <tr>
                  <td>Carbon Emissions (kg CO₂)</td>
                  <td class="align-right">${UI.format(bTot.em, 0)} kg</td>
                  <td class="align-right">${UI.format(oTot.em, 0)} kg</td>
                  <td class="align-center">-${UI.format(bTot.em - oTot.em, 0)} kg</td>
                </tr>
              </tbody>
            </table>
          </div>
        `, 'Reactive self-consumption vs day-ahead DP solver')}
      </div>

      <!-- Constraint Diagnostics & Chart -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('Physics Constraint Verification & Diagnostics', `
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Physical Constraint</th>
                  <th class="align-right">Observed Value</th>
                  <th class="align-center">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Energy Balance Residual (1st Law)</td>
                  <td class="align-right">${oTot.res.toExponential(2)} kW</td>
                  <td class="align-center">${okBadge(oTot.res < 1e-6)}</td>
                </tr>
                <tr>
                  <td>SOC Range [${UI.format(D.K.Emin, 0)}, ${UI.format(D.K.Emax, 0)}] kWh</td>
                  <td class="align-right">${UI.format(oTot.minE, 1)} – ${UI.format(oTot.maxE, 1)} kWh</td>
                  <td class="align-center">${okBadge(oTot.minE >= D.K.Emin - 1e-6 && oTot.maxE <= D.K.Emax + 1e-6)}</td>
                </tr>
                <tr>
                  <td>Inverter Throughput ≤ ${P.pw} kW</td>
                  <td class="align-right">${UI.format(oTot.maxP, 1)} kW max</td>
                  <td class="align-center">${okBadge(oTot.maxP <= P.pw + 1e-6)}</td>
                </tr>
                <tr>
                  <td>Unserved Demand Shedding</td>
                  <td class="align-right">${UI.format(oTot.un, 1)} kWh</td>
                  <td class="align-center">${oTot.un > 0.5 ? '<span class="badge badge-rose">UNMET HOURS</span>' : okBadge(true)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        `, 'Continuous telemetry validation of physical bounds')}

        ${UI.card('Grid Import (kW) vs TOU Tariff Rate ($/MWh)', importChart, 'Battery displaces imports during high tariff periods (17:00-22:00)')}
      </div>

      <!-- 24-Hour Schedule Table -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Hourly Dispatch Schedule (Optimized)</div>
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.Views.OptimizerView.copyCsv()">
            <span>📋 Copy CSV</span>
          </button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Hour</th>
                <th class="align-right">Gen (kW)</th>
                <th class="align-right">Demand (kW)</th>
                <th class="align-right">Charge (kW)</th>
                <th class="align-right">Discharge (kW)</th>
                <th class="align-right">Import (kW)</th>
                <th class="align-right">Export (kW)</th>
                <th class="align-right">Curtail (kW)</th>
                <th class="align-right">Unmet (kW)</th>
                <th class="align-right">Battery SOC (kWh)</th>
              </tr>
            </thead>
            <tbody>
              ${R.map(r => `
                <tr>
                  <td><b>${String(r.h).padStart(2, '0')}:00</b></td>
                  <td class="align-right">${UI.format(r.g, 1)}</td>
                  <td class="align-right">${UI.format(r.d, 1)}</td>
                  <td class="align-right" style="color:${r.c > 0 ? 'var(--emerald)' : 'inherit'}">${UI.format(r.c, 1)}</td>
                  <td class="align-right" style="color:${r.dc > 0 ? 'var(--cyan)' : 'inherit'}">${UI.format(r.dc, 1)}</td>
                  <td class="align-right">${UI.format(r.imp, 1)}</td>
                  <td class="align-right">${UI.format(r.exp, 1)}</td>
                  <td class="align-right">${UI.format(r.cu, 1)}</td>
                  <td class="align-right" style="color:${r.un > 0 ? 'var(--rose)' : 'inherit'}">${UI.format(r.un, 1)}</td>
                  <td class="align-right"><b>${UI.format(r.E, 1)}</b></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  exports.copyCsv = function() {
    const App = window.RenewAI.App;
    if (!App || !App.state || !App.state.D) return;
    const R = App.state.D.o.records;
    const csv = 'hour,gen_kW,demand_kW,charge_kW,discharge_kW,import_kW,export_kW,curtail_kW,unmet_kW,soc_kWh\n' +
      R.map(r => [r.h, r.g, r.d, r.c, r.dc, r.imp, r.exp, r.cu, r.un, r.E].map(v => (+v).toFixed(2)).join(',')).join('\n');
    UI.copyToClipboard(csv, '24-hour optimized schedule CSV copied to clipboard!');
  };

})(window.RenewAI.Views.OptimizerView = {});
