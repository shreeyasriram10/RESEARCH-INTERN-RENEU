/**
 * RenewAI View: Who It Is Used For / Stakeholder Personas & ROI
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Personas = window.RenewAI.Personas;

  let selectedPersonaId = 'grid-operator';

  exports.render = function(state) {
    const personaList = Personas.PERSONAS;
    const current = personaList.find(p => p.id === selectedPersonaId) || personaList[0];

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Target Stakeholders & User Personas
            ${UI.badge('To Whom RenewAI Is Used', 'indigo')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Tailored operational objectives, decision metrics, and ROI for 5 core energy industry roles
          </p>
        </div>
      </div>

      <!-- Persona Selector Tabs -->
      <div class="grid grid-cols-3 gap-md">
        ${personaList.map(p => {
          const isSelected = p.id === selectedPersonaId;
          return `
            <div class="card persona-card ${isSelected ? 'selected' : ''}" onclick="RenewAI.Views.Stakeholders.select('${p.id}')">
              <div class="flex-between">
                <span style="font-size:24px;">${p.icon}</span>
                <span class="badge badge-${p.badgeColor}">${p.badge}</span>
              </div>
              <h3 style="font-family:var(--font-heading); font-size:15px; font-weight:700; margin-top:10px; color:var(--text-main);">
                ${p.title}
              </h3>
              <p style="font-size:12px; color:var(--text-muted); margin:4px 0 10px; line-height:1.4;">
                ${p.organization}
              </p>
              <div style="font-size:11.5px; font-weight:600; color:#0284c7;">
                ${isSelected ? '● Active Persona Focus' : 'Click to View Operational Lens →'}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Selected Persona Deep-Dive Card -->
      <div class="card mt-md" style="border-top: 4px solid var(--border-sidebar-active, #0284c7);">
        <div class="card-header">
          <div class="card-title">
            <span style="font-size:22px; margin-right:8px;">${current.icon}</span>
            <span>${current.title} — Executive Operations Overview</span>
          </div>
          <span class="badge badge-${current.badgeColor}">${current.badge}</span>
        </div>

        <div class="grid grid-cols-3 gap-md">
          <!-- Primary Objective -->
          <div style="background:var(--bg-card-subtle); padding:16px; border-radius:var(--radius-md); border:1px solid var(--border-app);">
            <h4 style="font-size:13px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:6px;">Primary Mission</h4>
            <p style="font-size:13px; color:var(--text-main); line-height:1.5;">${current.objective}</p>
          </div>

          <!-- Industry Pain Points -->
          <div style="background:var(--bg-card-subtle); padding:16px; border-radius:var(--radius-md); border:1px solid var(--border-app);">
            <h4 style="font-size:13px; font-weight:700; text-transform:uppercase; color:var(--rose); margin-bottom:6px;">Current Industry Pain Points</h4>
            <ul style="padding-left:18px; font-size:12.5px; color:var(--text-muted); line-height:1.5;">
              ${current.painPoints.map(pt => `<li>${pt}</li>`).join('')}
            </ul>
          </div>

          <!-- How RenewAI Solves It -->
          <div style="background:var(--bg-card-subtle); padding:16px; border-radius:var(--radius-md); border:1px solid var(--border-app);">
            <h4 style="font-size:13px; font-weight:700; text-transform:uppercase; color:var(--emerald); margin-bottom:6px;">RenewAI Solution & Impact</h4>
            <ul style="padding-left:18px; font-size:12.5px; color:var(--text-main); line-height:1.5;">
              ${current.howRenewAiHelps.map(sol => `<li>${sol}</li>`).join('')}
            </ul>
          </div>
        </div>

        <!-- Custom KPI Metric Cards for this Persona -->
        <div class="grid grid-cols-3 gap-md mt-md">
          ${current.customKpis.map(k => `
            <div class="kpi-card" style="background:var(--bg-input);">
              <div class="kpi-label">${k.label}</div>
              <div class="kpi-value ${k.status}">${k.value}</div>
              <div class="kpi-subtext">Tailored to ${current.title}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Stakeholder Value Matrix Table -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Comprehensive Multi-Stakeholder Value Matrix</div>
          <div class="card-subtitle">Cross-functional business benefits delivered by RenewAI across the organization</div>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Stakeholder Role</th>
                <th>Target Organizations</th>
                <th>Primary Use Case</th>
                <th>Core Financial / Operational Metric</th>
                <th>RenewAI Module Utilized</th>
              </tr>
            </thead>
            <tbody>
              ${personaList.map(p => `
                <tr style="${p.id === selectedPersonaId ? 'background-color:rgba(2,132,199,0.06); font-weight:600;' : ''}">
                  <td><b>${p.icon} ${p.title}</b></td>
                  <td>${p.organization}</td>
                  <td>${p.badge}</td>
                  <td><span class="badge badge-emerald">${p.customKpis[0].value}</span></td>
                  <td>Command Center &amp; Optimizer</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  exports.select = function(id) {
    selectedPersonaId = id;
    const App = window.RenewAI.App;
    if (App) App.render();
  };

})(window.RenewAI.Views.Stakeholders = {});
