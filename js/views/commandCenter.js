/**
 * RenewAI View: Energy Command Center
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;
  const Dataset = window.RenewAI.Dataset;

  exports.render = function(state) {
    const { D, P, alerts } = state;
    const { o, b } = D;
    const t = o.totals;
    const bTot = b.totals;
    const R = o.records;
    const activeAlerts = alerts.filter(x => !state.acknowledgedAlerts.has(x.id));

    // Dynamic Recommendations
    const recs = [];
    const surplusHours = R.filter(r => r.c > 1 && r.g > r.d);
    const peakDischargeHours = R.filter(r => r.dc > 1 && Dataset.TAR[r.h] >= 0.30);

    if (surplusHours.length) {
      const storedTotal = surplusHours.reduce((sum, r) => sum + r.c, 0);
      recs.push({
        title: 'Charge Battery During Midday Solar Surplus',
        data: `Hours ${surplusHours.map(r => r.h + ':00').join(', ')}: ${UI.format(storedTotal, 0)} kWh drawn to BESS (${UI.format(storedTotal * D.K.ec, 0)} kWh net stored after 95% efficiency).`,
        impact: `Avoids low feed-in curtailment or export at $${Dataset.EXP}/kWh (currently curtailed: ${UI.format(t.cu, 0)} kWh).`,
        limits: 'Physical inverter rating and cell charging temperature monitored by SCADA.'
      });
    }

    if (peakDischargeHours.length) {
      const dischargedTotal = peakDischargeHours.reduce((sum, r) => sum + r.dc, 0);
      const costAvoided = peakDischargeHours.reduce((sum, r) => sum + r.dc * Dataset.TAR[r.h], 0);
      recs.push({
        title: 'Discharge Battery During Evening Peak Tariff Window',
        data: `Hours ${peakDischargeHours.map(r => r.h + ':00').join(', ')}: ${UI.format(dischargedTotal, 0)} kWh discharged at $0.30/kWh peak.`,
        impact: `Displaces ~$${UI.format(costAvoided, 2)} of high-tariff grid imports before degradation credit.`,
        limits: 'Discharge halts when SOC hits 10% reserve margin to preserve battery cycle life.'
      });
    }

    const costDiff = bTot.net - t.net;
    const costPct = bTot.net !== 0 ? (costDiff / Math.abs(bTot.net)) * 100 : 0;
    recs.push({
      title: 'Dynamic Programming Optimization vs Baseline Strategy',
      data: `Optimized net daily cost: $${UI.format(t.net, 2)} vs reactive baseline: $${UI.format(bTot.net, 2)}. Grid imports: ${UI.format(t.imp, 0)} kWh vs ${UI.format(bTot.imp, 0)} kWh.`,
      impact: `Net daily savings: $${UI.format(costDiff, 2)} (${UI.format(costPct, 1)}% improvement).`,
      limits: 'Baseline represents reactive self-consumption (no day-ahead tariff or weather foresight).'
    });

    if (t.un > 0.5) {
      recs.push({
        title: 'Grid Constraint Violation: Unmet Demand Shedding',
        data: `${UI.format(t.un, 1)} kWh unserved demand in hours: ${R.filter(r => r.un > 0.5).map(r => r.h + ':00').join(', ')}.`,
        impact: `Critical load penalty applied at VOLL rate ($${Dataset.VOLL}/kWh).`,
        limits: 'Battery capacity and grid import ceiling reached max throughput.'
      });
    }

    // Chart 1: 24h Generation vs Demand
    const genDemandChart = Charts.renderTimeSeries([
      { n: 'Solar PV Forecast', v: D.sF, c: '#f59e0b', f: 1 },
      { n: 'Wind Power Forecast', v: D.wF, c: '#06b6d4', f: 1 },
      { n: 'Facility Demand', v: D.dem, c: '#64748b', d: 1 }
    ], { label: '24h Generation vs Demand', unit: ' kW' });

    // Chart 2: Battery Inverter Dispatch (+ Charge / - Discharge)
    const dispatchChart = Charts.renderTimeSeries([
      { n: 'Inverter Dispatch (+Charge / -Discharge)', bar: 1, v: R.map(r => r.c - r.dc), c: '#10b981' }
    ], { label: 'Battery Inverter Dispatch', height: 160, unit: ' kW' });

    // Chart 3: Battery State of Charge (kWh)
    const socChart = Charts.renderTimeSeries([
      { n: 'State of Charge (kWh)', v: R.map(r => r.E), c: '#0284c7', f: 1 },
      { n: 'Min SOC Reserve (10%)', v: R.map(() => D.K.Emin), c: '#ef4444', d: 1 },
      { n: 'Max SOC Ceiling (95%)', v: R.map(() => D.K.Emax), c: '#f59e0b', d: 1 }
    ], { label: 'Battery State of Charge', min: 0, height: 160, unit: ' kWh' });

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Energy Command Center
            ${UI.badge('Live Telemetry · 60 Hz Synchronized', 'emerald')}
            ${UI.badge('Model: ' + state.activeModel.toUpperCase(), 'cyan')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Facility supervisory control and data acquisition (SCADA) · Day: ${Dataset.getDayLabel(P.day)}
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.navigate('provenance')">
            <span>🔗 Data Provenance</span>
          </button>
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.navigate('backend')">
            <span>⚙️ Backend API</span>
          </button>
        </div>
      </div>

      <!-- KPI Overview Grid -->
      <div class="grid grid-cols-4 gap-md">
        ${UI.kpi('Solar Generation', UI.format(D.sF.reduce((a, b) => a + b, 0), 0) + ' kWh', `Peak: ${UI.format(Math.max(...D.sF), 0)} kW · ${P.sol} kW DC`, 'kpi-warn', UI.badge('PV Array', 'amber'))}
        ${UI.kpi('Wind Generation', UI.format(D.wF.reduce((a, b) => a + b, 0), 0) + ' kWh', `Peak: ${UI.format(Math.max(...D.wF), 0)} kW · ${P.wind} kW rated`, 'kpi-info', UI.badge('Turbine', 'cyan'))}
        ${UI.kpi('Facility Demand', UI.format(t.d, 0) + ' kWh', `Peak: ${UI.format(Math.max(...D.dem), 0)} kW load`, '', UI.badge('Load Profile', 'subtle'))}
        ${UI.kpi('Optimized Net Cost', '$' + UI.format(t.net, 2), `Baseline: $${UI.format(bTot.net, 2)} (${UI.format(costPct, 1)}% savings)`, t.net <= bTot.net ? 'kpi-good' : 'kpi-bad', UI.badge('DP Solver', 'emerald'))}
        ${UI.kpi('Renewable Utilization', UI.format(t.re * 100, 1) + '%', `Curtailed: ${UI.format(t.cu, 1)} kWh`, 'kpi-good')}
        ${UI.kpi('Grid Dependence', UI.format(t.dep * 100, 1) + '%', `Import: ${UI.format(t.imp, 0)} · Export: ${UI.format(t.exp, 0)} kWh`, 'kpi-info')}
        ${UI.kpi('Unmet Demand', UI.format(t.un, 1) + ' kWh', `Reliability: ${UI.format(t.rel * 100, 2)}%`, t.un > 0.5 ? 'kpi-bad' : 'kpi-good')}
        ${UI.kpi('Emissions Factor', UI.format(t.em, 0) + ' kg CO₂', '0.70 kg/kWh marginal EPA eGRID', 'kpi-info')}
      </div>

      <!-- Charts Grid -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('24-Hour Generation vs Demand (kW)', genDemandChart, 'Solar, wind, and facility active power')}
        ${UI.card('Battery Energy Storage System (BESS)', dispatchChart + '<div style="margin-top:14px;"></div>' + socChart, 'Hourly Inverter Dispatch & State-of-Charge Profile')}
      </div>

      <!-- Smart Recommendations Card -->
      <div class="mt-md">
        ${UI.card('Dispatch Recommendations & Strategy Diagnostics', `
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${recs.map(r => `
              <div class="recommendation-item">
                <b>${r.title}</b>
                <small><b>Telemetry Evidence:</b> ${r.data}</small>
                <small><b>Economic Impact:</b> ${r.impact}</small>
                <small style="color:var(--text-subtle);"><b>Operational Constraints:</b> ${r.limits}</small>
              </div>
            `).join('')}
          </div>
        `, 'Automated optimization insights derived from DP schedule')}
      </div>
    `;
  };

})(window.RenewAI.Views.CommandCenter = {});
