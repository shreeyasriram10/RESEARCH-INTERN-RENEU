/**
 * RenewAI View: Virtual Power Plant (VPP) Fleet & DER Aggregation
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;
  const VppFleet = window.RenewAI.VppFleet;

  let activeDrEvent = null;

  exports.render = function(state) {
    const { D } = state;
    const fleet = VppFleet.getFleetOverview();
    const assets = VppFleet.DER_ASSETS;
    const dispatch = VppFleet.simulateFleetDispatch(D.sF, D.wF, D.dem);

    // Chart: Aggregated VPP Fleet Generation & Demand Response Buffer
    const fleetChart = Charts.renderTimeSeries([
      { n: 'Aggregated Fleet Generation (kW)', v: dispatch.aggregatedGen, c: '#0284c7', f: 1 },
      { n: 'VPP Storage Inverter Dispatch (kW)', bar: 1, v: dispatch.aggregatedStorageDischarge, c: '#10b981' },
      { n: 'Demand Response Flexibility Buffer (kW)', v: dispatch.aggregatedDemandResponseAvailable, c: '#f59e0b', d: 1 }
    ], { label: 'Aggregated VPP Fleet Dispatch & Buffer', height: 210, unit: ' kW' });

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Virtual Power Plant (VPP) Integration
            ${UI.badge('4 DER Assets Aggregated', 'emerald')}
            ${UI.badge('Fleet SoC: ' + fleet.fleetAvgSocPct + '%', 'cyan')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Coordinate distributed microgrids, rooftop solar, EV transit fleets, and commercial energy storage
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-primary" onclick="RenewAI.Views.VppView.triggerDr()">
            <span>⚡ Dispatch Demand Response (DR) Event</span>
          </button>
        </div>
      </div>

      <!-- VPP Aggregated Fleet Overview KPIs -->
      <div class="grid grid-cols-4 gap-md">
        ${UI.kpi('Aggregated Storage Capacity', fleet.totalStorageKwh + ' kWh', `${fleet.assetCount} Distributed Battery Sites`, 'kpi-info', UI.badge('Fleet BESS', 'cyan'))}
        ${UI.kpi('Total Renewable Capacity', fleet.totalRenewableKw + ' kW', `${fleet.totalSolarKw} kW Solar + ${fleet.totalWindKw} kW Wind`, 'kpi-warn', UI.badge('Fleet Gen', 'amber'))}
        ${UI.kpi('Fast Upward Flexibility', '+' + fleet.totalFlexibilityUpKw + ' kW', `Available for Grid Frequency Regulation`, 'kpi-good', UI.badge('Flexibility Up', 'emerald'))}
        ${UI.kpi('Fleet Average State of Charge', fleet.fleetAvgSocPct + '%', `Weighted across 1,550 kWh capacity`, '', UI.badge('Fleet Health', 'subtle'))}
      </div>

      <!-- Active Demand Response Event Banner if Triggered -->
      ${activeDrEvent ? `
        <div class="card mt-md" style="background: rgba(16, 185, 129, 0.08); border-color: rgba(16, 185, 129, 0.4);">
          <div class="flex-between">
            <div class="flex-row">
              <span class="status-dot"></span>
              <b style="color:var(--emerald); font-size:14px;">DEMAND RESPONSE EVENT ACTIVE: ${activeDrEvent.eventId}</b>
              <span style="font-size:12px; color:var(--text-muted);">Dispatched at ${activeDrEvent.timestamp}</span>
            </div>
            <span class="badge badge-emerald">Curtailment Target: -${activeDrEvent.targetReductionKw} kW Verified</span>
          </div>
          <div class="grid grid-cols-4 gap-md mt-sm" style="font-size:12px;">
            ${activeDrEvent.dispatchedAssets.map(a => `
              <div style="background:var(--bg-card); padding:8px 12px; border-radius:var(--radius-sm); border:1px solid var(--border-app);">
                <b>${a.name}:</b> <span style="color:var(--emerald); font-weight:700;">-${a.curtailmentContributionKw} kW</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Fleet Dispatch Chart -->
      <div class="mt-md">
        ${UI.card('Aggregated VPP Fleet 24-Hour Dispatch & Ancillary Buffer (kW)', fleetChart, 'Coordinated dispatch of all 4 DER assets flattening the regional transmission load curve')}
      </div>

      <!-- DER Asset Portfolio Table -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Distributed Energy Resource (DER) Asset Portfolio</div>
          <div class="card-subtitle">Real-time status, capacities, and substation interconnection nodes</div>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>DER Asset Name</th>
                <th>Asset Configuration</th>
                <th>Interconnection Node</th>
                <th class="align-right">Solar / Wind (kW)</th>
                <th class="align-right">Storage (kWh)</th>
                <th class="align-right">Inverter (kW)</th>
                <th class="align-right">Current SoC</th>
                <th class="align-right">Flexibility (±kW)</th>
                <th class="align-center">Telemetry Status</th>
              </tr>
            </thead>
            <tbody>
              ${assets.map(a => `
                <tr>
                  <td><b>${a.name}</b></td>
                  <td><span class="badge badge-subtle">${a.type}</span></td>
                  <td><code style="font-size:11.5px;">${a.location}</code></td>
                  <td class="align-right">${a.solarKw ? a.solarKw + ' kW Solar' : a.windKw + ' kW Wind'}</td>
                  <td class="align-right"><b>${a.storageKwh} kWh</b></td>
                  <td class="align-right">${a.inverterKw} kW</td>
                  <td class="align-right"><span style="color:#0284c7; font-weight:700;">${a.socPct}%</span></td>
                  <td class="align-right">±${a.flexibilityUpKw} kW</td>
                  <td class="align-center"><span class="badge ${a.status === 'ONLINE' ? 'badge-emerald' : 'badge-amber'}">● ${a.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  exports.triggerDr = function() {
    activeDrEvent = VppFleet.triggerDemandResponseEvent(2, 300);
    UI.toast(`Demand Response event ${activeDrEvent.eventId} dispatched across 4 DER assets (-300 kW target)!`);
    const App = window.RenewAI.App;
    if (App) App.render();
  };

})(window.RenewAI.Views.VppView = {});
