/**
 * RenewAI Master Application Controller & State Store
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  const Dataset = window.RenewAI.Dataset;
  const Physics = window.RenewAI.Physics;
  const ML = window.RenewAI.ML;
  const Optimizer = window.RenewAI.Optimizer;
  const UI = window.RenewAI.UI;
  const Sidebar = window.RenewAI.Sidebar;
  const Views = window.RenewAI.Views;

  // Global Application State
  const state = {
    P: { ...Dataset.P_DEFAULT },
    activeTab: 'home', // Opens on Executive Home Page
    activeModel: 'pinn',
    LB: { sol: 50, wind: 40, spk: 25, imp: 60, cap: 100, sg: 10 },
    runs: [],
    acknowledgedAlerts: new Set(),
    alerts: [],
    user: { loggedIn: false, role: 'viewer' },
    D: {}
  };

  exports.state = state;

  /**
   * Recompute Physics, ML Predictions, and Dynamic Programming Optimization
   */
  exports.build = function() {
    const P = state.P;
    const DS = Dataset.DS;
    const TAR = Dataset.TAR;
    const EXP = Dataset.EXP;
    const VOLL = Dataset.VOLL;
    const DEG = Dataset.DEG;
    const TV = Dataset.TV;
    const EF = Dataset.EF;

    // 1. Run Machine Learning / Physics Inference with selected engine
    const preds = ML.predict(state.activeModel, DS, P.day, P);

    // 2. Build Daily Operational Telemetry Context
    state.D.sF = preds.solarForecast;
    state.D.sA = preds.solarObs;
    state.D.sC = preds.solarClearSky;
    state.D.wF = preds.windForecast;
    state.D.wAk = preds.windObs;
    state.D.dem = preds.demandForecast;
    state.D.dAct = preds.demandObs;
    state.D.g = preds.genForecast;

    // 3. Create Battery Model
    state.D.K = Physics.createBatteryModel(P, 1.0, 1.0);

    // 4. Solve Optimal Multi-Period Schedule via Dynamic Programming
    state.D.ps = Optimizer.solveOptimalSchedule(state.D.K, state.D.g, state.D.dem, TAR, EXP, VOLL, DEG, TV);

    // 5. Simulate Forward Dispatches (Optimized vs Baseline)
    state.D.o = Optimizer.simulateDispatch(state.D.K, state.D.g, state.D.dem, state.D.ps, TAR, EXP, VOLL, DEG, TV, EF);
    state.D.b = Optimizer.simulateDispatch(state.D.K, state.D.g, state.D.dem, null, TAR, EXP, VOLL, DEG, TV, EF);

    // 6. Compute 13-day Historical Backtest Metrics
    const backtest = Optimizer.runBacktest(DS, P);
    state.D.ms = backtest.solar;
    state.D.mw = backtest.wind;
    state.D.md = backtest.demand;

    // 7. Generate Real-time Diagnostic Alerts
    const alerts = [];
    const R = state.D.o.records;
    const t = state.D.o.totals;

    R.filter(r => r.un > 0.5).forEach(r => {
      alerts.push({
        id: 'unmet-' + r.h,
        sev: 'critical',
        h: r.h,
        m: `Grid Capacity Exhausted: ${UI.format(r.un, 1)} kWh critical load unserved at hour ${r.h}:00`
      });
    });

    const lowSoc = R.find(r => r.E <= state.D.K.Emin + 0.05 * state.D.K.cap);
    if (lowSoc) {
      alerts.push({
        id: 'soc-floor',
        sev: 'warning',
        h: lowSoc.h,
        m: `Battery Reserve Limit: SOC near reserve floor (${UI.format((lowSoc.E / state.D.K.cap) * 100, 0)}%)`
      });
    }

    if (t.dep > 0.50) {
      alerts.push({
        id: 'high-import',
        sev: 'warning',
        h: 0,
        m: `High Grid Dependence: ${UI.format(t.dep * 100, 1)}% of total facility energy imported from grid`
      });
    }

    const cloudDrops = state.D.sF.map((v, h) => (state.D.sC[h] > 0.25 * P.sol && v < 0.50 * state.D.sC[h] ? h : -1)).filter(h => h >= 0);
    if (cloudDrops.length) {
      alerts.push({
        id: 'cloud-drop',
        sev: 'warning',
        h: cloudDrops[0],
        m: `Cloud Attenuation Alert: Solar output < 50% clear-sky potential during hours: ${cloudDrops.map(h => h + ':00').join(', ')}`
      });
    }

    alerts.push({
      id: 'telemetry-status',
      sev: 'info',
      h: 0,
      m: 'SCADA Interconnection Status: Benchmark dataset connected with zero dropped packets.'
    });

    state.alerts = alerts;
  };

  /**
   * Run Resilience Stress Simulation
   */
  exports.runLab = function(runName) {
    const P = state.P;
    const D = state.D;
    const LB = state.LB;
    const TAR = Dataset.TAR;
    const EXP = Dataset.EXP;
    const VOLL = Dataset.VOLL;
    const DEG = Dataset.DEG;
    const TV = Dataset.TV;
    const EF = Dataset.EF;

    const K2 = Physics.createBatteryModel(P, LB.cap / 100, LB.imp / 100);
    const perturbedG = D.sA.map((v, h) => v * (1 - LB.sol / 100) + D.wAk[h] * (1 - LB.wind / 100));
    const perturbedD = D.dAct.map((v, h) => (h >= 17 && h <= 21 ? v * (1 + LB.spk / 100) : v));

    const simOpt = Optimizer.simulateDispatch(K2, perturbedG, perturbedD, D.ps, TAR, EXP, VOLL, DEG, TV, EF);
    const simBase = Optimizer.simulateDispatch(K2, perturbedG, perturbedD, null, TAR, EXP, VOLL, DEG, TV, EF);
    const mc = Optimizer.runMonteCarlo(K2, perturbedG, perturbedD, D.ps, LB.sg / 100, 300, P.seed, TAR, EXP, VOLL, DEG, TV, EF);

    D.lab = {
      g: perturbedG,
      d: perturbedD,
      K2: K2,
      o: simOpt,
      b: simBase,
      mc: mc
    };

    state.runs.push({
      name: runName || `Run ${state.runs.length + 1}`,
      L: { ...LB },
      o: simOpt.totals,
      b: simBase.totals,
      mc: mc
    });

    if (state.runs.length > 8) state.runs.shift();
  };

  /**
   * Render Active Page View
   */
  exports.render = function() {
    // 1. Render Left Sidebar
    const sb = document.getElementById('sidebar');
    const unacknowledgedCount = state.alerts.filter(a => !state.acknowledgedAlerts.has(a.id)).length;
    if (sb) {
      sb.innerHTML = Sidebar.render(state.activeTab, unacknowledgedCount, state.user.role);
    }

    // 2. Render Header Controls
    const daySelect = document.getElementById('header-day-select');
    if (daySelect) {
      daySelect.innerHTML = [...Array(14).keys()].map(i => {
        return `<option value="${i}" ${i === state.P.day ? 'selected' : ''}>${Dataset.getDayLabel(i)}</option>`;
      }).join('');
      daySelect.value = state.P.day;
    }

    const titleEl = document.getElementById('header-active-page-title');
    if (titleEl) {
      let pageTitle = 'Executive Home';
      Sidebar.NAV_SECTIONS.forEach(sec => {
        const found = sec.items.find(i => i.id === state.activeTab);
        if (found) pageTitle = found.label;
      });
      titleEl.textContent = pageTitle;
    }

    // Render Header User Slot
    const userSlot = document.getElementById('header-user-slot');
    if (userSlot) {
      if (state.user && state.user.loggedIn) {
        // Username/role come from a free-text login field and localStorage: escape before inserting as HTML
        const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
        const uname = esc(state.user.username);
        const urole = esc(state.user.role);
        userSlot.innerHTML = `
          <div class="user-profile-badge" onclick="RenewAI.App.showLogin()" title="Logged in as ${uname} (${urole.toUpperCase()}). Click to switch role.">
            <span class="user-role-dot role-${urole}"></span>
            <span class="user-name">${uname}</span>
            <span class="user-role-tag">${urole.toUpperCase()}</span>
          </div>
          <button class="btn-logout" onclick="RenewAI.App.logout()" title="Sign Out">Sign Out</button>
        `;
      } else {
        userSlot.innerHTML = `
          <button class="btn-login" onclick="RenewAI.App.showLogin()" aria-label="Sign In" title="Sign In">
            <span>👤 Sign In</span>
          </button>
        `;
      }
    }

    // 3. Render Content Area View
    const content = document.getElementById('content-area');
    if (!content) return;

    switch (state.activeTab) {
      case 'home':
        content.innerHTML = Views.HomeView.render(state);
        break;
      case 'commandCenter':
        content.innerHTML = Views.CommandCenter.render(state);
        break;
      case 'forecasting':
        content.innerHTML = Views.Forecasting.render(state);
        break;
      case 'mlStudio':
        content.innerHTML = Views.MLStudio.render(state);
        break;
      case 'optimizer':
        content.innerHTML = Views.OptimizerView.render(state);
        break;
      case 'vpp':
        content.innerHTML = Views.VppView.render(state);
        break;
      case 'battery':
        content.innerHTML = Views.BatteryView.render(state);
        break;
      case 'arbitrage':
        content.innerHTML = Views.ArbitrageView.render(state);
        break;
      case 'rl':
        content.innerHTML = Views.RLView.render(state);
        break;
      case 'resilienceLab':
        content.innerHTML = Views.ResilienceLab.render(state);
        break;
      case 'alerts':
        content.innerHTML = Views.AlertsView.render(state);
        break;
      case 'stakeholders':
        content.innerHTML = Views.Stakeholders.render(state);
        break;
      case 'provenance':
        content.innerHTML = Views.ProvenanceView.render(state);
        break;
      case 'backend':
        content.innerHTML = Views.BackendView.render(state);
        break;
      case 'tester':
        content.innerHTML = Views.TesterView.render(state);
        break;
      case 'settings':
        content.innerHTML = Views.SettingsView.render(state);
        break;
      case 'faultInjection':
        content.innerHTML = Views.FaultInjection.render(state);
        break;
      case 'login':
        content.innerHTML = Views.LoginView.render(state);
        break;
      case 'carbonLedger':
        content.innerHTML = Views.CarbonLedger.render(state);
        break;
      case 'gridTopology':
        content.innerHTML = Views.GridTopologyMap.render(state);
        break;
      default:
        content.innerHTML = Views.HomeView.render(state);
    }
  };

  /**
   * Router Navigation
   */
  exports.navigate = function(tabId) {
    state.activeTab = tabId;
    exports.render();
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  /**
   * Model Engine Switcher
   */
  exports.setModel = function(modelKey) {
    state.activeModel = modelKey;
    exports.build();
    exports.render();
    UI.toast(`Switched forecast engine to: ${ML.MODEL_METRICS[modelKey].name}`);
  };

  /**
   * Day Selector Handler
   */
  exports.setDay = function(dayIndex) {
    state.P.day = +dayIndex;
    state.D.lab = null;
    exports.build();
    exports.render();
    UI.toast(`Loaded weather day: ${Dataset.getDayLabel(state.P.day)}`);
  };

  /**
   * Parameter Update & Clamping
   */
  exports.updateParam = function(key, val) {
    const f = Dataset.PARAM_FIELDS.find(x => x.id === key);
    if (!f) return;
    const clamped = UI.clamp(+val || f.min, f.min, f.max);
    if (clamped !== +val) {
      UI.toast(`${f.label} clamped to allowed range [${f.min} – ${f.max}]`);
    }
    state.P[key] = clamped;

    if (state.P.min >= state.P.max - 5) {
      state.P.min = Math.max(0, state.P.max - 10);
      UI.toast('Min SOC reserve adjusted below Max SOC ceiling.');
    }

    state.D.lab = null;
    exports.build();
    exports.render();
  };

  /**
   * Reset Parameters
   */
  exports.resetParams = function() {
    state.P = { ...Dataset.P_DEFAULT, day: state.P.day };
    state.D.lab = null;
    exports.build();
    exports.render();
    UI.toast('Plant configuration reset to baseline defaults.');
  };

  /**
   * Disturbance Sliders Update
   */
  exports.updateDisturbance = function(key, val) {
    state.LB[key] = +val;
  };

  /**
   * Resilience Presets
   */
  exports.applyPreset = function(type) {
    if (type === 'favorable') {
      state.LB = { sol: -10, wind: -20, spk: 0, imp: 100, cap: 100, sg: 8 };
      exports.runLab('Favorable');
    } else if (type === 'adverse') {
      state.LB = { sol: 70, wind: 50, spk: 30, imp: 50, cap: 80, sg: 30 };
      exports.runLab('Adverse Storm');
    } else {
      state.LB = { sol: 0, wind: 0, spk: 0, imp: 100, cap: 100, sg: 10 };
      exports.runLab('Expected');
    }
    exports.render();
  };

  exports.clearRuns = function() {
    state.runs = [];
    exports.render();
  };

  exports.toggleAlertAck = function(alertId) {
    if (state.acknowledgedAlerts.has(alertId)) {
      state.acknowledgedAlerts.delete(alertId);
    } else {
      state.acknowledgedAlerts.add(alertId);
    }
    exports.render();
  };

  /**
   * Access Portal & Login Management
   */
  exports.showLogin = function() {
    const modalContainer = document.getElementById('login-modal-container');
    if (modalContainer && Views.LoginView && typeof Views.LoginView.renderModal === 'function') {
      modalContainer.innerHTML = Views.LoginView.renderModal(state);
    } else {
      exports.navigate('login');
    }
  };

  exports.closeLoginModal = function(e) {
    if (e && e.target && e.target.id !== 'login-modal-backdrop' && !e.target.classList.contains('modal-close-btn') && !e.target.closest('.modal-close-btn') && e.type === 'click' && e.currentTarget !== e.target) {
      return;
    }
    const modalContainer = document.getElementById('login-modal-container');
    if (modalContainer) modalContainer.innerHTML = '';
  };

  // Strip HTML-significant characters: the username is free text and is rendered via innerHTML in several views
  const cleanText = (s) => String(s == null ? '' : s).replace(/[<>"'&`]/g, '').slice(0, 64);
  const ROLES = ['viewer', 'operator', 'admin'];

  exports.login = function(username, role) {
    state.user = {
      loggedIn: true,
      username: cleanText(username) || 'Administrator',
      role: ROLES.includes(role) ? role : 'admin'
    };
    try {
      localStorage.setItem('renewai_user', JSON.stringify(state.user));
    } catch(e) {}
    exports.closeLoginModal();
    exports.render();
    UI.toast(`Signed in as ${state.user.username} (${state.user.role.toUpperCase()} clearance)`);
  };

  exports.logout = function() {
    state.user = {
      loggedIn: false,
      role: 'viewer',
      username: 'guest'
    };
    try {
      localStorage.removeItem('renewai_user');
    } catch(e) {}
    
    // Check if current tab requires higher role
    const currentSection = Sidebar.NAV_SECTIONS.flatMap(s => s.items).find(i => i.id === state.activeTab);
    if (currentSection && currentSection.requiredRoles && !currentSection.requiredRoles.includes('viewer')) {
      state.activeTab = 'home';
    }
    exports.closeLoginModal();
    exports.render();
    UI.toast('Signed out. Switched to Guest / Viewer mode.');
  };

  /**
   * Theme Switcher
   */
  exports.toggleTheme = function() {
    const root = document.documentElement;
    const isDark = root.dataset.theme === 'dark' || (!root.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const newTheme = isDark ? 'light' : 'dark';
    root.dataset.theme = newTheme;
    try { localStorage.setItem('renewai_theme', newTheme); } catch(e) {}
    UI.toast(`Switched to ${newTheme} mode`);
  };

  /**
   * App Initialization
   */
  exports.init = function() {
    try {
      const savedTheme = localStorage.getItem('renewai_theme');
      if (savedTheme) document.documentElement.dataset.theme = savedTheme;
    } catch(e) {}

    try {
      const savedUser = localStorage.getItem('renewai_user');
      if (savedUser) {
        const u = JSON.parse(savedUser);
        state.user = {
          loggedIn: !!(u && u.loggedIn),
          username: cleanText(u && u.username) || 'guest',
          role: ROLES.includes(u && u.role) ? u.role : 'viewer'
        };
      }
    } catch(e) {}

    // Allow clicking backdrop or pressing Escape to close modal
    window.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') exports.closeLoginModal();
    });

    exports.build();
    exports.render();
  };

  // Auto-boot on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', exports.init);
  } else {
    exports.init();
  }

})(window.RenewAI.App = {});

// Global shortcut fallback
window.showLogin = function() {
  if (window.RenewAI && window.RenewAI.App && typeof window.RenewAI.App.showLogin === 'function') {
    window.RenewAI.App.showLogin();
  }
};
