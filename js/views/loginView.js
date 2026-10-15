/**
 * RenewAI View: Authentication & Role-Based Access Control (RBAC) Portal
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;

  exports.render = function(state) {
    const user = state.user || { loggedIn: false, role: 'viewer' };
    const isLoggedIn = user.loggedIn;

    return `
      <div class="login-page-container">
        <div class="mb-md flex-between flex-wrap gap-md">
          <div>
            <h2 style="font-family:var(--font-heading); font-size:24px; font-weight:800; display:flex; align-items:center; gap:10px;">
              <span>🔐 Access Control &amp; Persona Portal</span>
              ${isLoggedIn ? UI.badge('Session Active: ' + user.role.toUpperCase(), 'emerald') : UI.badge('Unauthenticated (Viewer Mode)', 'amber')}
            </h2>
            <p style="color:var(--text-muted); font-size:13px; margin-top:4px;">
              Role-Based Access Control (RBAC) for ISO dispatchers, IPP plant operators, commodity traders, and system administrators.
            </p>
          </div>
          ${isLoggedIn ? `
            <button class="btn btn-danger btn-sm" onclick="RenewAI.App.logout()">
              <span>🚪 Sign Out (${user.username || user.role})</span>
            </button>
          ` : ''}
        </div>

        ${isLoggedIn ? `
          <div class="card mb-lg" style="border-left: 4px solid var(--emerald); background: var(--bg-card);">
            <div class="flex-between flex-wrap gap-md">
              <div class="flex-row">
                <div style="width:48px; height:48px; border-radius:50%; background:var(--emerald-bg); border:1px solid var(--emerald-border); display:flex; align-items:center; justify-content:center; font-size:22px;">
                  ${user.role === 'admin' ? '🛡️' : (user.role === 'operator' ? '⚡' : '👤')}
                </div>
                <div>
                  <div style="font-size:16px; font-weight:700; color:var(--text-main);">
                    Currently logged in as <span style="color:var(--emerald);">${user.username || 'Authorized User'}</span>
                  </div>
                  <div style="font-size:12.5px; color:var(--text-muted); margin-top:2px;">
                    Assigned Role: <strong>${user.role.toUpperCase()}</strong> &bull; All role-gated sidebar navigation tabs are currently active.
                  </div>
                </div>
              </div>
              <div class="flex-row gap-sm">
                <button class="btn btn-outline btn-sm" onclick="RenewAI.App.navigate('home')">
                  <span>🏠 Return to Executive Home</span>
                </button>
                <button class="btn btn-danger btn-sm" onclick="RenewAI.App.logout()">
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        ` : ''}

        <div class="grid grid-cols-3 gap-md mb-lg">
          <!-- QUICK PERSONA 1: ADMIN -->
          <div class="card quick-role-card ${user.role === 'admin' && isLoggedIn ? 'active-role' : ''}" style="cursor:pointer;" onclick="RenewAI.App.login('Admin User', 'admin')">
            <div class="card-header" style="margin-bottom:10px;">
              <div class="card-title" style="font-size:16px;">
                <span style="font-size:22px;">🛡️</span> Administrator
              </div>
              ${UI.badge('Full Access', 'purple')}
            </div>
            <p style="font-size:12.5px; color:var(--text-muted); line-height:1.5; margin-bottom:14px;">
              Unlocks all 18 engineering, reinforcement learning, SCADA backend, fault injection, and plant parameter configuration suites.
            </p>
            <div style="font-size:11.5px; color:var(--text-main); background:var(--bg-card-subtle); padding:8px 12px; border-radius:var(--radius-sm); margin-bottom:14px; border:1px solid var(--border-app);">
              <strong>Unlocked Modules:</strong> RL Policy Control, Backend Architecture, Automated QA Tester, Plant Settings, Fault Injection.
            </div>
            <button class="btn btn-primary" style="width:100%; justify-content:center;" onclick="event.stopPropagation(); RenewAI.App.login('Admin Engineer', 'admin')">
              <span>⚡ One-Click Login as Admin</span>
            </button>
          </div>

          <!-- QUICK PERSONA 2: OPERATOR -->
          <div class="card quick-role-card ${user.role === 'operator' && isLoggedIn ? 'active-role' : ''}" style="cursor:pointer;" onclick="RenewAI.App.login('Grid Dispatcher', 'operator')">
            <div class="card-header" style="margin-bottom:10px;">
              <div class="card-title" style="font-size:16px;">
                <span style="font-size:22px;">⚡</span> Grid Operator
              </div>
              ${UI.badge('Operations', 'cyan')}
            </div>
            <p style="font-size:12.5px; color:var(--text-muted); line-height:1.5; margin-bottom:14px;">
              Designed for transmission grid dispatchers and IPP plant operators managing active dispatch, economic arbitrage, and battery limits.
            </p>
            <div style="font-size:11.5px; color:var(--text-main); background:var(--bg-card-subtle); padding:8px 12px; border-radius:var(--radius-sm); margin-bottom:14px; border:1px solid var(--border-app);">
              <strong>Unlocked Modules:</strong> Economic Arbitrage Engine, Live System Alerts, Multi-Period Dispatcher, VPP Aggregation.
            </div>
            <button class="btn btn-primary" style="width:100%; justify-content:center; background:#0284c7;" onclick="event.stopPropagation(); RenewAI.App.login('Grid Dispatcher', 'operator')">
              <span>⚡ One-Click Login as Operator</span>
            </button>
          </div>

          <!-- QUICK PERSONA 3: VIEWER / ANALYST -->
          <div class="card quick-role-card ${user.role === 'viewer' && isLoggedIn ? 'active-role' : ''}" style="cursor:pointer;" onclick="RenewAI.App.login('Energy Analyst', 'viewer')">
            <div class="card-header" style="margin-bottom:10px;">
              <div class="card-title" style="font-size:16px;">
                <span style="font-size:22px;">📊</span> Energy Analyst
              </div>
              ${UI.badge('Viewer Mode', 'emerald')}
            </div>
            <p style="font-size:12.5px; color:var(--text-muted); line-height:1.5; margin-bottom:14px;">
              Executive reporting, solar/wind probabilistic forecasts, carbon ledger auditing, and interactive grid topology exploration.
            </p>
            <div style="font-size:11.5px; color:var(--text-main); background:var(--bg-card-subtle); padding:8px 12px; border-radius:var(--radius-sm); margin-bottom:14px; border:1px solid var(--border-app);">
              <strong>Unlocked Modules:</strong> Executive Home, Forecasting P10-P90, Carbon Ledger, Grid Topology, Stakeholder Insights.
            </div>
            <button class="btn btn-outline" style="width:100%; justify-content:center;" onclick="event.stopPropagation(); RenewAI.App.login('Energy Analyst', 'viewer')">
              <span>⚡ One-Click Login as Viewer</span>
            </button>
          </div>
        </div>

        <!-- MANUAL CREDENTIAL LOGIN FORM -->
        <div class="card" style="max-width:580px; margin:0 auto;">
          <div class="card-header">
            <div>
              <div class="card-title">Custom Credential Sign-In</div>
              <div class="card-subtitle">Authenticate with user credentials or SSO credentials</div>
            </div>
          </div>

          <form id="renewai-login-form" onsubmit="RenewAI.Views.LoginView.handleFormSubmit(event)" style="display:flex; flex-direction:column; gap:16px;">
            <div>
              <label style="display:block; font-size:12.5px; font-weight:600; color:var(--text-main); margin-bottom:6px;">
                Username or Grid Operator ID
              </label>
              <input 
                id="login-username" 
                type="text" 
                placeholder="e.g. admin, operator, or your name" 
                value="${isLoggedIn ? user.username : 'admin'}" 
                required 
                style="width:100%; box-sizing:border-box; padding:10px 12px; border-radius:var(--radius-md); border:1px solid var(--border-app); background:var(--bg-input); color:var(--text-main); font-size:13px;"
              >
            </div>

            <div>
              <label style="display:block; font-size:12.5px; font-weight:600; color:var(--text-main); margin-bottom:6px;">
                Password / Access Token
              </label>
              <input 
                id="login-password" 
                type="password" 
                placeholder="Enter password (e.g. renewai2026)" 
                value="••••••••••••" 
                required 
                style="width:100%; box-sizing:border-box; padding:10px 12px; border-radius:var(--radius-md); border:1px solid var(--border-app); background:var(--bg-input); color:var(--text-main); font-size:13px;"
              >
            </div>

            <div>
              <label style="display:block; font-size:12.5px; font-weight:600; color:var(--text-main); margin-bottom:6px;">
                Security Role Clearance
              </label>
              <select 
                id="login-role-select" 
                style="width:100%; box-sizing:border-box; padding:10px 12px; border-radius:var(--radius-md); border:1px solid var(--border-app); background:var(--bg-input); color:var(--text-main); font-size:13px;"
              >
                <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrator (Full Access to all 18 tabs)</option>
                <option value="operator" ${user.role === 'operator' ? 'selected' : ''}>Grid Operator (Dispatch, Arbitrage &amp; Alerts)</option>
                <option value="viewer" ${user.role === 'viewer' ? 'selected' : ''}>Energy Analyst / Viewer (Standard Analytics)</option>
              </select>
            </div>

            <div class="flex-between flex-wrap gap-sm" style="margin-top:8px;">
              <div style="font-size:12px; color:var(--text-muted);">
                Default demo passwords accepted for all roles.
              </div>
              <button type="submit" class="btn btn-primary" style="padding:10px 20px;">
                <span>Sign In to RenewAI</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  /**
   * Handle form submission
   */
  exports.handleFormSubmit = function(event) {
    if (event && event.preventDefault) event.preventDefault();
    const usernameInput = document.getElementById('login-username');
    const roleSelect = document.getElementById('login-role-select');
    const username = (usernameInput && usernameInput.value.trim()) || 'Operator';
    const role = (roleSelect && roleSelect.value) || 'admin';
    
    RenewAI.App.login(username, role);
    RenewAI.App.navigate('home');
  };

  /**
   * Render Interactive Modal Popup
   */
  exports.renderModal = function(state) {
    const user = state.user || { loggedIn: false, role: 'viewer' };
    const isLoggedIn = user.loggedIn;

    return `
      <div class="modal-backdrop" id="login-modal-backdrop" onclick="RenewAI.App.closeLoginModal(event)">
        <div class="modal-card" onclick="event.stopPropagation()">
          <div class="modal-header">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:20px;">🔐</span>
              <div>
                <div style="font-family:var(--font-heading); font-size:16px; font-weight:700; color:var(--text-main);">
                  RenewAI Pro Authentication
                </div>
                <div style="font-size:12px; color:var(--text-muted);">
                  Select a persona or enter credentials to unlock restricted operational controls
                </div>
              </div>
            </div>
            <button class="modal-close-btn" onclick="RenewAI.App.closeLoginModal()" title="Close">&times;</button>
          </div>

          <div class="modal-body" style="padding:20px;">
            ${isLoggedIn ? `
              <div style="background:var(--emerald-bg); border:1px solid var(--emerald-border); border-radius:var(--radius-md); padding:12px 16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <div style="font-weight:700; font-size:13px; color:var(--text-main);">
                    Currently Logged In: <span style="color:var(--emerald);">${user.username}</span> (${user.role.toUpperCase()})
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted);">All role privileges are active.</div>
                </div>
                <button class="btn btn-danger btn-sm" onclick="RenewAI.App.logout()">Log Out</button>
              </div>
            ` : ''}

            <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; color:var(--text-muted); margin-bottom:10px;">
              Instant One-Click Demo Personas:
            </div>

            <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:18px;">
              <button 
                class="quick-persona-btn" 
                onclick="RenewAI.App.login('Admin Engineer', 'admin')"
              >
                <div class="quick-persona-icon">🛡️</div>
                <div style="flex:1; text-align:left;">
                  <div style="font-weight:700; font-size:13px; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                    Administrator (Full Access)
                    <span class="badge badge-purple" style="font-size:10px; padding:1px 6px;">Unlocks All 18 Views</span>
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted);">RL Agent Control, SCADA Backend, Automated QA, Plant Settings</div>
                </div>
                <span class="quick-persona-arrow">&rarr;</span>
              </button>

              <button 
                class="quick-persona-btn" 
                onclick="RenewAI.App.login('Grid Dispatcher', 'operator')"
              >
                <div class="quick-persona-icon">⚡</div>
                <div style="flex:1; text-align:left;">
                  <div style="font-weight:700; font-size:13px; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                    Grid Operator
                    <span class="badge badge-cyan" style="font-size:10px; padding:1px 6px;">Operational Dispatch</span>
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted);">Wholesale Arbitrage, Dispatch Optimizer, Alert Management</div>
                </div>
                <span class="quick-persona-arrow">&rarr;</span>
              </button>

              <button 
                class="quick-persona-btn" 
                onclick="RenewAI.App.login('Energy Analyst', 'viewer')"
              >
                <div class="quick-persona-icon">📊</div>
                <div style="flex:1; text-align:left;">
                  <div style="font-weight:700; font-size:13px; color:var(--text-main); display:flex; align-items:center; gap:6px;">
                    Energy Analyst / Viewer
                    <span class="badge badge-emerald" style="font-size:10px; padding:1px 6px;">Standard Analytics</span>
                  </div>
                  <div style="font-size:11.5px; color:var(--text-muted);">Weather Forecasting, Carbon Ledger, Grid Topology, VPP Fleet</div>
                </div>
                <span class="quick-persona-arrow">&rarr;</span>
              </button>
            </div>

            <div style="text-align:center; position:relative; margin:16px 0;">
              <hr style="border:0; border-top:1px solid var(--border-app);">
              <span style="position:absolute; top:-9px; left:50%; transform:translateX(-50%); background:var(--bg-card); padding:0 10px; font-size:11px; color:var(--text-muted);">
                OR CUSTOM SIGN-IN
              </span>
            </div>

            <form onsubmit="RenewAI.Views.LoginView.handleModalSubmit(event)" style="display:flex; flex-direction:column; gap:12px;">
              <div>
                <label style="display:block; font-size:12px; font-weight:600; color:var(--text-main); margin-bottom:4px;">
                  Username
                </label>
                <input 
                  id="modal-username" 
                  type="text" 
                  placeholder="e.g. admin or operator" 
                  value="${isLoggedIn ? user.username : 'admin'}" 
                  required 
                  style="width:100%; box-sizing:border-box; padding:8px 10px; border-radius:var(--radius-md); border:1px solid var(--border-app); background:var(--bg-input); color:var(--text-main); font-size:13px;"
                >
              </div>

              <div>
                <label style="display:block; font-size:12px; font-weight:600; color:var(--text-main); margin-bottom:4px;">
                  Role Clearance
                </label>
                <select 
                  id="modal-role-select" 
                  style="width:100%; box-sizing:border-box; padding:8px 10px; border-radius:var(--radius-md); border:1px solid var(--border-app); background:var(--bg-input); color:var(--text-main); font-size:13px;"
                >
                  <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrator (Full Access)</option>
                  <option value="operator" ${user.role === 'operator' ? 'selected' : ''}>Grid Operator (Dispatch &amp; Arbitrage)</option>
                  <option value="viewer" ${user.role === 'viewer' ? 'selected' : ''}>Analyst / Viewer</option>
                </select>
              </div>

              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="RenewAI.App.closeLoginModal()">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Log In</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
  };

  /**
   * Handle modal form submission
   */
  exports.handleModalSubmit = function(event) {
    if (event && event.preventDefault) event.preventDefault();
    const usernameInput = document.getElementById('modal-username');
    const roleSelect = document.getElementById('modal-role-select');
    const username = (usernameInput && usernameInput.value.trim()) || 'Admin User';
    const role = (roleSelect && roleSelect.value) || 'admin';
    
    RenewAI.App.login(username, role);
    RenewAI.App.closeLoginModal();
  };

})(window.RenewAI.Views.LoginView = {});
