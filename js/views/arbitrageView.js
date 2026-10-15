/**
 * RenewAI View: Wholesale Electricity Market & Economic Arbitrage Engine
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;
  const Dataset = window.RenewAI.Dataset;
  const ArbitrageEngine = window.RenewAI.ArbitrageEngine;
  const BatteryDegradation = window.RenewAI.BatteryDegradation;

  exports.render = function(state) {
    const { D, P } = state;
    const records = D.o.records;
    const market = ArbitrageEngine.generateMarketPrices(P.day, Dataset.TAR);
    const health = BatteryDegradation.analyzeHealth(records, D.K);
    const arb = ArbitrageEngine.evaluateArbitrage(records, market, health.dailyDegradationCostUsd);

    // Chart: DAM vs RTM Wholesale Price Signals ($/MWh)
    const priceChart = Charts.renderTimeSeries([
      { n: 'Day-Ahead Market (DAM) $/kWh', v: arb.damPrices, c: '#0284c7' },
      { n: 'Real-Time Market (RTM) $/kWh', v: arb.rtmPrices, c: '#f59e0b', d: 1 },
      { n: 'Congestion Shadow Price ($/kWh)', v: market.congestionLmp, c: '#ef4444', f: 1 }
    ], { label: 'Wholesale DAM vs RTM Price Signals', height: 210, unit: ' $' });

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Economic Arbitrage &amp; Market Engine
            ${UI.badge('Wholesale LMP Signals', 'emerald')}
            ${UI.badge('Payback: ' + arb.paybackYears + ' Yrs', 'cyan')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Day-Ahead (DAM) vs Real-Time (RTM) Locational Marginal Pricing arbitrage, ancillary services, and revenue stacking
          </p>
        </div>
      </div>

      <!-- Financial Arbitrage KPI Overview -->
      <div class="grid grid-cols-4 gap-md">
        ${UI.kpi('Net Arbitrage Profit', '+$' + UI.format(arb.netArbitrageProfitUsd, 2) + ' / day', `Annual: $${UI.format(arb.annualNetProfitUsd)}/yr`, 'kpi-good', UI.badge('Net Margin', 'emerald'))}
        ${UI.kpi('Ancillary Services', '+$' + UI.format(arb.totalAncillaryRevenue, 2) + ' / day', `Reg Up/Down + Spinning Reserve`, 'kpi-info', UI.badge('Capacity Market', 'cyan'))}
        ${UI.kpi('Asset Degradation Wear', '-$' + UI.format(arb.batteryDegradationCostUsd, 2) + ' / day', `Offset from gross arbitrage`, 'kpi-warn', UI.badge('LFP Cost', 'amber'))}
        ${UI.kpi('Project Return (IRR)', arb.projectIrrPct + '% IRR', `Payback: ${arb.paybackYears} years on $84k Capex`, 'kpi-good', UI.badge('Project Finance', 'indigo'))}
      </div>

      <!-- Price Spread Chart & Revenue Waterfall -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('Day-Ahead (DAM) vs Real-Time (RTM) Wholesale Prices ($/kWh)', priceChart, 'Battery charges during low/negative midday prices and discharges during evening scarcity spikes')}

        ${UI.card('Revenue Stacking & Cash Flow Waterfall ($/day)', `
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Revenue / Expense Stream</th>
                  <th class="align-right">Daily Cash Flow ($)</th>
                  <th class="align-right">Annualized ($/yr)</th>
                  <th class="align-center">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>Gross Energy Arbitrage Spread</b></td>
                  <td class="align-right" style="color:var(--emerald); font-weight:700;">+$${UI.format(arb.grossEnergyArbitrageProfit, 2)}</td>
                  <td class="align-right">+$${UI.format(arb.grossEnergyArbitrageProfit * 365, 0)}</td>
                  <td class="align-center"><span class="badge badge-emerald">Realized</span></td>
                </tr>
                <tr>
                  <td>Frequency Regulation Up/Down Payment</td>
                  <td class="align-right" style="color:var(--cyan); font-weight:600;">+$${UI.format(arb.frequencyRegulationRevUsd, 2)}</td>
                  <td class="align-right">+$${UI.format(arb.frequencyRegulationRevUsd * 365, 0)}</td>
                  <td class="align-center"><span class="badge badge-cyan">Contracted</span></td>
                </tr>
                <tr>
                  <td>Spinning Reserve Capacity Availability</td>
                  <td class="align-right" style="color:var(--cyan); font-weight:600;">+$${UI.format(arb.spinningReserveRevUsd, 2)}</td>
                  <td class="align-right">+$${UI.format(arb.spinningReserveRevUsd * 365, 0)}</td>
                  <td class="align-center"><span class="badge badge-cyan">Contracted</span></td>
                </tr>
                <tr style="background:var(--bg-input);">
                  <td><b>Total Gross Revenue</b></td>
                  <td class="align-right"><b>+$${UI.format(arb.totalGrossRevenue, 2)}</b></td>
                  <td class="align-right"><b>+$${UI.format(arb.annualGrossRevenueUsd, 0)}</b></td>
                  <td class="align-center"><span class="badge badge-subtle">Gross</span></td>
                </tr>
                <tr>
                  <td>Electrochemical Battery Wear Deduction</td>
                  <td class="align-right" style="color:var(--rose); font-weight:700;">-$${UI.format(arb.batteryDegradationCostUsd, 2)}</td>
                  <td class="align-right">-$${UI.format(arb.batteryDegradationCostUsd * 365, 0)}</td>
                  <td class="align-center"><span class="badge badge-rose">Expense</span></td>
                </tr>
                <tr style="background:rgba(16, 185, 129, 0.08);">
                  <td><b>NET ECONOMIC ARBITRAGE MARGIN</b></td>
                  <td class="align-right" style="color:var(--emerald); font-size:15px; font-weight:800;">+$${UI.format(arb.netArbitrageProfitUsd, 2)}</td>
                  <td class="align-right" style="color:var(--emerald); font-size:15px; font-weight:800;">+$${UI.format(arb.annualNetProfitUsd, 0)}</td>
                  <td class="align-center"><span class="badge badge-emerald">PROFIT</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        `, 'Stacked value across wholesale energy, ancillary services, and asset depreciation')}
      </div>

      <!-- Market Mechanisms Explainer Card -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Wholesale Market Arbitrage Mechanics (CAISO / ERCOT / PJM Models)</div>
        </div>
        <div class="grid grid-cols-3 gap-md">
          <div style="background:var(--bg-card-subtle); padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-app);">
            <h4 style="font-size:13.5px; font-weight:700; color:var(--text-main);">1. Day-Ahead vs Real-Time Spread</h4>
            <p style="font-size:12px; color:var(--text-muted); margin-top:4px; line-height:1.4;">
              RenewAI bids battery charge/discharge commitments into the Day-Ahead Market. When real-time price surges occur during sudden generator outages, the system dispatches extra storage to capture spot scarcity premiums.
            </p>
          </div>
          <div style="background:var(--bg-card-subtle); padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-app);">
            <h4 style="font-size:13.5px; font-weight:700; color:var(--text-main);">2. Duck Curve Solar Trough Arbitrage</h4>
            <p style="font-size:12px; color:var(--text-muted); margin-top:4px; line-height:1.4;">
              Between 11:00 and 14:00, massive solar overproduction drives wholesale energy prices toward near-zero ($0.02/kWh) or negative rates. The BESS charges at minimum cost, storing energy for the 18:00 peak.
            </p>
          </div>
          <div style="background:var(--bg-card-subtle); padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-app);">
            <h4 style="font-size:13.5px; font-weight:700; color:var(--text-main);">3. Ancillary Headroom Co-Optimization</h4>
            <p style="font-size:12px; color:var(--text-muted); margin-top:4px; line-height:1.4;">
              Inverter capacity that is not scheduled for physical energy discharge is bid into fast frequency regulation markets, unlocking $15-$25/MW-h of pure capacity revenue without requiring continuous throughput.
            </p>
          </div>
        </div>
      </div>
    `;
  };

})(window.RenewAI.Views.ArbitrageView = {});
