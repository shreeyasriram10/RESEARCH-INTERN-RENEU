/**
 * RenewAI View: Executive Home & Front Page Overview
 * High-impact executive dashboard, live system pulse, telemetry ticker, and quick launcher
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Dataset = window.RenewAI.Dataset;
  const VppFleet = window.RenewAI.VppFleet;
  const BatteryDegradation = window.RenewAI.BatteryDegradation;
  const ArbitrageEngine = window.RenewAI.ArbitrageEngine;

  exports.render = function(state) {
    const { D, P } = state;
    const t = D.o.totals;
    const bTot = D.b.totals;
    const fleet = VppFleet.getFleetOverview();
    const batteryHealth = BatteryDegradation.analyzeHealth(D.o.records, D.K);
    const market = ArbitrageEngine.generateMarketPrices(P.day, Dataset.TAR);
    const arbitrage = ArbitrageEngine.evaluateArbitrage(D.o.records, market, batteryHealth.dailyDegradationCostUsd);

    const costDiff = bTot.net - t.net;
    const costPct = bTot.net > 0 ? (costDiff / bTot.net) * 100 : 0;

    return `
      <!-- HERO EXECUTIVE BANNER -->
      <div class="card mb-md" style="background: linear-gradient(135deg, rgba(2, 132, 199, 0.08) 0%, rgba(16, 185, 129, 0.08) 100%); border-color: rgba(2, 132, 199, 0.25); padding: 24px;">
        <div class="flex-between flex-wrap gap-md">
          <div>
            <div class="flex-row mb-sm" style="gap:8px;">
              <span class="badge badge-emerald">● SCADA Grid 60 Hz Synchronized</span>
              <span class="badge badge-cyan">Model: ${state.activeModel.toUpperCase()} (PINN Hybrid)</span>
              <span class="badge badge-indigo">VPP Fleet Online</span>
            </div>
            <h1 style="font-family: var(--font-heading); font-size: 28px; font-weight: 800; color: var(--text-main); letter-spacing: -0.5px;">
              Renew<span style="color:#0284c7;">AI</span> Pro Energy Optimization Platform
            </h1>
            <p style="color: var(--text-muted); font-size: 14px; max-width: 780px; margin-top: 4px; line-height: 1.5;">
              Next-generation microgrid dispatch, physics-informed machine learning forecasting, electrochemical battery lifespan tracking, and multi-asset Virtual Power Plant (VPP) coordination.
            </p>
          </div>

          <div class="flex-row">
            <button class="btn btn-primary btn-lg" onclick="RenewAI.App.navigate('commandCenter')">
              <span>📊 Launch Command Center</span>
            </button>
            <button class="btn btn-secondary btn-lg" onclick="RenewAI.App.navigate('vpp')">
              <span>⚡ VPP Fleet (4 Assets)</span>
            </button>
          </div>
        </div>

        <!-- LIVE TELEMETRY TICKER -->
        <div class="grid grid-cols-4 gap-md mt-md" style="border-top: 1px solid var(--border-app); padding-top: 16px;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Daily Economic Arbitrage</div>
            <div style="font-size: 22px; font-weight: 800; color: var(--emerald); font-family: var(--font-heading);">
              +$${UI.format(arbitrage.netArbitrageProfitUsd, 2)}
            </div>
            <div style="font-size: 11.5px; color: var(--text-muted);">Payback: ${arbitrage.paybackYears} yrs · IRR: ${arbitrage.projectIrrPct}%</div>
          </div>
          <div>
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Battery State of Health</div>
            <div style="font-size: 22px; font-weight: 800; color: #0284c7; font-family: var(--font-heading);">
              ${batteryHealth.sohPct}% SoH
            </div>
            <div style="font-size: 11.5px; color: var(--text-muted);">${batteryHealth.estimatedRemainingYears} yrs useful life remaining</div>
          </div>
          <div>
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Aggregated VPP Capacity</div>
            <div style="font-size: 22px; font-weight: 800; color: var(--text-main); font-family: var(--font-heading);">
              ${fleet.totalStorageKwh} kWh / ${fleet.totalRenewableKw} kW
            </div>
            <div style="font-size: 11.5px; color: var(--text-muted);">4 Distributed Energy Resources</div>
          </div>
          <div>
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Carbon Abatement Index</div>
            <div style="font-size: 22px; font-weight: 800; color: var(--emerald); font-family: var(--font-heading);">
              ${UI.format(t.em, 0)} kg CO₂
            </div>
            <div style="font-size: 11.5px; color: var(--text-muted);">EPA eGRID marginal displacement</div>
          </div>
        </div>
      </div>

      <!-- CORE FEATURE MODULES QUICK LAUNCHER -->
      <div class="mb-md">
        <h3 style="font-family: var(--font-heading); font-size: 17px; font-weight: 700; margin-bottom: 12px; color: var(--text-main);">
          Platform Core Engines &amp; Workbenches
        </h3>
        <div class="grid grid-cols-3 gap-md">
          <!-- Card 1: VPP Integration -->
          <div class="card persona-card" onclick="RenewAI.App.navigate('vpp')">
            <div class="flex-between">
              <span style="font-size: 26px;">⚡</span>
              <span class="badge badge-emerald">New Feature</span>
            </div>
            <h4 style="font-family: var(--font-heading); font-size: 15px; font-weight: 700; margin-top: 10px;">
              Virtual Power Plant (VPP) Integration
            </h4>
            <p style="font-size: 12.5px; color: var(--text-muted); margin: 4px 0 10px; line-height: 1.4;">
              Aggregate 4 distributed microgrids, commercial campuses, and EV fleet depots. Bid flexible capacity into ancillary markets.
            </p>
            <div style="font-size: 12px; font-weight: 600; color: #0284c7;">Manage Fleet Assets →</div>
          </div>

          <!-- Card 2: Battery Degradation & SoC Tracking -->
          <div class="card persona-card" onclick="RenewAI.App.navigate('battery')">
            <div class="flex-between">
              <span style="font-size: 26px;">🔋</span>
              <span class="badge badge-cyan">Electrochemical Physics</span>
            </div>
            <h4 style="font-family: var(--font-heading); font-size: 15px; font-weight: 700; margin-top: 10px;">
              Battery Degradation &amp; SoC Tracking
            </h4>
            <p style="font-size: 12.5px; color: var(--text-muted); margin: 4px 0 10px; line-height: 1.4;">
              Model cell aging, depth-of-discharge (DoD) Wöhler stress curves, equivalent full cycles, and capacity fade across cycles.
            </p>
            <div style="font-size: 12px; font-weight: 600; color: #0284c7;">View Cell Health Diagnostics →</div>
          </div>

          <!-- Card 3: Economic Arbitrage Engine -->
          <div class="card persona-card" onclick="RenewAI.App.navigate('arbitrage')">
            <div class="flex-between">
              <span style="font-size: 26px;">📈</span>
              <span class="badge badge-amber">Market Economics</span>
            </div>
            <h4 style="font-family: var(--font-heading); font-size: 15px; font-weight: 700; margin-top: 10px;">
              Wholesale Economic Arbitrage Engine
            </h4>
            <p style="font-size: 12.5px; color: var(--text-muted); margin: 4px 0 10px; line-height: 1.4;">
              Factor Day-Ahead (DAM) and Real-Time (RTM) locational marginal prices, frequency regulation bids, and stacked P&L revenue.
            </p>
            <div style="font-size: 12px; font-weight: 600; color: #0284c7;">Inspect Market Spread →</div>
          </div>

          <!-- Card 4: Reinforcement Learning Control -->
          <div class="card persona-card" onclick="RenewAI.App.navigate('rl')">
            <div class="flex-between">
              <span style="font-size: 26px;">🤖</span>
              <span class="badge badge-purple">Adaptive Agent</span>
            </div>
            <h4 style="font-family: var(--font-heading); font-size: 15px; font-weight: 700; margin-top: 10px;">
              Reinforcement Learning (RL) Control
            </h4>
            <p style="font-size: 12.5px; color: var(--text-muted); margin: 4px 0 10px; line-height: 1.4;">
              Multi-step sequential decision agent using PPO/DQN policies to optimize active power under volatile weather ramps.
            </p>
            <div style="font-size: 12px; font-weight: 600; color: #0284c7;">Simulate RL Policy Episodes →</div>
          </div>

          <!-- Card 5: Probabilistic Weather Uncertainty -->
          <div class="card persona-card" onclick="RenewAI.App.navigate('forecasting')">
            <div class="flex-between">
              <span style="font-size: 26px;">🌤️</span>
              <span class="badge badge-indigo">Quantile Fans</span>
            </div>
            <h4 style="font-family: var(--font-heading); font-size: 15px; font-weight: 700; margin-top: 10px;">
              Probabilistic Weather Uncertainty
            </h4>
            <p style="font-size: 12.5px; color: var(--text-muted); margin: 4px 0 10px; line-height: 1.4;">
              Output P10 (downside), P50 (expected), and P90 (upside) quantile confidence bands with CVaR financial risk profiling.
            </p>
            <div style="font-size: 12px; font-weight: 600; color: #0284c7;">Inspect Quantile Bands →</div>
          </div>

          <!-- Card 6: Automated Test Suite & Backend API -->
          <div class="card persona-card" onclick="RenewAI.App.navigate('tester')">
            <div class="flex-between">
              <span style="font-size: 26px;">🧪</span>
              <span class="badge badge-emerald">15 Assertions</span>
            </div>
            <h4 style="font-family: var(--font-heading); font-size: 15px; font-weight: 700; margin-top: 10px;">
              Automated Test Suite &amp; QA Workbench
            </h4>
            <p style="font-size: 12.5px; color: var(--text-muted); margin: 4px 0 10px; line-height: 1.4;">
              Continuous verification of First-Law energy balance, battery constraint envelopes, and sub-50ms ML inference latency.
            </p>
            <div style="font-size: 12px; font-weight: 600; color: #0284c7;">Run Test Runner →</div>
          </div>
        </div>
      </div>

      <!-- LIVE POWER BALANCE FLOW SCHEMATIC -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Real-Time Facility Energy Balance Schematic</div>
          <div class="card-subtitle">Active bus power flow conservation (First Law of Thermodynamics)</div>
        </div>
        <div class="grid grid-cols-4 gap-md" style="text-align: center;">
          <div style="background: var(--bg-card-subtle); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-app);">
            <div style="font-size: 24px;">☀️ + 💨</div>
            <div style="font-weight: 700; font-size: 14px; margin-top: 4px;">Generation Sources</div>
            <div style="font-size: 20px; font-weight: 800; color: var(--solar); font-family: var(--font-heading); margin-top: 4px;">
              ${UI.format(D.sF[12] + D.wF[12], 0)} kW
            </div>
            <div style="font-size: 11px; color: var(--text-muted);">Solar PV (${UI.format(D.sF[12], 0)} kW) + Wind (${UI.format(D.wF[12], 0)} kW)</div>
          </div>

          <div style="background: var(--bg-card-subtle); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-app);">
            <div style="font-size: 24px;">🔋</div>
            <div style="font-weight: 700; font-size: 14px; margin-top: 4px;">BESS Inverter Dispatch</div>
            <div style="font-size: 20px; font-weight: 800; color: var(--emerald); font-family: var(--font-heading); margin-top: 4px;">
              ${UI.format(D.o.records[12].c - D.o.records[12].dc, 0)} kW
            </div>
            <div style="font-size: 11px; color: var(--text-muted);">SOC: ${UI.format((D.o.records[12].E / D.K.cap) * 100, 0)}% (${UI.format(D.o.records[12].E, 0)} kWh)</div>
          </div>

          <div style="background: var(--bg-card-subtle); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-app);">
            <div style="font-size: 24px;">🏢</div>
            <div style="font-weight: 700; font-size: 14px; margin-top: 4px;">Facility Active Load</div>
            <div style="font-size: 20px; font-weight: 800; color: var(--text-main); font-family: var(--font-heading); margin-top: 4px;">
              ${UI.format(D.dem[12], 0)} kW
            </div>
            <div style="font-size: 11px; color: var(--text-muted);">Industrial process &amp; HVAC demand</div>
          </div>

          <div style="background: var(--bg-card-subtle); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-app);">
            <div style="font-size: 24px;">🔌</div>
            <div style="font-weight: 700; font-size: 14px; margin-top: 4px;">Grid Interconnection</div>
            <div style="font-size: 20px; font-weight: 800; color: #0284c7; font-family: var(--font-heading); margin-top: 4px;">
              ${UI.format(D.o.records[12].imp, 0)} kW
            </div>
            <div style="font-size: 11px; color: var(--text-muted);">Import tariff: $${Dataset.TAR[12].toFixed(2)}/kWh</div>
          </div>
        </div>
      </div>
    `;
  };

})(window.RenewAI.Views.HomeView = {});
