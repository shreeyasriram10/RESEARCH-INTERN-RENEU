/**
 * RenewAI View: Backend Architecture & Live API Inspector
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Backend = window.RenewAI.Backend;

  let selectedEndpointPath = '/api/v1/optimizer/dispatch';
  let lastResponse = null;

  exports.render = function(state) {
    const services = Backend.SERVICES;
    const endpoints = Backend.ENDPOINTS;
    const logs = Backend.getLogs();
    const currentEndpoint = endpoints.find(e => e.path === selectedEndpointPath) || endpoints[0];

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Backend Architecture &amp; API Inspector
            ${UI.badge('Microservices Live', 'emerald')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Inspect simulated gRPC/REST microservices, solver worker queues, and live SCADA telemetry APIs
          </p>
        </div>
      </div>

      <!-- Microservices Status Cards -->
      <div class="grid grid-cols-4 gap-md">
        ${services.map(s => `
          <div class="card">
            <div class="flex-between">
              <span class="badge badge-emerald">● ${s.status}</span>
              <span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">${s.version}</span>
            </div>
            <h3 style="font-family:var(--font-heading); font-size:14px; font-weight:700; margin-top:10px; color:var(--text-main);">
              ${s.name}
            </h3>
            <p style="font-size:12px; color:var(--text-muted); margin:4px 0 10px; line-height:1.4;">
              ${s.desc}
            </p>
            <div style="border-top:1px solid var(--border-app); padding-top:8px; font-size:11.5px; color:var(--text-muted); display:flex; justify-content:space-between;">
              <span>Protocol: <b>${s.protocol}</b></span>
              <span>Latency: <b>${s.latency}</b></span>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Interactive API Endpoint Tester -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('Interactive REST API Endpoint Workbench', `
          <div class="form-group mb-md">
            <label style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-muted);">Select Endpoint to Query:</label>
            <select onchange="RenewAI.Views.BackendView.selectEndpoint(this.value)" style="width:100%; font-family:var(--font-mono); font-size:13px;">
              ${endpoints.map(e => `
                <option value="${e.path}" ${e.path === selectedEndpointPath ? 'selected' : ''}>
                  ${e.method} ${e.path}
                </option>
              `).join('')}
            </select>
          </div>

          <div style="background:var(--bg-card-subtle); padding:12px; border-radius:var(--radius-md); border:1px solid var(--border-app); margin-bottom:14px; font-size:12.5px;">
            <p><b>Description:</b> ${currentEndpoint.desc}</p>
            <p style="color:var(--text-muted); margin-top:4px;"><b>Query Parameters:</b> <code>${currentEndpoint.params}</code></p>
          </div>

          <div class="flex-row mb-md">
            <button class="btn btn-primary" onclick="RenewAI.Views.BackendView.executeCall()">
              <span>🚀 Send Live API Request</span>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="RenewAI.Views.BackendView.copyCurl()">
              <span>Copy cURL Command</span>
            </button>
          </div>

          <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:6px;">
            cURL Request:
          </div>
          <div class="api-spec-box" style="margin-bottom:14px;">
            curl -X ${currentEndpoint.method} "https://api.renewai.internal${currentEndpoint.path}" \\<br>
            &nbsp;&nbsp;-H "Authorization: Bearer scada_token_live" \\<br>
            &nbsp;&nbsp;-H "Content-Type: application/json"
          </div>
        `, 'Simulated zero-latency local dispatch with real payloads')}

        ${UI.card('Live Server Response Inspector', `
          <div class="flex-between mb-sm">
            <div class="flex-row">
              <span class="status-badge-200">HTTP 200 OK</span>
              <span style="font-size:12px; color:var(--text-muted);" id="api-latency">
                Latency: ${lastResponse ? lastResponse.latencyMs + ' ms' : '14 ms'}
              </span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="RenewAI.Views.BackendView.copyResponse()">
              <span>Copy JSON</span>
            </button>
          </div>
          <div class="api-spec-box" id="api-response-box" style="max-height: 320px; overflow-y:auto;">
${JSON.stringify(lastResponse ? lastResponse.responsePayload : currentEndpoint.sampleResponse, null, 2)}
          </div>
        `, 'Formatted JSON schema with real-time field bindings')}
      </div>

      <!-- Real-Time Request Audit Logs -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Real-Time Backend API Audit Event Stream</div>
          <div class="card-subtitle">Showing live dispatch events, gRPC telemetry queries, and solver executions</div>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>HTTP Method</th>
                <th>Endpoint Path</th>
                <th>Status Code</th>
                <th class="align-right">Latency</th>
                <th>Response Summary</th>
              </tr>
            </thead>
            <tbody>
              ${logs.map(l => `
                <tr>
                  <td style="font-family:var(--font-mono); font-size:12px; color:var(--text-muted);">${l.timestamp}</td>
                  <td><span class="badge ${l.method === 'POST' ? 'badge-amber' : 'badge-cyan'}">${l.method}</span></td>
                  <td><code style="font-size:12.5px;">${l.path}</code></td>
                  <td><span class="status-badge-200">200 OK</span></td>
                  <td class="align-right" style="font-family:var(--font-mono); font-size:12px;">${l.latencyMs} ms</td>
                  <td style="font-size:12px; color:var(--text-muted); max-width:280px; overflow:hidden; text-overflow:ellipsis;">
                    ${JSON.stringify(l.responsePayload).slice(0, 65)}...
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  exports.selectEndpoint = function(path) {
    selectedEndpointPath = path;
    lastResponse = null;
    const App = window.RenewAI.App;
    if (App) App.render();
  };

  exports.executeCall = function() {
    lastResponse = Backend.callEndpoint(selectedEndpointPath);
    const box = document.getElementById('api-response-box');
    const lat = document.getElementById('api-latency');
    if (box) {
      box.textContent = JSON.stringify(lastResponse.responsePayload, null, 2);
    }
    if (lat) {
      lat.textContent = `Latency: ${lastResponse.latencyMs} ms`;
    }
    UI.toast(`HTTP 200 OK received from ${selectedEndpointPath} (${lastResponse.latencyMs} ms)`);
    // Re-render audit log table
    const App = window.RenewAI.App;
    if (App) App.render();
  };

  exports.copyCurl = function() {
    const cmd = `curl -X GET "https://api.renewai.internal${selectedEndpointPath}" -H "Authorization: Bearer scada_token_live"`;
    UI.copyToClipboard(cmd, 'cURL command copied to clipboard!');
  };

  exports.copyResponse = function() {
    const payload = lastResponse ? lastResponse.responsePayload : Backend.ENDPOINTS.find(e => e.path === selectedEndpointPath).sampleResponse;
    UI.copyToClipboard(JSON.stringify(payload, null, 2), 'JSON response copied to clipboard!');
  };

})(window.RenewAI.Views.BackendView = {});
