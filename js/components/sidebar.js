/**
 * RenewAI Left Sidebar Navigation Component
 * Modern vertical navigation with collapsible state, badges, and grouped sections
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  exports.NAV_SECTIONS = [
    {
      title: 'Overview',
      items: [
        { id: 'home', label: 'Executive Home', icon: '🏠', badge: 'Overview', requiredRoles: ['viewer','operator','admin'] },
        { id: 'commandCenter', label: 'Command Center', icon: '📊' }
      ]
    },
    {
      title: 'Forecasting & ML',
      items: [
        { id: 'forecasting', label: 'Probabilistic Forecast', icon: '☀️', badge: 'P10-P90', requiredRoles: ['viewer','operator','admin'] },
        { id: 'mlStudio', label: 'ML Model Studio', icon: '🧠', badge: 'PINN' },
        { id: 'optimizer', label: 'Grid & Battery Optimizer', icon: '⚡' }
      ]
    },
    {
      title: 'Advanced Control & DERs',
      items: [
        { id: 'vpp', label: 'Virtual Power Plant (VPP)', icon: '🌐', badge: '4 Assets', requiredRoles: ['viewer','operator','admin'] },
        { id: 'battery', label: 'Battery Degradation & SoC', icon: '🔋', badge: 'Health' },
        { id: 'arbitrage', label: 'Economic Arbitrage Engine', icon: '📈', badge: 'LMP', requiredRoles: ['operator','admin'] },
        { id: 'rl', label: 'RL Policy Control', icon: '🤖', badge: 'Agent', requiredRoles: ['admin'] }
      ]
    },
    {
      title: 'Resilience & Stakeholders',
      items: [
        { id: 'resilienceLab', label: 'Resilience Lab', icon: '🛡️' },
        { id: 'faultInjection', label: 'Fault-Injection Sandbox', icon: '⚠️', badge: 'Stress-Test' },
        { id: 'alerts', label: 'System Alerts', icon: '🔔', badgeId: 'alerts', requiredRoles: ['operator','admin'] },
        { id: 'stakeholders', label: 'Who It Is Used For', icon: '👥', badge: 'Personas' }
      ]
    },
    {
      title: 'Grid Intelligence',
      items: [
        { id: 'gridTopology', label: 'Grid Topology Map', icon: '🗺️', badge: 'Live' },
        { id: 'carbonLedger', label: 'Carbon-Credit Ledger', icon: '🌿', badge: 'ESG' }
      ]
    },
    {
      title: 'Engineering & QA',
      items: [
        { id: 'provenance', label: 'Data Provenance & Links', icon: '🔗' },
        { id: 'backend', label: 'Backend Architecture', icon: '⚙️', requiredRoles: ['admin'] },
        { id: 'tester', label: 'Automated Test Suite', icon: '🧪', badge: '15 Tests', requiredRoles: ['admin'] },
        { id: 'settings', label: 'Plant Settings', icon: '🔧', requiredRoles: ['admin'] }
      ]
    }
  ];

  /**
   * Render Sidebar HTML
   */
  /**
   * Render Sidebar HTML with role‑based filtering.
   * @param {string} activeTab - currently selected view id
   * @param {number} alertCount - number of pending alerts
   * @param {string} userRole - role of the logged‑in user (viewer|operator|admin)
   */
  exports.render = function(activeTab, alertCount = 0, userRole = 'viewer') {
    // Helper to decide if an item should be visible for the supplied role
    const hasAccess = (item) => {
      const roles = item.requiredRoles || ['viewer'];
      return roles.includes(userRole);
    };

    return `
      <div class="sidebar-header">
        <a href="#" class="brand-wrapper" onclick="RenewAI.App.navigate('home'); return false;">
          <div class="brand-icon">R</div>
          <div class="brand-text">
            Renew<span>AI</span> <span class="brand-badge">PRO</span>
          </div>
        </a>
        <button class="sidebar-toggle-btn" onclick="RenewAI.Sidebar.toggleCollapse()" title="Toggle Sidebar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
      </div>

      <div class="sidebar-nav">
        ${exports.NAV_SECTIONS.map(section => `
          <div>
            <div class="nav-section-title">${section.title}</div>
            <div style="display:flex; flex-direction:column; gap:3px;">
              ${section.items.filter(hasAccess).map(item => {
                const isActive = activeTab === item.id;
                let badgeMarkup = '';
                if (item.badgeId === 'alerts' && alertCount > 0) {
                  badgeMarkup = `<span class="nav-badge">${alertCount}</span>`;
                } else if (item.badge) {
                  badgeMarkup = `<span class="badge badge-subtle" style="margin-left:auto; font-size:10px; padding:1px 6px;">${item.badge}</span>`;
                }

                return `
                  <button 
                    class="nav-item-btn ${isActive ? 'active' : ''}" 
                    onclick="RenewAI.App.navigate('${item.id}')"
                    title="${item.label}"
                  >
                    <span class="nav-icon">${item.icon}</span>
                    <span class="nav-label">${item.label}</span>
                    ${badgeMarkup}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="sidebar-footer">
        <div class="sidebar-status-pill">
          <span class="status-dot"></span>
          <span>SCADA Grid 60 Hz Sync</span>
        </div>
      </div>
    `;
  };

  /**
   * Toggle Collapse State
   */
  exports.toggleCollapse = function() {
    const sb = document.getElementById('sidebar');
    const mw = document.getElementById('main-wrapper');
    if (!sb || !mw) return;
    const isCollapsed = sb.classList.toggle('collapsed');
    mw.classList.toggle('sidebar-collapsed', isCollapsed);
  };

})(window.RenewAI.Sidebar = {});
