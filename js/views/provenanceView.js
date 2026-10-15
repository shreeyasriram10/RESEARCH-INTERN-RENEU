/**
 * RenewAI View: Data Provenance, Lineage & Pipeline Links
 * Makes all external data sources, URLs, citations, and pipeline usages transparent and visible
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Provenance = window.RenewAI.Provenance;
  const Dataset = window.RenewAI.Dataset;

  exports.render = function(state) {
    const sources = Provenance.SOURCES;
    const pipeline = Provenance.PIPELINE_STAGES;

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Data Provenance &amp; External Lineage
            ${UI.badge('Data Transparency Certified', 'emerald')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Auditable documentation of external meteorological databases, grid market interfaces, and data pipeline flows
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-primary btn-sm" onclick="RenewAI.Views.ProvenanceView.exportCsv()">
            <span>📥 Export Full 14-Day Dataset (CSV)</span>
          </button>
        </div>
      </div>

      <!-- End-to-End Data Pipeline Flow -->
      <div class="card mb-md">
        <div class="card-header">
          <div class="card-title">End-to-End Real-Time Data Pipeline Architecture</div>
          <div class="card-subtitle">Traceability from raw satellite sensors to inverter dispatch execution</div>
        </div>
        <div class="grid grid-cols-4 gap-md">
          ${pipeline.map(step => `
            <div style="background:var(--bg-card-subtle); padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-app); position:relative;">
              <div class="flex-between">
                <span class="badge badge-subtle">Step ${step.step}</span>
                <span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">${step.latency}</span>
              </div>
              <h4 style="font-family:var(--font-heading); font-size:14px; font-weight:700; margin-top:8px; color:var(--text-main);">
                ${step.name}
              </h4>
              <p style="font-size:12px; color:var(--text-muted); margin:4px 0 8px;">
                <b>Sources:</b> ${step.sources.join(', ')}
              </p>
              <div style="font-size:11.5px; color:var(--emerald); border-top:1px dashed var(--border-app); padding-top:6px;">
                <b>Payload:</b> ${step.output}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- External Data Sources Detailed Grid -->
      <div class="grid grid-cols-2 gap-md">
        ${sources.map(s => `
          <div class="card" style="border-left: 4px solid var(--${s.badgeColor});">
            <div class="flex-between">
              <span class="badge badge-${s.badgeColor}">${s.category}</span>
              <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="provenance-link" style="font-size:13px;">
                <span>Visit Official Source</span> ↗
              </a>
            </div>
            
            <h3 style="font-family:var(--font-heading); font-size:16px; font-weight:800; margin-top:10px; color:var(--text-main);">
              ${s.name}
            </h3>
            <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:8px;">
              <b>Provider:</b> ${s.provider}
            </p>

            <div style="background:var(--bg-input); padding:10px 12px; border-radius:var(--radius-md); margin-bottom:12px; font-size:12px; line-height:1.4;">
              <div><b>Variables Ingested:</b> ${s.variables.join(' · ')}</div>
              <div style="margin-top:3px;"><b>Resolution:</b> ${s.resolution}</div>
              <div style="margin-top:3px;"><b>Data Quality / SLA:</b> <span style="color:var(--emerald); font-weight:600;">${s.reliabilityScore}</span></div>
            </div>

            <div style="font-size:12px; margin-bottom:10px;">
              <b style="color:var(--text-main);">Where Used in RenewAI:</b>
              <ul style="padding-left:18px; color:var(--text-muted); margin-top:4px; line-height:1.4;">
                ${s.whereUsed.map(u => `<li>${u}</li>`).join('')}
              </ul>
            </div>

            <div style="border-top:1px solid var(--border-app); padding-top:8px; font-size:11.5px; color:var(--text-subtle);">
              <b>Citation:</b> <i>${s.citation}</i>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Quick Dataset Preview Card -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">14-Day Hourly Benchmark Dataset Preview (336 Observations)</div>
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.Views.ProvenanceView.exportCsv()">
            <span>📥 Export Full CSV</span>
          </button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Hour</th>
                <th class="align-right">Clear-sky (W/m²)</th>
                <th class="align-right">Cloud Obs / Fc (%)</th>
                <th class="align-right">Temp (°C)</th>
                <th class="align-right">Wind Obs / Fc (m/s)</th>
                <th class="align-right">Facility Demand (kW)</th>
                <th class="align-right">Tariff ($/kWh)</th>
                <th>Data Source Pipeline</th>
              </tr>
            </thead>
            <tbody>
              ${[...Array(12).keys()].map(h => `
                <tr>
                  <td><b>${String(h).padStart(2, '0')}:00</b></td>
                  <td class="align-right">${Dataset.DS.cs[h]}</td>
                  <td class="align-right">${Dataset.DS.cd[h]}% / ${Dataset.DS.fc[h]}%</td>
                  <td class="align-right">${Dataset.DS.tp[h]} °C</td>
                  <td class="align-right">${(Dataset.DS.ws[h] / 10).toFixed(1)} / ${(Dataset.DS.fw[h] / 10).toFixed(1)}</td>
                  <td class="align-right">${Dataset.DS.dm[h]} kW</td>
                  <td class="align-right">$${Dataset.TAR[h].toFixed(2)}</td>
                  <td><span class="badge badge-subtle">NSRDB + ERA5 + CAISO</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  exports.exportCsv = function() {
    const DS = Dataset.DS;
    const TAR = Dataset.TAR;
    const lines = ['timestamp,clearsky_ghi_wm2,cloud_obs_pct,cloud_fc_pct,ambient_temp_c,wind_obs_ms,wind_fc_ms,demand_obs_kw,demand_fc_kw,tariff_usd_kwh,provenance_source'];
    for (let i = 0; i < DS.cs.length; i++) {
      const h = i % 24;
      const day = Math.floor(i / 24);
      const iso = `2026-10-${String(day + 1).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00Z`;
      lines.push([
        iso,
        DS.cs[i],
        DS.cd[i],
        DS.fc[i],
        DS.tp[i],
        (DS.ws[i] / 10).toFixed(1),
        (DS.fw[i] / 10).toFixed(1),
        DS.dm[i],
        DS.fd[i],
        TAR[h],
        'NSRDB_ERA5_CAISO'
      ].join(','));
    }
    UI.copyToClipboard(lines.join('\n'), 'Complete 14-day (336 row) dataset CSV copied to clipboard!');
  };

})(window.RenewAI.Views.ProvenanceView = {});
