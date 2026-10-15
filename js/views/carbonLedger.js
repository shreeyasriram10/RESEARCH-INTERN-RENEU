/**
 * RenewAI View: Carbon-Credit Ledger & ESG Reporting
 * Automated tracking of monetized carbon credits earned through
 * optimized battery shifting and clean energy dispatch.
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;

  // ESG Data Models
  const ESG_FRAMEWORKS = [
    { name: 'TCFD', full: 'Task Force on Climate-related Financial Disclosures', status: 'Compliant', color: '#10b981' },
    { name: 'GRI 305', full: 'GRI Standard 305 — Emissions', status: 'Reporting', color: '#06b6d4' },
    { name: 'CDP Climate', full: 'Carbon Disclosure Project', status: 'A- Rating', color: '#8b5cf6' },
    { name: 'ISO 14064', full: 'Greenhouse Gas Accounting', status: 'Certified', color: '#f59e0b' },
    { name: 'SEC Climate', full: 'SEC Climate Disclosure Rule', status: 'Prepared', color: '#6366f1' },
    { name: 'SBTi Net-Zero', full: 'Science Based Targets Initiative', status: 'Committed', color: '#ec4899' }
  ];

  const CARBON_SOURCES = [
    {
      id: 'battery_shift',
      name: 'BESS Temporal Shifting',
      mechanism: 'Arbitrage stored solar for peak-demand grid displacement',
      protocol: 'EPA eGRID Marginal Emission Factor',
      dailyKg: 284.6,
      yearlyTons: 103.9,
      creditPrice: 24.50,
      registry: 'American Carbon Registry',
      verifier: 'SCS Global Services',
      vintage: 2026,
      color: '#10b981'
    },
    {
      id: 'solar_dispatch',
      name: 'Solar PV Clean Dispatch',
      mechanism: 'Direct fossil fuel displacement by solar generation',
      protocol: 'Verra VM0038 Methodology',
      dailyKg: 401.2,
      yearlyTons: 146.4,
      creditPrice: 19.80,
      registry: 'Verra VCS',
      verifier: 'Bureau Veritas',
      vintage: 2026,
      color: '#f59e0b'
    },
    {
      id: 'wind_dispatch',
      name: 'Wind Turbine Clean Dispatch',
      mechanism: 'Fossil fuel displacement by ERCOT-adjacent wind generation',
      protocol: 'Gold Standard EE&RE Methodology',
      dailyKg: 311.8,
      yearlyTons: 113.8,
      vintage: 2026,
      creditPrice: 22.10,
      registry: 'Gold Standard',
      verifier: 'DNV',
      color: '#06b6d4'
    },
    {
      id: 'demand_response',
      name: 'Demand Response Avoided Load',
      mechanism: 'Prevented peak fossil dispatch via VPP DR curtailment',
      protocol: 'CAISO RDRR Protocol',
      dailyKg: 89.3,
      yearlyTons: 32.6,
      creditPrice: 14.20,
      registry: 'Climate Action Reserve',
      verifier: 'SCS Global',
      vintage: 2026,
      color: '#8b5cf6'
    }
  ];

  // Monthly ledger data (12 months)
  const MONTHLY_LEDGER = [
    { month: 'Jan', tons: 30.2, revenue: 680, verified: true },
    { month: 'Feb', tons: 27.8, revenue: 625, verified: true },
    { month: 'Mar', tons: 34.1, revenue: 768, verified: true },
    { month: 'Apr', tons: 38.6, revenue: 869, verified: true },
    { month: 'May', tons: 44.2, revenue: 995, verified: true },
    { month: 'Jun', tons: 51.7, revenue: 1164, verified: true },
    { month: 'Jul', tons: 53.4, revenue: 1202, verified: true },
    { month: 'Aug', tons: 49.8, revenue: 1121, verified: true },
    { month: 'Sep', tons: 42.3, revenue: 952, verified: false },
    { month: 'Oct', tons: 36.1, revenue: 813, verified: false },
    { month: 'Nov', tons: 29.4, revenue: 662, verified: false },
    { month: 'Dec', tons: 28.9, revenue: 651, verified: false }
  ];

  const SCOPE_DATA = [
    { scope: 'Scope 1', label: 'Direct Emissions', value: 0.0, unit: 'tCO₂e', color: '#10b981', note: 'Zero on-site combustion sources' },
    { scope: 'Scope 2 (Market)', label: 'Grid Electricity (Market-Based)', value: 18.4, unit: 'tCO₂e', color: '#f59e0b', note: 'Residual mix after RECs' },
    { scope: 'Scope 2 (Location)', label: 'Grid Electricity (Location-Based)', value: 67.3, unit: 'tCO₂e', color: '#f59e0b', note: 'ERCOT marginal grid factor' },
    { scope: 'Scope 3', label: 'Value Chain Emissions', value: 124.7, unit: 'tCO₂e', color: '#94a3b8', note: 'Capital goods, upstream' }
  ];

  function renderMonthlyBarChart() {
    const W = 700, H = 160, L = 40, R = 10, T = 8, B = 22;
    const n = MONTHLY_LEDGER.length;
    const mx = Math.max(...MONTHLY_LEDGER.map(m => m.tons));
    const barW = Math.floor((W - L - R) / n) - 4;

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg">`;
    // gridlines
    [0, 20, 40, 60].forEach(v => {
      const y = T + (1 - v / 65) * (H - T - B);
      svg += `<line class="chart-gridline" x1="${L}" x2="${W-R}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
      svg += `<text class="chart-axis-text" x="${L-4}" y="${(y+3).toFixed(1)}" text-anchor="end">${v}</text>`;
    });

    MONTHLY_LEDGER.forEach((m, i) => {
      const x = L + i * ((W - L - R) / n) + 2;
      const barH = (m.tons / 65) * (H - T - B);
      const y = T + (H - T - B) - barH;
      const barColor = m.verified ? '#10b981' : '#94a3b8';
      svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="3" fill="${barColor}" opacity="${m.verified ? 1 : 0.6}"/>`;
      svg += `<text class="chart-axis-text" x="${(x + barW/2).toFixed(1)}" y="${H-5}" text-anchor="middle">${m.month}</text>`;
    });
    svg += '</svg>';
    return svg;
  }

  exports.render = function(state) {
    const totalYearlyTons = CARBON_SOURCES.reduce((a, s) => a + s.yearlyTons, 0);
    const totalYearlyRevenue = CARBON_SOURCES.reduce((a, s) => a + s.yearlyTons * s.creditPrice, 0);
    const verifiedMonths = MONTHLY_LEDGER.filter(m => m.verified).length;
    const verifiedTons = MONTHLY_LEDGER.filter(m => m.verified).reduce((a, m) => a + m.tons, 0);
    const ytdRevenue = MONTHLY_LEDGER.filter(m => m.verified).reduce((a, m) => a + m.revenue, 0);

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Carbon-Credit Ledger &amp; ESG Reporting
            ${UI.badge('Live Registry', 'emerald')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Automated monetization tracking of carbon avoidance credits across BESS shifting, solar dispatch, wind dispatch, and demand response
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-success btn-sm" onclick="RenewAI.UI.toast('ESG Report PDF export queued for generation')">
            📄 Export ESG Report
          </button>
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.UI.toast('Registry API sync initiated')">
            🔄 Sync Registry
          </button>
        </div>
      </div>

      <!-- TOP KPI ROW -->
      <div class="grid grid-cols-4 gap-md mb-md">
        <div class="kpi-card" style="border-left:4px solid var(--emerald);">
          <div class="kpi-label">Annual Carbon Offset <span class="badge badge-emerald" style="font-size:9px;">CERTIFIED</span></div>
          <div class="kpi-value kpi-good">${totalYearlyTons.toFixed(1)}</div>
          <div class="kpi-subtext">tCO₂e avoided / year</div>
        </div>
        <div class="kpi-card" style="border-left:4px solid var(--cyan);">
          <div class="kpi-label">Annual Credit Revenue</div>
          <div class="kpi-value kpi-info">$${UI.format(totalYearlyRevenue, 0)}</div>
          <div class="kpi-subtext">USD at market prices</div>
        </div>
        <div class="kpi-card" style="border-left:4px solid var(--amber);">
          <div class="kpi-label">Verified YTD Tons <span class="badge badge-amber" style="font-size:9px;">${verifiedMonths}/12 Mo</span></div>
          <div class="kpi-value">${verifiedTons.toFixed(1)}</div>
          <div class="kpi-subtext">tCO₂e third-party verified</div>
        </div>
        <div class="kpi-card" style="border-left:4px solid var(--purple);">
          <div class="kpi-label">YTD Credit Revenue</div>
          <div class="kpi-value" style="color:var(--purple);">$${UI.format(ytdRevenue, 0)}</div>
          <div class="kpi-subtext">USD ledger receipts</div>
        </div>
      </div>

      <!-- Monthly Bar Chart + ESG Frameworks -->
      <div class="grid grid-cols-2 gap-md mb-md">
        ${UI.card('Monthly Carbon Credit Issuance (tCO₂e)', `
          <div class="chart-container" style="overflow-x:auto;">
            ${renderMonthlyBarChart()}
          </div>
          <div class="chart-legend mt-sm">
            <div class="chart-legend-item"><span class="chart-legend-color" style="background:#10b981"></span><span>Third-Party Verified</span></div>
            <div class="chart-legend-item"><span class="chart-legend-color" style="background:#94a3b8; opacity:0.6"></span><span>Pending Verification</span></div>
          </div>
          <div class="table-wrapper mt-md">
            <table>
              <thead>
                <tr>
                  <th>Month</th><th class="align-right">tCO₂e</th><th class="align-right">Revenue</th><th class="align-center">Status</th>
                </tr>
              </thead>
              <tbody>
                ${MONTHLY_LEDGER.map(m => `
                  <tr>
                    <td>${m.month} 2026</td>
                    <td class="align-right">${m.tons.toFixed(1)} t</td>
                    <td class="align-right">$${m.revenue.toLocaleString()}</td>
                    <td class="align-center">
                      <span class="badge ${m.verified ? 'badge-emerald' : 'badge-subtle'}">
                        ${m.verified ? '✓ Verified' : '⏳ Pending'}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `, 'Registry: Multi-protocol issuance across ACR, Verra VCS, Gold Standard')}

        <!-- ESG Framework Compliance -->
        <div>
          ${UI.card('ESG Framework Compliance Status', `
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px;">
              ${ESG_FRAMEWORKS.map(fw => `
                <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:var(--bg-card-subtle); border-radius:var(--radius-md); border:1px solid var(--border-app);">
                  <div>
                    <div style="font-weight:700; font-size:13px; color:var(--text-main);">${fw.name}</div>
                    <div style="font-size:11px; color:var(--text-muted);">${fw.full}</div>
                  </div>
                  <span class="badge" style="background:${fw.color}22; color:${fw.color}; border:1px solid ${fw.color}44; white-space:nowrap;">
                    ${fw.status}
                  </span>
                </div>
              `).join('')}
            </div>
          `, 'Automated compliance tracking across 6 global ESG frameworks')}

          <!-- Scope Emissions Summary -->
          ${UI.card('GHG Scope Emissions Summary', `
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${SCOPE_DATA.map(s => `
                <div style="padding:10px; background:var(--bg-card-subtle); border-radius:var(--radius-md); border-left:3px solid ${s.color};">
                  <div class="flex-between">
                    <div>
                      <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">${s.scope}</div>
                      <div style="font-size:13px; font-weight:600; color:var(--text-main);">${s.label}</div>
                    </div>
                    <div style="text-align:right;">
                      <div style="font-family:var(--font-mono); font-size:16px; font-weight:800; color:${s.color};">${s.value}</div>
                      <div style="font-size:11px; color:var(--text-muted);">${s.unit}/year</div>
                    </div>
                  </div>
                  <div style="font-size:11px; color:var(--text-muted); margin-top:4px;">${s.note}</div>
                </div>
              `).join('')}
            </div>
          `, 'GRI 305 · ISO 14064 · TCFD aligned reporting')}
        </div>
      </div>

      <!-- Carbon Source Detail Table -->
      ${UI.card('Carbon Credit Source Attribution Ledger', `
        <div class="table-wrapper">
          <table style="min-width:800px;">
            <thead>
              <tr>
                <th>Credit Source</th>
                <th>Protocol / Methodology</th>
                <th>Registry</th>
                <th>Verifier</th>
                <th class="align-right">Daily kg CO₂</th>
                <th class="align-right">Annual tCO₂e</th>
                <th class="align-right">Price $/t</th>
                <th class="align-right">Annual Revenue</th>
                <th class="align-center">Vintage</th>
              </tr>
            </thead>
            <tbody>
              ${CARBON_SOURCES.map(src => `
                <tr>
                  <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <div style="width:10px; height:10px; border-radius:50%; background:${src.color}; flex-shrink:0;"></div>
                      <div>
                        <div style="font-weight:700;">${src.name}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${src.mechanism}</div>
                      </div>
                    </div>
                  </td>
                  <td><span style="font-size:11.5px; color:var(--text-muted);">${src.protocol}</span></td>
                  <td><span class="badge badge-subtle">${src.registry}</span></td>
                  <td><span style="font-size:12px;">${src.verifier}</span></td>
                  <td class="align-right">${src.dailyKg.toFixed(1)} kg</td>
                  <td class="align-right"><b>${src.yearlyTons.toFixed(1)} t</b></td>
                  <td class="align-right">$${src.creditPrice.toFixed(2)}</td>
                  <td class="align-right kpi-good"><b>$${UI.format(src.yearlyTons * src.creditPrice, 0)}</b></td>
                  <td class="align-center">${src.vintage}</td>
                </tr>
              `).join('')}
              <tr style="background:var(--bg-card-subtle); font-weight:700;">
                <td colspan="4"><b>TOTAL PORTFOLIO</b></td>
                <td class="align-right">${CARBON_SOURCES.reduce((a, s) => a + s.dailyKg, 0).toFixed(1)} kg</td>
                <td class="align-right">${totalYearlyTons.toFixed(1)} t</td>
                <td class="align-right">—</td>
                <td class="align-right kpi-good"><b>$${UI.format(totalYearlyRevenue, 0)}</b></td>
                <td class="align-center">2026</td>
              </tr>
            </tbody>
          </table>
        </div>
      `, 'Full attribution ledger — auditable chain of custody across all carbon registries')}
    `;
  };

})(window.RenewAI.Views.CarbonLedger = {});
