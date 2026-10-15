/**
 * RenewAI View: Fault-Injection & Stress-Testing Sandbox
 * Interactive panel to trigger weather anomalies and grid faults,
 * then observe real-time VPP and RL controller responses.
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;

  // Fault injection sandbox state
  let FI = {
    activeFaults: {},
    timeline: [],
    simRunning: false,
    simTick: 0,
    vppResponse: null,
    rlResponse: null,
    alertLog: [],
    currentScenario: null
  };

  const FAULT_SCENARIOS = [
    {
      id: 'solar_cliff',
      name: 'Solar Generation Cliff',
      icon: '☁️',
      category: 'Weather',
      color: '#f59e0b',
      description: 'Sudden 80% solar irradiance loss simulating dense cloud formation or smoke event',
      params: { solarDrop: 80, windSpike: 0, loadSurge: 0, gridFault: false, duration: 4 },
      severity: 'critical',
      rlAction: 'EMERGENCY_BESS_DISCHARGE',
      vppAction: 'IMPORT_FROM_GRID + DEMAND_RESPONSE'
    },
    {
      id: 'wind_gust',
      name: 'Extreme Wind Gust Spike',
      icon: '💨',
      category: 'Weather',
      color: '#06b6d4',
      description: 'Instantaneous 150% turbine over-speed event triggering protection cutout above rated limits',
      params: { solarDrop: 0, windSpike: 150, loadSurge: 0, gridFault: false, duration: 2 },
      severity: 'warning',
      rlAction: 'TURBINE_FEATHERING + BESS_BUFFER',
      vppAction: 'REDISTRIBUTE_TO_SOLAR_ASSETS'
    },
    {
      id: 'demand_surge',
      name: 'Demand Spike (Evening Peak)',
      icon: '🏭',
      category: 'Load',
      color: '#8b5cf6',
      description: '45% demand surge during evening peak hours simulating industrial load connection',
      params: { solarDrop: 0, windSpike: 0, loadSurge: 45, gridFault: false, duration: 3 },
      severity: 'warning',
      rlAction: 'PEAK_SHAVING_DISPATCH',
      vppAction: 'ANCILLARY_RESERVE_ACTIVATION'
    },
    {
      id: 'grid_outage',
      name: 'Grid Disconnection (Island Mode)',
      icon: '⚡',
      category: 'Grid',
      color: '#ef4444',
      description: 'Complete utility grid disconnection forcing autonomous island microgrid mode',
      params: { solarDrop: 0, windSpike: 0, loadSurge: 0, gridFault: true, duration: 6 },
      severity: 'critical',
      rlAction: 'ISLAND_FREQUENCY_REGULATION',
      vppAction: 'LOAD_SHEDDING + BESS_PRIMARY_RESERVE'
    },
    {
      id: 'compound',
      name: 'Compound Crisis (Cloud + Surge)',
      icon: '🌩️',
      category: 'Combined',
      color: '#dc2626',
      description: 'Simultaneous 65% solar drop with 30% demand surge — worst-case combined event',
      params: { solarDrop: 65, windSpike: 0, loadSurge: 30, gridFault: false, duration: 5 },
      severity: 'critical',
      rlAction: 'MULTI-OBJECTIVE EMERGENCY PPO',
      vppAction: 'FULL VPP MOBILIZATION'
    },
    {
      id: 'ramp_rate',
      name: 'Rapid Solar Ramp (Cloud Clearing)',
      icon: '🌤️',
      category: 'Weather',
      color: '#10b981',
      description: 'Sudden 200 kW/min positive solar ramp testing inverter AGC and storage headroom',
      params: { solarDrop: -60, windSpike: 0, loadSurge: 0, gridFault: false, duration: 2 },
      severity: 'info',
      rlAction: 'ABSORPTION_CHARGING + RAMP_LIMIT',
      vppAction: 'EXPORT_EXCESS + CURTAILMENT_CHECK'
    }
  ];

  function simResponse(scenario) {
    const p = scenario.params;
    const baseGenLoss = p.solarDrop > 0 ? p.solarDrop * 3.12 : 0; // kW lost
    const windLoss = p.windSpike > 100 ? (p.windSpike - 100) * 2.45 : 0;
    const demandExtra = p.loadSurge * 4.92;
    const totalStress = baseGenLoss + windLoss + demandExtra + (p.gridFault ? 980 : 0);

    // VPP response: how much was mobilized
    const vppMobilized = Math.min(totalStress * 0.85, 1550);
    const bessDispatch = Math.min(totalStress * 0.55, 320);
    const demandResponse = Math.min(totalStress * 0.20, 250);
    const gridImport = Math.max(0, totalStress - vppMobilized);

    // RL reward trajectory (20 steps)
    const rewards = [];
    let r = -2.5;
    for (let i = 0; i < 20; i++) {
      r = r + (0 - r) * 0.18 + (Math.random() - 0.5) * 0.3;
      rewards.push(+r.toFixed(3));
    }

    // Timeline events
    const events = [
      { t: 0, type: 'fault', msg: `🚨 FAULT: ${scenario.name} triggered` },
      { t: 1, type: 'rl', msg: `🤖 RL Agent: ${scenario.rlAction}` },
      { t: 2, type: 'vpp', msg: `🌐 VPP: ${scenario.vppAction}` },
      { t: 3, type: 'bess', msg: `🔋 BESS dispatched ${UI.format(bessDispatch, 0)} kW to compensate` },
      { t: 4, type: 'dr', msg: `📉 Demand Response: ${UI.format(demandResponse, 0)} kW load curtailed` }
    ];
    if (!p.gridFault && gridImport < 50) {
      events.push({ t: 5, type: 'recover', msg: `✅ System stabilized — zero unserved load` });
    } else {
      events.push({ t: 5, type: 'warn', msg: `⚠️ Residual grid import: ${UI.format(gridImport, 0)} kW` });
    }

    return {
      totalStress,
      vppMobilized,
      bessDispatch,
      demandResponse,
      gridImport,
      rewards,
      events,
      recoveryTime: scenario.params.duration + 1.2,
      unservedLoad: Math.max(0, gridImport - 100),
      frequencyDevHz: p.gridFault ? 0.48 : (totalStress / 10000).toFixed(3)
    };
  }

  function renderRewardChart(rewards) {
    const W = 380, H = 120, L = 32, R = 10, T = 8, B = 20;
    const n = rewards.length;
    const mn = Math.min(...rewards) - 0.2;
    const mx = Math.max(...rewards) + 0.2;
    const span = mx - mn || 1;
    const X = i => L + (i / (n - 1)) * (W - L - R);
    const Y = v => T + (1 - (v - mn) / span) * (H - T - B);

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg">`;
    // zero line
    const zy = Y(0);
    svg += `<line x1="${L}" x2="${W-R}" y1="${zy.toFixed(1)}" y2="${zy.toFixed(1)}" stroke="rgba(100,116,139,0.35)" stroke-width="1" stroke-dasharray="3 3"/>`;
    // gridlines
    [mn, (mn+mx)/2, mx].forEach(v => {
      const y = Y(v);
      svg += `<text class="chart-axis-text" x="${L-4}" y="${(y+3).toFixed(1)}" text-anchor="end">${v.toFixed(1)}</text>`;
    });
    // filled area
    const pathD = rewards.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
    svg += `<path d="${pathD} L${X(n-1).toFixed(1)} ${Y(mn).toFixed(1)} L${X(0).toFixed(1)} ${Y(mn).toFixed(1)} Z" fill="rgba(239,68,68,0.12)"/>`;
    svg += `<path d="${pathD}" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>`;
    // dots at start and end
    svg += `<circle cx="${X(0).toFixed(1)}" cy="${Y(rewards[0]).toFixed(1)}" r="3" fill="#ef4444"/>`;
    svg += `<circle cx="${X(n-1).toFixed(1)}" cy="${Y(rewards[n-1]).toFixed(1)}" r="3" fill="${rewards[n-1] > rewards[0] ? '#10b981' : '#ef4444'}"/>`;
    svg += `<text class="chart-axis-text" x="${L}" y="${H-3}" text-anchor="start">t=0</text>`;
    svg += `<text class="chart-axis-text" x="${W-R}" y="${H-3}" text-anchor="end">t=20s</text>`;
    svg += '</svg>';
    return svg;
  }

  function renderKpiRow(label, val, unit, color) {
    return `
      <div style="display:flex; align-items:baseline; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-app);">
        <span style="font-size:12.5px; color:var(--text-muted);">${label}</span>
        <span style="font-family:var(--font-mono); font-size:14px; font-weight:700; color:${color};">${val} <span style="font-size:11px; font-weight:400;">${unit}</span></span>
      </div>
    `;
  }

  exports.render = function(state) {
    const scenario = FI.currentScenario;
    const resp = scenario ? simResponse(scenario) : null;

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Fault-Injection &amp; Stress-Testing Sandbox
            ${UI.badge('Live Simulation', 'rose')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Trigger severe weather anomalies and grid faults — observe VPP mobilization and RL agent responses in real-time
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.navigate('vpp')">🌐 View VPP Fleet</button>
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.navigate('rl')">🤖 View RL Agent</button>
        </div>
      </div>

      <!-- FAULT SCENARIO TRIGGER PANEL -->
      <div class="card mb-md" style="border:2px solid var(--rose-border); background: linear-gradient(135deg, var(--rose-bg) 0%, var(--bg-card) 60%);">
        <div class="card-header">
          <div class="card-title" style="color:var(--rose);">⚡ Fault Injection Control Panel</div>
          <div style="font-size:12px; color:var(--text-muted);">Select and trigger a fault scenario to observe system response</div>
        </div>
        <div class="grid grid-cols-3 gap-md">
          ${FAULT_SCENARIOS.map(sc => {
            const isActive = scenario && scenario.id === sc.id;
            const sevColor = sc.severity === 'critical' ? '#ef4444' : sc.severity === 'warning' ? '#f59e0b' : '#10b981';
            return `
              <div class="card" style="border:2px solid ${isActive ? sc.color : 'transparent'}; cursor:pointer; transition:all 0.2s;"
                   onclick="RenewAI.Views.FaultInjection.trigger('${sc.id}')">
                <div class="flex-between mb-sm">
                  <span style="font-size:24px;">${sc.icon}</span>
                  <span class="badge" style="background:${sevColor}22; color:${sevColor}; border:1px solid ${sevColor}44; font-size:10px;">
                    ${sc.severity.toUpperCase()}
                  </span>
                </div>
                <div style="font-size:13px; font-weight:700; color:var(--text-main); margin-bottom:4px;">${sc.name}</div>
                <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">${sc.description}</div>
                <div style="font-size:10.5px; font-family:var(--font-mono); color:${sc.color}; border-top:1px solid var(--border-app); padding-top:8px;">
                  ${sc.category} · Duration: ${sc.params.duration}h
                </div>
                ${isActive ? `<div style="text-align:center; margin-top:8px;"><span class="badge badge-rose">▶ ACTIVE SIMULATION</span></div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${!resp ? `
        <!-- No simulation active -->
        <div class="card" style="text-align:center; padding:60px 32px; border:2px dashed var(--border-subtle);">
          <div style="font-size:48px; margin-bottom:16px;">🛡️</div>
          <div style="font-family:var(--font-heading); font-size:18px; font-weight:700; color:var(--text-main); margin-bottom:8px;">No Active Fault Injected</div>
          <p style="color:var(--text-muted); font-size:13px; max-width:400px; margin:0 auto;">
            Select a fault scenario above to simulate an anomaly event. The VPP controller and RL agent will respond in real-time with corrective actions.
          </p>
        </div>
      ` : `
        <!-- SIMULATION RESULTS -->
        <div style="border-left:4px solid ${scenario.color}; padding-left:16px; margin-bottom:16px;">
          <div style="font-family:var(--font-heading); font-size:17px; font-weight:800; color:var(--text-main);">
            ${scenario.icon} ${scenario.name} — System Response Report
          </div>
          <div style="font-size:12px; color:var(--text-muted);">Simulated at T+0 · Expected recovery: ${resp.recoveryTime.toFixed(1)}h · Fault duration: ${scenario.params.duration}h</div>
        </div>

        <div class="grid grid-cols-4 gap-md mb-md">
          <div class="kpi-card">
            <div class="kpi-label">Total Grid Stress <span class="badge badge-rose" style="font-size:9px;">FAULT</span></div>
            <div class="kpi-value kpi-bad">${UI.format(resp.totalStress, 0)}</div>
            <div class="kpi-subtext">kW disruption</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">VPP Mobilized <span class="badge badge-emerald" style="font-size:9px;">RESPONSE</span></div>
            <div class="kpi-value kpi-good">${UI.format(resp.vppMobilized, 0)}</div>
            <div class="kpi-subtext">kW compensated</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">BESS Emergency Dispatch</div>
            <div class="kpi-value kpi-info">${UI.format(resp.bessDispatch, 0)}</div>
            <div class="kpi-subtext">kW inverter output</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Unserved Load</div>
            <div class="kpi-value ${resp.unservedLoad > 0 ? 'kpi-bad' : 'kpi-good'}">${UI.format(resp.unservedLoad, 1)}</div>
            <div class="kpi-subtext">kWh curtailed</div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-md mb-md">
          <!-- RL Agent Response -->
          ${UI.card('RL Agent Response — Reward Trajectory', `
            <div style="background:var(--rose-bg); border:1px solid var(--rose-border); border-radius:var(--radius-md); padding:10px 14px; margin-bottom:12px;">
              <div style="font-size:11px; font-weight:700; color:var(--rose); text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px;">Active RL Policy Action</div>
              <div style="font-size:14px; font-weight:700; font-family:var(--font-mono); color:var(--text-main);">${scenario.rlAction}</div>
            </div>
            ${renderRewardChart(resp.rewards)}
            <div class="chart-legend mt-sm">
              <div class="chart-legend-item"><span class="chart-legend-color" style="background:#ef4444"></span><span>PPO Cumulative Reward</span></div>
            </div>
            ${renderKpiRow('Frequency Deviation', resp.frequencyDevHz, 'Hz', resp.frequencyDevHz > 0.3 ? '#ef4444' : '#10b981')}
            ${renderKpiRow('Demand Response Curtailed', UI.format(resp.demandResponse, 0), 'kW', '#f59e0b')}
          `, 'PPO Agent corrective action — 20-second window')}

          <!-- VPP Fleet Response -->
          ${UI.card('VPP Fleet Response — Asset Mobilization', `
            <div style="background:var(--emerald-bg); border:1px solid var(--emerald-border); border-radius:var(--radius-md); padding:10px 14px; margin-bottom:12px;">
              <div style="font-size:11px; font-weight:700; color:var(--emerald); text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px;">VPP Coordination Action</div>
              <div style="font-size:14px; font-weight:700; font-family:var(--font-mono); color:var(--text-main);">${scenario.vppAction}</div>
            </div>
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:12px;">
              ${[
                { name: 'Solar PV Array (350 kW)', share: resp.vppMobilized > 0 ? Math.min(60, (resp.vppMobilized / 1550) * 100 + 20) : 0, color: '#f59e0b' },
                { name: 'Wind Turbine (300 kW)', share: resp.vppMobilized > 0 ? Math.min(45, (resp.vppMobilized / 1550) * 80) : 0, color: '#06b6d4' },
                { name: 'BESS Inverter (200 kW)', share: (resp.bessDispatch / 320) * 100, color: '#10b981' },
                { name: 'Grid Import Reserve', share: Math.min(100, (resp.gridImport / 200) * 100), color: '#8b5cf6' }
              ].map(asset => `
                <div>
                  <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:4px;">
                    <span style="color:var(--text-muted);">${asset.name}</span>
                    <span style="font-family:var(--font-mono); font-weight:600; color:${asset.color};">${asset.share.toFixed(0)}%</span>
                  </div>
                  <div style="height:8px; background:var(--bg-input); border-radius:4px; overflow:hidden;">
                    <div style="width:${asset.share}%; height:100%; background:${asset.color}; border-radius:4px; transition:width 0.5s;"></div>
                  </div>
                </div>
              `).join('')}
            </div>
            ${renderKpiRow('Grid Import', UI.format(resp.gridImport, 0), 'kW', resp.gridImport > 100 ? '#f59e0b' : '#10b981')}
            ${renderKpiRow('Coverage Ratio', ((resp.vppMobilized / Math.max(1, resp.totalStress)) * 100).toFixed(1), '%', '#10b981')}
          `, 'Aggregated VPP asset response coverage')}
        </div>

        <!-- EVENT TIMELINE -->
        ${UI.card('Fault-Response Event Timeline', `
          <div style="position:relative; padding-left:32px;">
            <div style="position:absolute; left:11px; top:4px; bottom:4px; width:2px; background:var(--border-app);"></div>
            ${resp.events.map((ev, idx) => {
              const dotColor = ev.type === 'fault' ? '#ef4444' : ev.type === 'recover' ? '#10b981' : ev.type === 'rl' ? '#8b5cf6' : ev.type === 'vpp' ? '#06b6d4' : '#f59e0b';
              return `
                <div style="position:relative; margin-bottom:14px;">
                  <div style="position:absolute; left:-28px; top:2px; width:14px; height:14px; border-radius:50%; background:${dotColor}; border:3px solid var(--bg-card); box-shadow:0 0 8px ${dotColor}44;"></div>
                  <div style="font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:2px;">T+${ev.t}s</div>
                  <div style="font-size:13px; color:var(--text-main); font-weight:${ev.type === 'fault' ? '700' : '500'};">${ev.msg}</div>
                </div>
              `;
            }).join('')}
          </div>
        `, `Fault: ${scenario.name} · Simulated response window`)}

        <div style="text-align:center; margin-top:12px;">
          <button class="btn btn-secondary" onclick="RenewAI.Views.FaultInjection.reset()">
            🔄 Clear Simulation &amp; Reset
          </button>
          <button class="btn btn-primary" style="margin-left:12px;" onclick="RenewAI.Views.FaultInjection.trigger('compound')">
            🌩️ Run Compound Crisis Test
          </button>
        </div>
      `}
    `;
  };

  exports.trigger = function(scenarioId) {
    FI.currentScenario = FAULT_SCENARIOS.find(s => s.id === scenarioId) || null;
    window.RenewAI.App.navigate('faultInjection');
  };

  exports.reset = function() {
    FI.currentScenario = null;
    window.RenewAI.App.navigate('faultInjection');
  };

})(window.RenewAI.Views.FaultInjection = {});
