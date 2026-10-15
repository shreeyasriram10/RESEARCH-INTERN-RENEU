/**
 * RenewAI View: Battery Degradation & State of Charge (SoC) Health Analytics
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;
  const BatteryDegradation = window.RenewAI.BatteryDegradation;

  exports.render = function(state) {
    const { D, P } = state;
    const K = D.K;
    const records = D.o.records;
    const health = BatteryDegradation.analyzeHealth(records, K, 27.5);

    // Chart 1: 24h State of Charge Curve with Reserve Bounds
    const socChart = Charts.renderTimeSeries([
      { n: 'State of Charge (kWh)', v: records.map(r => r.E), c: '#0284c7', f: 1 },
      { n: 'Min SOC Floor (10%)', v: records.map(() => K.Emin), c: '#ef4444', d: 1 },
      { n: 'Max SOC Ceiling (95%)', v: records.map(() => K.Emax), c: '#f59e0b', d: 1 }
    ], { label: '24-Hour Battery SOC Trajectory', min: 0, unit: ' kWh' });

    // Chart 2: Depth of Discharge Wöhler Stress Curve
    const dodXValues = health.dodCurve.map(p => p.dodPct);
    const dodDamageVals = health.dodCurve.map(p => p.damageMult);

    const dodChartSvg = `
      <svg viewBox="0 0 640 180" class="chart-svg">
        ${[0, 1, 2, 3].map(k => `
          <line class="chart-gridline" x1="42" x2="620" y1="${30 + k * 35}" y2="${30 + k * 35}"/>
          <text class="chart-axis-text" x="36" y="${34 + k * 35}" text-anchor="end">${(3.0 - k * 0.8).toFixed(1)}x</text>
        `).join('')}
        ${dodXValues.map((d, i) => `
          <text class="chart-axis-text" x="${55 + i * 56}" y="165" text-anchor="middle">${d}%</text>
        `).join('')}
        <path d="${dodDamageVals.map((v, i) => `${i ? 'L' : 'M'}${55 + i * 56} ${135 - (v / 2.5) * 95}`).join(' ')}" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
      <div class="chart-legend">
        <div class="chart-legend-item"><span class="chart-legend-color" style="background:#ef4444"></span><span>Wöhler Exponential Damage Multiplier (DoD^1.85)</span></div>
      </div>
    `;

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Battery Degradation &amp; State of Charge (SoC) Engine
            ${UI.badge('LFP Chemistry Model', 'emerald')}
            ${UI.badge(health.sohPct + '% SoH', 'cyan')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Electrochemical capacity fade modeling, depth-of-discharge (DoD) stress curves, and remaining useful life (RUL)
          </p>
        </div>
      </div>

      <!-- Health KPI Overview Grid -->
      <div class="grid grid-cols-4 gap-md">
        ${UI.kpi('Battery State of Health', health.sohPct + '%', `Cumulative fade: ${health.cumulativeFadePct}%`, 'kpi-good', UI.badge('SoH Status', 'emerald'))}
        ${UI.kpi('Remaining Useful Life', health.estimatedRemainingYears + ' Years', `${UI.format(health.estimatedRemainingDays)} days until 80% SoH EOL`, 'kpi-info', UI.badge('RUL Estimator', 'cyan'))}
        ${UI.kpi('Daily Equivalent Cycles', health.dailyEfc + ' EFC', `Throughput: ${UI.format(health.totalThroughputKwh, 0)} kWh`, '', UI.badge('Cycle Wear', 'subtle'))}
        ${UI.kpi('Daily Degradation Cost', '$' + UI.format(health.dailyDegradationCostUsd, 2), `Asset fade wear per day`, 'kpi-warn', UI.badge('Financial Wear', 'amber'))}
      </div>

      <!-- Charts Grid -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('24-Hour Battery State of Charge & Reserve Envelope (kWh)', socChart, 'Enforcing 10% reserve margin and 95% ceiling prevents high-stress cell expansion')}
        ${UI.card('Depth of Discharge (DoD) Damage Multiplier Curve', dodChartSvg, 'Non-linear mechanical stress: 90% DoD causes 2.4x more lattice fatigue than 50% DoD')}
      </div>

      <!-- Degradation Physics & Parameters Diagnostics Table -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('Electrochemical Cell Specifications & Longevity Constants', `
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Cell Aging Parameter</th>
                  <th class="align-right">Calibrated Value</th>
                  <th>Engineering Rationale</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>Battery Chemistry</b></td>
                  <td class="align-right">LiFePO₄ (LFP)</td>
                  <td>High thermal stability, zero cobalt, low fire propagation risk.</td>
                </tr>
                <tr>
                  <td><b>Rated Cycle Life</b></td>
                  <td class="align-right">4,500 Cycles</td>
                  <td>Tested at 80% DoD, 1C charge/discharge rate at 25°C.</td>
                </tr>
                <tr>
                  <td><b>Nominal Asset Capacity</b></td>
                  <td class="align-right">${K.cap} kWh</td>
                  <td>Current active usable capacity: ${UI.format(K.cap * (health.sohPct / 100), 0)} kWh.</td>
                </tr>
                <tr>
                  <td><b>Cell Junction Temperature</b></td>
                  <td class="align-right">${health.operatingTempC} °C</td>
                  <td>Monitored via battery thermal management system (BTMS).</td>
                </tr>
                <tr>
                  <td><b>Capital Replacement Cost</b></td>
                  <td class="align-right">$140 / kWh</td>
                  <td>Benchmark utility-scale BESS replacement cost ($${UI.format(K.cap * 140, 0)} total).</td>
                </tr>
              </tbody>
            </table>
          </div>
        `, 'NREL BLAST & empirical cycle life calibration')}

        ${UI.card('Operational Mitigation Guidelines to Extend Battery Life', `
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div class="recommendation-item">
              <b>1. Enforce 10% Minimum Reserve SoC Floor</b>
              <small>Prevents copper dendrite growth caused by deep cell discharge below 2.5V per cell.</small>
            </div>
            <div class="recommendation-item">
              <b>2. Avoid Resting at 100% SoC Under Elevated Temperatures</b>
              <small>Calendar aging accelerates exponentially above 30°C when cells are held at full saturation voltage.</small>
            </div>
            <div class="recommendation-item">
              <b>3. Inverter Ramp Rate Smoothing</b>
              <small>Limits rapid thermal cycling and localized hot spots across the battery pack strings.</small>
            </div>
          </div>
        `, 'Automated optimizer constraints protecting cell warranty')}
      </div>
    `;
  };

})(window.RenewAI.Views.BatteryView = {});
