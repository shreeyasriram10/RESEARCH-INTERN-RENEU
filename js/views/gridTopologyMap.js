/**
 * RenewAI View: Multi-Node Grid Topology Map
 * Interactive SVG node-link map showing substation flows,
 * regional microgrid handoffs, and real-time power flows.
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;

  // Grid topology nodes — positioned on an SVG canvas (1000x620)
  const NODES = [
    // Generation assets
    { id: 'solar1', type: 'solar', label: 'Solar PV Array 1', sublabel: '350 kW DC', x: 120, y: 130, kw: 312, status: 'online', color: '#f59e0b' },
    { id: 'solar2', type: 'solar', label: 'Solar PV Array 2', sublabel: '200 kW DC', x: 120, y: 270, kw: 178, status: 'online', color: '#f59e0b' },
    { id: 'wind1', type: 'wind', label: 'Wind Turbine Hub', sublabel: '300 kW rated', x: 120, y: 430, kw: 245, status: 'online', color: '#06b6d4' },
    { id: 'grid', type: 'grid', label: 'Utility Grid Tie', sublabel: 'ERCOT Interconnect', x: 120, y: 560, kw: -98, status: 'online', color: '#94a3b8' },

    // Substation / aggregation nodes
    { id: 'sub_gen', type: 'substation', label: 'Generation Bus', sublabel: '11 kV AC', x: 340, y: 320, kw: 735, status: 'online', color: '#6366f1' },
    { id: 'bess', type: 'battery', label: 'BESS Inverter', sublabel: '1550 kWh / 200 kW', x: 340, y: 490, kw: -45, status: 'charging', color: '#10b981' },

    // Central MV Bus
    { id: 'mv_bus', type: 'bus', label: 'MV Distribution Bus', sublabel: '33 kV · 60 Hz', x: 560, y: 320, kw: 690, status: 'online', color: '#8b5cf6' },

    // Load / distribution nodes
    { id: 'campus1', type: 'load', label: 'Campus A', sublabel: 'Commercial · 1.8 MW', x: 800, y: 100, kw: 384, status: 'online', color: '#ef4444' },
    { id: 'campus2', type: 'load', label: 'Industrial Site B', sublabel: 'Industrial · 2.2 MW', x: 800, y: 260, kw: 512, status: 'online', color: '#ef4444' },
    { id: 'ev_depot', type: 'ev', label: 'EV Fleet Depot', sublabel: '48 vehicles · V2G', x: 800, y: 420, kw: 167, status: 'online', color: '#ec4899' },
    { id: 'microgrid_b', type: 'microgrid', label: 'Microgrid Island B', sublabel: 'Islanded · 300 kW', x: 800, y: 560, kw: 88, status: 'islanded', color: '#f59e0b' }
  ];

  const EDGES = [
    // Generation → Gen Bus
    { from: 'solar1', to: 'sub_gen', kw: 312, color: '#f59e0b', label: '312 kW' },
    { from: 'solar2', to: 'sub_gen', kw: 178, color: '#f59e0b', label: '178 kW' },
    { from: 'wind1', to: 'sub_gen', kw: 245, color: '#06b6d4', label: '245 kW' },
    { from: 'grid', to: 'sub_gen', kw: 98, color: '#94a3b8', label: '98 kW import', dashed: true },
    // BESS ↔ Gen Bus
    { from: 'bess', to: 'sub_gen', kw: -45, color: '#10b981', label: '45 kW charge', dashed: true },
    // Gen Bus → MV Bus
    { from: 'sub_gen', to: 'mv_bus', kw: 735, color: '#6366f1', label: '735 kW', thick: true },
    // MV Bus → Loads
    { from: 'mv_bus', to: 'campus1', kw: 384, color: '#ef4444', label: '384 kW' },
    { from: 'mv_bus', to: 'campus2', kw: 512, color: '#ef4444', label: '512 kW' },
    { from: 'mv_bus', to: 'ev_depot', kw: 167, color: '#ec4899', label: '167 kW' },
    { from: 'mv_bus', to: 'microgrid_b', kw: 88, color: '#f59e0b', label: '88 kW', dashed: true }
  ];

  // Node type to icon shape
  const NODE_ICONS = {
    solar: '☀️', wind: '💨', battery: '🔋', grid: '🔌',
    substation: '⚡', bus: '🔆', load: '🏭', ev: '🚗', microgrid: '🌐'
  };

  function nodeById(id) { return NODES.find(n => n.id === id); }

  function renderTopologySVG(highlightNode) {
    const W = 980, H = 600;

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" style="min-height:420px;" id="topology-svg">`;

    // Background grid
    for (let x = 0; x <= W; x += 60) {
      svg += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="var(--border-app)" stroke-width="0.5" opacity="0.3"/>`;
    }
    for (let y = 0; y <= H; y += 60) {
      svg += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="var(--border-app)" stroke-width="0.5" opacity="0.3"/>`;
    }

    // Region backgrounds
    svg += `<rect x="60" y="60" width="200" height="530" rx="12" fill="rgba(245,158,11,0.04)" stroke="rgba(245,158,11,0.15)" stroke-width="1" stroke-dasharray="4 3"/>`;
    svg += `<text x="160" y="50" text-anchor="middle" fill="#f59e0b" font-size="10" font-weight="700" font-family="Inter,sans-serif">GENERATION ZONE</text>`;

    svg += `<rect x="275" y="260" width="130" height="280" rx="12" fill="rgba(99,102,241,0.04)" stroke="rgba(99,102,241,0.15)" stroke-width="1" stroke-dasharray="4 3"/>`;
    svg += `<text x="340" y="252" text-anchor="middle" fill="#6366f1" font-size="10" font-weight="700" font-family="Inter,sans-serif">AGG. BUS</text>`;

    svg += `<rect x="740" y="60" width="200" height="530" rx="12" fill="rgba(239,68,68,0.04)" stroke="rgba(239,68,68,0.15)" stroke-width="1" stroke-dasharray="4 3"/>`;
    svg += `<text x="840" y="50" text-anchor="middle" fill="#ef4444" font-size="10" font-weight="700" font-family="Inter,sans-serif">DISTRIBUTION ZONE</text>`;

    // Draw edges with animated flow lines
    EDGES.forEach((edge, ei) => {
      const fromNode = nodeById(edge.from);
      const toNode = nodeById(edge.to);
      if (!fromNode || !toNode) return;

      const strokeW = edge.thick ? 3.5 : edge.kw < 0 ? 1.5 : 2;
      const dashArr = edge.dashed ? '6 4' : 'none';
      const opacity = edge.kw < 0 ? 0.6 : 0.85;

      // Curved bezier path
      const mx = (fromNode.x + toNode.x) / 2;
      const my = (fromNode.y + toNode.y) / 2;
      const cp1x = mx, cp1y = fromNode.y;
      const cp2x = mx, cp2y = toNode.y;
      const pathD = `M ${fromNode.x} ${fromNode.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${toNode.x} ${toNode.y}`;

      svg += `<path d="${pathD}" fill="none" stroke="${edge.color}" stroke-width="${strokeW}" stroke-dasharray="${dashArr}" opacity="${opacity}" stroke-linecap="round"/>`;

      // Flow label at midpoint with background
      const lx = (fromNode.x + toNode.x) / 2;
      const ly = (fromNode.y + toNode.y) / 2;
      svg += `<rect x="${lx - 26}" y="${ly - 9}" width="52" height="16" rx="4" fill="var(--bg-card)" opacity="0.9"/>`;
      svg += `<text x="${lx}" y="${ly + 3}" text-anchor="middle" fill="${edge.color}" font-size="9.5" font-weight="700" font-family="Inter,sans-serif">${edge.label}</text>`;
    });

    // Draw nodes
    NODES.forEach(node => {
      const isHighlighted = highlightNode === node.id;
      const r = node.type === 'bus' ? 24 : node.type === 'substation' ? 22 : 18;

      // Node glow effect
      svg += `<circle cx="${node.x}" cy="${node.y}" r="${r + 8}" fill="${node.color}" opacity="${isHighlighted ? 0.25 : 0.08}"/>`;
      // Node circle
      svg += `<circle cx="${node.x}" cy="${node.y}" r="${r}" fill="var(--bg-card)" stroke="${node.color}" stroke-width="${isHighlighted ? 3 : 2}" opacity="0.95"/>`;

      // Status indicator dot
      const statusColor = node.status === 'online' ? '#10b981' : node.status === 'charging' ? '#06b6d4' : node.status === 'islanded' ? '#f59e0b' : '#ef4444';
      svg += `<circle cx="${node.x + r - 4}" cy="${node.y - r + 4}" r="5" fill="${statusColor}" stroke="var(--bg-card)" stroke-width="1.5"/>`;

      // Node label below
      const labelY = node.y + r + 14;
      svg += `<text x="${node.x}" y="${labelY}" text-anchor="middle" fill="var(--text-main)" font-size="10.5" font-weight="700" font-family="Inter,sans-serif">${node.label}</text>`;
      svg += `<text x="${node.x}" y="${labelY + 13}" text-anchor="middle" fill="var(--text-muted)" font-size="9" font-family="Inter,sans-serif">${node.sublabel}</text>`;

      // Power flow value
      const kwColor = node.kw < 0 ? '#f59e0b' : node.type === 'load' || node.type === 'ev' ? '#ef4444' : '#10b981';
      svg += `<text x="${node.x}" y="${node.y + 5}" text-anchor="middle" fill="${kwColor}" font-size="10" font-weight="800" font-family="Inter,sans-serif">${node.kw > 0 ? '+' : ''}${node.kw}</text>`;
      svg += `<text x="${node.x}" y="${node.y + 16}" text-anchor="middle" fill="var(--text-muted)" font-size="8.5" font-family="Inter,sans-serif">kW</text>`;
    });

    svg += '</svg>';
    return svg;
  }

  function renderNodeTable() {
    return `
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Node</th>
              <th>Type</th>
              <th>Voltage / Rating</th>
              <th class="align-right">Active Power</th>
              <th class="align-center">Status</th>
              <th class="align-right">Availability</th>
            </tr>
          </thead>
          <tbody>
            ${NODES.map(n => {
              const statusBadge = n.status === 'online' ? 'badge-emerald' : n.status === 'charging' ? 'badge-cyan' : n.status === 'islanded' ? 'badge-amber' : 'badge-rose';
              const kwColor = n.kw < 0 ? 'kpi-warn' : n.kw === 0 ? '' : '';
              return `
                <tr>
                  <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <span style="font-size:16px;">${NODE_ICONS[n.type] || '⚡'}</span>
                      <div>
                        <div style="font-weight:700; font-size:13px;">${n.label}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${n.sublabel}</div>
                      </div>
                    </div>
                  </td>
                  <td><span class="badge badge-subtle">${n.type.charAt(0).toUpperCase() + n.type.slice(1)}</span></td>
                  <td style="font-family:var(--font-mono); font-size:12px;">${n.type === 'bus' ? '33 kV' : n.type === 'substation' ? '11 kV' : n.type === 'grid' ? '110 kV' : '0.4 kV'}</td>
                  <td class="align-right" style="font-family:var(--font-mono); font-weight:700; color:${n.kw < 0 ? 'var(--amber)' : n.type === 'load' || n.type === 'ev' ? 'var(--rose)' : 'var(--emerald)'};">
                    ${n.kw > 0 ? '+' : ''}${n.kw} kW
                  </td>
                  <td class="align-center"><span class="badge ${statusBadge}">${n.status}</span></td>
                  <td class="align-right" style="font-family:var(--font-mono); color:var(--emerald);">${n.status === 'islanded' ? '98.2' : n.status === 'online' ? '99.9' : '97.4'}%</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  exports.render = function(state) {
    const totalGen = NODES.filter(n => ['solar', 'wind'].includes(n.type)).reduce((a, n) => a + n.kw, 0);
    const totalLoad = NODES.filter(n => ['load', 'ev', 'microgrid'].includes(n.type)).reduce((a, n) => a + n.kw, 0);
    const gridImport = Math.abs(NODES.find(n => n.id === 'grid').kw);
    const renewablePct = (totalGen / (totalGen + gridImport) * 100).toFixed(1);

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Multi-Node Grid Topology Map
            ${UI.badge('Live Network', 'indigo')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Interactive node-link map showing substation flows, DER interconnections, and real-time power routing across all microgrid segments
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.UI.toast('SCADA telemetry refresh triggered')">🔄 Refresh SCADA</button>
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.navigate('vpp')">🌐 VPP Fleet View</button>
        </div>
      </div>

      <!-- Summary KPIs -->
      <div class="grid grid-cols-4 gap-md mb-md">
        <div class="kpi-card" style="border-left:4px solid var(--emerald);">
          <div class="kpi-label">Total Generation <span class="badge badge-emerald" style="font-size:9px;">LIVE</span></div>
          <div class="kpi-value kpi-good">${totalGen}</div>
          <div class="kpi-subtext">kW renewable output</div>
        </div>
        <div class="kpi-card" style="border-left:4px solid var(--rose);">
          <div class="kpi-label">Total Facility Load</div>
          <div class="kpi-value kpi-bad">${totalLoad}</div>
          <div class="kpi-subtext">kW served demand</div>
        </div>
        <div class="kpi-card" style="border-left:4px solid var(--indigo);">
          <div class="kpi-label">Renewable Fraction</div>
          <div class="kpi-value" style="color:var(--indigo);">${renewablePct}%</div>
          <div class="kpi-subtext">of total dispatch</div>
        </div>
        <div class="kpi-card" style="border-left:4px solid var(--amber);">
          <div class="kpi-label">Grid Import</div>
          <div class="kpi-value kpi-warn">${gridImport}</div>
          <div class="kpi-subtext">kW from ERCOT utility</div>
        </div>
      </div>

      <!-- Interactive Topology Map -->
      <div class="card mb-md" style="padding:16px;">
        <div class="card-header">
          <div class="card-title">⚡ Live Grid Topology — Node-Link Diagram</div>
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span style="font-size:11px; color:var(--text-muted);">Click any node to inspect</span>
            <div style="display:flex; gap:8px; flex-wrap:wrap; font-size:11px; color:var(--text-muted);">
              <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; border-radius:50%; background:#10b981; display:inline-block;"></span>Online</span>
              <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; border-radius:50%; background:#06b6d4; display:inline-block;"></span>Charging</span>
              <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; border-radius:50%; background:#f59e0b; display:inline-block;"></span>Islanded</span>
            </div>
          </div>
        </div>
        <div style="overflow-x:auto; -webkit-overflow-scrolling:touch;">
          ${renderTopologySVG(null)}
        </div>

        <!-- Legend -->
        <div style="display:flex; flex-wrap:wrap; gap:12px 24px; margin-top:12px; padding-top:12px; border-top:1px solid var(--border-app); font-size:12px; color:var(--text-muted);">
          ${[
            { icon: '☀️', label: 'Solar PV', color: '#f59e0b' },
            { icon: '💨', label: 'Wind Turbine', color: '#06b6d4' },
            { icon: '🔋', label: 'BESS Storage', color: '#10b981' },
            { icon: '🔌', label: 'Grid Tie', color: '#94a3b8' },
            { icon: '⚡', label: 'Substation', color: '#6366f1' },
            { icon: '🏭', label: 'Load Node', color: '#ef4444' },
            { icon: '🚗', label: 'EV Depot (V2G)', color: '#ec4899' },
            { icon: '🌐', label: 'Islanded Microgrid', color: '#f59e0b' }
          ].map(l => `
            <span style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:14px;">${l.icon}</span>
              <span style="border-bottom:2px solid ${l.color}; padding-bottom:1px;">${l.label}</span>
            </span>
          `).join('')}
        </div>
      </div>

      <!-- Edge Flow Summary -->
      ${UI.card('Power Flow Summary — All Transmission Edges', `
        <div class="table-wrapper">
          <table style="min-width:600px;">
            <thead>
              <tr>
                <th>From Node</th>
                <th>To Node</th>
                <th class="align-right">Active Power</th>
                <th class="align-center">Direction</th>
                <th class="align-center">Line Type</th>
                <th class="align-right">Loading %</th>
              </tr>
            </thead>
            <tbody>
              ${EDGES.map(e => {
                const fromN = nodeById(e.from);
                const toN = nodeById(e.to);
                const loading = Math.min(100, Math.abs(e.kw) / 8).toFixed(0);
                const loadColor = loading > 70 ? 'var(--rose)' : loading > 40 ? 'var(--amber)' : 'var(--emerald)';
                return `
                  <tr>
                    <td><span style="font-weight:600;">${NODE_ICONS[fromN.type]} ${fromN.label}</span></td>
                    <td><span style="font-weight:600;">${NODE_ICONS[toN.type]} ${toN.label}</span></td>
                    <td class="align-right" style="font-family:var(--font-mono); font-weight:700; color:${e.color};">${e.kw > 0 ? '+' : ''}${e.kw} kW</td>
                    <td class="align-center">
                      <span style="font-size:16px;">${e.kw < 0 ? '⬆️' : '➡️'}</span>
                    </td>
                    <td class="align-center">
                      <span class="badge ${e.dashed ? 'badge-amber' : e.thick ? 'badge-indigo' : 'badge-subtle'}">
                        ${e.dashed ? 'Backup' : e.thick ? 'Primary' : 'Branch'}
                      </span>
                    </td>
                    <td class="align-right">
                      <span style="font-family:var(--font-mono); font-weight:700; color:${loadColor};">${loading}%</span>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `, 'Real-time power flow — all 10 distribution edges')}

      <!-- Node Details Table -->
      ${UI.card('Node Directory — Full Asset Register', renderNodeTable(), '11 registered nodes across generation, storage, distribution, and load')}
    `;
  };

})(window.RenewAI.Views.GridTopologyMap = {});
