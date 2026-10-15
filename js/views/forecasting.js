/**
 * RenewAI View: Solar & Wind Probabilistic Weather Forecasting
 * Incorporates P10, P25, P50, P75, P90 quantile confidence intervals, CVaR risk, and regime classification
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;
  const Dataset = window.RenewAI.Dataset;
  const ProbabilisticWeather = window.RenewAI.ProbabilisticWeather;

  exports.render = function(state) {
    const { D, P } = state;
    const { ms, mw, md } = D;

    // 1. Weather Regime Classification
    const cloudAvg = D.sA.reduce((a, b) => a + b, 0) / 24;
    const windAvg = D.wAk.reduce((a, b) => a + b, 0) / 24;
    const tempAvg = 28.0;
    const regime = ProbabilisticWeather.classifyRegime(cloudAvg, windAvg, tempAvg);

    // 2. Full Probabilistic Quantile Fans (P10, P25, P50, P75, P90)
    const solarQuantiles = ProbabilisticWeather.computeQuantiles(D.sF, ms.rmse, P.sol, true);
    const windQuantiles = ProbabilisticWeather.computeQuantiles(D.wF, mw.rmse, P.wind, false);

    // 3. Tail-Risk Profiling (VaR / CVaR)
    const risk = ProbabilisticWeather.computeRiskMetrics(solarQuantiles, windQuantiles, D.dem);

    // Chart 1: Probabilistic Solar Fan Chart (P10 to P90)
    const solarChart = Charts.renderTimeSeries([
      { n: 'P10–P90 Outer Quantile Fan', v: solarQuantiles.p50, lo: solarQuantiles.p10, hi: solarQuantiles.p90, c: '#f59e0b' },
      { n: 'P25–P75 Inner Confidence Band', v: solarQuantiles.p50, lo: solarQuantiles.p25, hi: solarQuantiles.p75, c: '#d97706' },
      { n: 'P50 Expected Median Forecast', v: solarQuantiles.p50, c: '#f59e0b' },
      { n: 'Observed Telemetry', v: D.sA, c: '#0f172a', d: 1 },
      { n: 'Clear-Sky Physical Envelope', v: D.sC, c: '#94a3b8', d: 1 }
    ], { label: 'Solar Probabilistic Quantile Forecast', unit: ' kW' });

    // Chart 2: Probabilistic Wind Fan Chart (P10 to P90)
    const windChart = Charts.renderTimeSeries([
      { n: 'P10–P90 Outer Quantile Fan', v: windQuantiles.p50, lo: windQuantiles.p10, hi: windQuantiles.p90, c: '#06b6d4' },
      { n: 'P25–P75 Inner Confidence Band', v: windQuantiles.p50, lo: windQuantiles.p25, hi: windQuantiles.p75, c: '#0891b2' },
      { n: 'P50 Expected Median Forecast', v: windQuantiles.p50, c: '#06b6d4' },
      { n: 'Observed Telemetry', v: D.wAk, c: '#0f172a', d: 1 }
    ], { label: 'Wind Probabilistic Quantile Forecast', unit: ' kW' });

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Probabilistic Weather Uncertainty &amp; Forecasting
            <span class="badge badge-${regime.badgeColor}">Regime: ${regime.name}</span>
            ${UI.badge('Active Engine: ' + state.activeModel.toUpperCase(), 'cyan')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Heteroscedastic quantile regression fans (P10, P25, P50, P75, P90) · ${Dataset.getDayLabel(P.day)}
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-primary btn-sm" onclick="RenewAI.App.navigate('mlStudio')">
            <span>🧠 Open ML Model Studio</span>
          </button>
        </div>
      </div>

      <!-- Probabilistic Weather Risk KPIs -->
      <div class="grid grid-cols-4 gap-md">
        ${UI.kpi('Weather Regime', regime.name, `${regime.confidence} atmospheric confidence`, 'kpi-info', UI.badge('Met Regime', regime.badgeColor))}
        ${UI.kpi('90% Value-at-Risk (VaR)', risk.var90Kwh + ' kWh', `Worst 10% downside shortfall volume`, 'kpi-warn', UI.badge('Tail Risk', 'amber'))}
        ${UI.kpi('95% Conditional VaR', risk.cvar95Kwh + ' kWh', `Expected loss in worst 5% tail events`, 'kpi-bad', UI.badge('CVaR 95%', 'rose'))}
        ${UI.kpi('Forecast Skill vs Persist', '+' + UI.format(100 * (1 - ms.rmse / ms.pr), 0) + '%', `Solar: ${UI.format(ms.rmse, 1)} kW RMSE`, 'kpi-good', UI.badge('Skill Score', 'emerald'))}
      </div>

      <!-- Forecast Charts with Quantile Fans -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('Solar PV Power: Probabilistic Quantile Fans (kW)', solarChart, 'Shaded P10–P90 outer fan and P25–P75 inner confidence band')}
        ${UI.card('Wind Turbine Power: Probabilistic Quantile Fans (kW)', windChart, 'Aerodynamic Betz curve with stochastic turbulence variance')}
      </div>

      <!-- 13-Day Backtest Accuracy & Data Provenance -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('13-Day Historical Backtest Performance Metrics', `
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Target Variable</th>
                  <th class="align-right">MAE</th>
                  <th class="align-right">RMSE</th>
                  <th class="align-right">Persistence RMSE</th>
                  <th class="align-center">Forecast Skill</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>Solar Generation (kW)</b></td>
                  <td class="align-right">${UI.format(ms.mae, 1)} kW</td>
                  <td class="align-right">${UI.format(ms.rmse, 1)} kW</td>
                  <td class="align-right">${UI.format(ms.pr, 1)} kW</td>
                  <td class="align-center"><span class="badge ${ms.rmse < ms.pr ? 'badge-emerald' : 'badge-rose'}">+${UI.format(100 * (1 - ms.rmse / ms.pr), 0)}%</span></td>
                </tr>
                <tr>
                  <td><b>Wind Generation (kW)</b></td>
                  <td class="align-right">${UI.format(mw.mae, 1)} kW</td>
                  <td class="align-right">${UI.format(mw.rmse, 1)} kW</td>
                  <td class="align-right">${UI.format(mw.pr, 1)} kW</td>
                  <td class="align-center"><span class="badge ${mw.rmse < mw.pr ? 'badge-emerald' : 'badge-rose'}">+${UI.format(100 * (1 - mw.rmse / mw.pr), 0)}%</span></td>
                </tr>
                <tr>
                  <td><b>Facility Demand (kW)</b></td>
                  <td class="align-right">${UI.format(md.mae, 1)} kW</td>
                  <td class="align-right">${UI.format(md.rmse, 1)} kW</td>
                  <td class="align-right">${UI.format(md.pr, 1)} kW</td>
                  <td class="align-center"><span class="badge ${md.rmse < md.pr ? 'badge-emerald' : 'badge-rose'}">+${UI.format(100 * (1 - md.rmse / md.pr), 0)}%</span></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p style="font-size:12px; color:var(--text-muted); margin-top:10px;">
            <b>Quantile Interpretation:</b> P10 represents conservative generation (90% chance actual output will be higher), P50 represents the expected median, and P90 represents upper capacity potential.
          </p>
        `, 'Evaluated across 312 out-of-sample historical hours')}

        ${UI.card('Atmospheric Data Sources & Satellite Telemetry', `
          <div style="display:flex; flex-direction:column; gap:10px;">
            <div class="provenance-card">
              <div class="provenance-title">
                <span>Solar Radiation Service</span>
                <a href="https://nsrdb.nrel.gov/" target="_blank" class="provenance-link">NREL NSRDB ↗</a>
              </div>
              <div class="provenance-usage">
                Physical Solar Model (PSM v3) satellite Global Horizontal Irradiance (GHI). Nighttime values bounded at 0 W/m² with non-linear cloud extinction: <i>I = GHI<sub>cs</sub> · (1 − 0.75 · Cloud³)</i>.
              </div>
            </div>
            <div class="provenance-card">
              <div class="provenance-title">
                <span>Wind Atmospheric NWP</span>
                <a href="https://www.ecmwf.int/en/forecasts/dataset/ecmwf-reanalysis-v5" target="_blank" class="provenance-link">ECMWF ERA5 ↗</a>
              </div>
              <div class="provenance-usage">
                100m hub-height wind speed with aerodynamic cubic power mapping: 3 m/s cut-in, 12 m/s rated speed, 25 m/s storm protection shutdown.
              </div>
            </div>
          </div>
        `, 'Direct external dataset links and physical mapping')}
      </div>
    `;
  };

})(window.RenewAI.Views.Forecasting = {});
