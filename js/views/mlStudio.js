/**
 * RenewAI View: Machine Learning Model Studio
 * Multi-model comparison, feature importance, and interactive training simulator
 */

window.RenewAI = window.RenewAI || {};
window.RenewAI.Views = window.RenewAI.Views || {};

(function(exports) {
  'use strict';

  const UI = window.RenewAI.UI;
  const Charts = window.RenewAI.Charts;
  const ML = window.RenewAI.ML;

  // Local state for ML training animation
  let trainingState = {
    isTraining: false,
    history: null,
    epochs: 35,
    lr: 0.001
  };

  exports.render = function(state) {
    const activeModel = state.activeModel || 'pinn';
    const metrics = ML.MODEL_METRICS;
    const featuresSolar = ML.FEATURE_IMPORTANCE.solar;
    const featuresWind = ML.FEATURE_IMPORTANCE.wind;

    // Default loss curves if not trained yet
    if (!trainingState.history) {
      trainingState.history = ML.simulateTraining({ epochs: 35, lr: 0.001 });
    }

    const lossChart = Charts.renderLossCurve(trainingState.history.trainLoss, trainingState.history.valLoss);

    return `
      <div class="mb-md flex-between flex-wrap gap-md">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:22px; font-weight:800; display:flex; align-items:center; gap:10px;">
            Machine Learning Model Studio
            ${UI.badge('Multi-Model ML Architecture', 'purple')}
          </h2>
          <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">
            Physics-informed neural networks, gradient boosted trees, and temporal sequence models
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-secondary btn-sm" onclick="RenewAI.App.navigate('tester')">
            <span>🧪 Open Automated Test Suite</span>
          </button>
        </div>
      </div>

      <!-- Model Selector Cards -->
      <div class="grid grid-cols-4 gap-md">
        ${Object.keys(metrics).map(key => {
          const m = metrics[key];
          const isSelected = activeModel === key;
          return `
            <div class="card persona-card ${isSelected ? 'selected' : ''}" onclick="RenewAI.App.setModel('${key}')">
              <div class="flex-between">
                <span class="badge ${isSelected ? 'badge-emerald' : 'badge-subtle'}">${isSelected ? 'Active Model ✓' : 'Select'}</span>
                <span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">${m.latencyMs} ms</span>
              </div>
              <h3 style="font-family:var(--font-heading); font-size:15px; font-weight:700; margin-top:10px; color:var(--text-main);">
                ${m.name}
              </h3>
              <p style="font-size:12px; color:var(--text-muted); margin:4px 0 12px; line-height:1.4;">
                ${m.desc}
              </p>
              <div style="border-top:1px solid var(--border-app); padding-top:8px; display:flex; justify-content:space-between; font-size:11.5px;">
                <span>Solar RMSE: <b>${m.solarRmse} kW</b></span>
                <span>Wind R²: <b>${m.windR2}</b></span>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Feature Importance & Performance Table -->
      <div class="grid grid-cols-2 gap-md mt-md">
        ${UI.card('Feature Importance Rankings (SHAP / Gini Impurity)', `
          <div>
            <h4 style="font-size:13px; font-weight:700; color:var(--solar); margin-bottom:6px;">Solar Irradiance Predictors</h4>
            ${Charts.renderFeatureImportance(featuresSolar)}
            
            <h4 style="font-size:13px; font-weight:700; color:var(--wind); margin-top:16px; margin-bottom:6px;">Wind Kinetic Predictors</h4>
            ${Charts.renderFeatureImportance(featuresWind)}
          </div>
        `, 'Calculated across 14-day rolling feature matrix')}

        ${UI.card('Interactive Model Fine-Tuning & Loss Convergence', `
          <div class="grid grid-cols-2 gap-md mb-md">
            <label class="form-group">
              Training Epochs: <b id="val-epochs">${trainingState.epochs}</b>
              <input type="range" min="15" max="80" step="5" value="${trainingState.epochs}" oninput="document.getElementById('val-epochs').textContent=this.value; RenewAI.Views.MLStudio.setEpochs(+this.value)">
            </label>
            <label class="form-group">
              Learning Rate (Adam):
              <select onchange="RenewAI.Views.MLStudio.setLr(+this.value)">
                <option value="0.0005" ${trainingState.lr === 0.0005 ? 'selected' : ''}>0.0005 (Fine)</option>
                <option value="0.001" ${trainingState.lr === 0.001 ? 'selected' : ''}>0.001 (Standard)</option>
                <option value="0.005" ${trainingState.lr === 0.005 ? 'selected' : ''}>0.005 (Aggressive)</option>
              </select>
            </label>
          </div>
          <div class="flex-row mb-sm">
            <button class="btn btn-primary btn-sm" id="btn-train" onclick="RenewAI.Views.MLStudio.runTrain()">
              <span>🚀 Train / Fine-Tune Model</span>
            </button>
            <span id="train-status" style="font-size:12px; color:var(--text-muted);">Status: Ready for training</span>
          </div>
          <div id="loss-chart-box">
            ${lossChart}
          </div>
        `, 'Live neural network optimization simulator')}
      </div>

      <!-- Comprehensive Benchmark Grid -->
      <div class="card mt-md">
        <div class="card-header">
          <div class="card-title">Model Architecture Comparison & Evaluation Metrics</div>
          <div class="card-subtitle">Benchmarked against 336 hourly test observations</div>
        </div>
        <div class="table-wrapper">
          <table style="min-width: 700px;">
            <thead>
              <tr>
                <th>Model Architecture</th>
                <th>Paradigm</th>
                <th class="align-right">Solar MAE</th>
                <th class="align-right">Solar RMSE</th>
                <th class="align-right">Solar R²</th>
                <th class="align-right">Wind MAE</th>
                <th class="align-right">Wind RMSE</th>
                <th class="align-right">Latency</th>
                <th class="align-center">Action</th>
              </tr>
            </thead>
            <tbody>
              ${Object.keys(metrics).map(k => {
                const item = metrics[k];
                const isSelected = activeModel === k;
                return `
                  <tr style="${isSelected ? 'background-color:rgba(2,132,199,0.06); font-weight:600;' : ''}">
                    <td><b>${item.name}</b> ${isSelected ? '★' : ''}</td>
                    <td><span class="badge badge-subtle">${item.type}</span></td>
                    <td class="align-right">${item.solarMae} kW</td>
                    <td class="align-right">${item.solarRmse} kW</td>
                    <td class="align-right">${item.solarR2}</td>
                    <td class="align-right">${item.windMae} kW</td>
                    <td class="align-right">${item.windRmse} kW</td>
                    <td class="align-right">${item.latencyMs} ms</td>
                    <td class="align-center">
                      <button class="btn ${isSelected ? 'btn-success' : 'btn-secondary'} btn-sm" onclick="RenewAI.App.setModel('${k}')">
                        ${isSelected ? 'Active' : 'Switch Model'}
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  exports.setEpochs = function(e) {
    trainingState.epochs = e;
  };

  exports.setLr = function(lr) {
    trainingState.lr = lr;
  };

  exports.runTrain = function() {
    const btn = document.getElementById('btn-train');
    const status = document.getElementById('train-status');
    if (btn) btn.disabled = true;
    if (status) status.textContent = 'Training in progress... calculating backpropagation';

    setTimeout(() => {
      trainingState.history = ML.simulateTraining({ epochs: trainingState.epochs, lr: trainingState.lr });
      const chartBox = document.getElementById('loss-chart-box');
      if (chartBox) {
        chartBox.innerHTML = Charts.renderLossCurve(trainingState.history.trainLoss, trainingState.history.valLoss);
      }
      if (btn) btn.disabled = false;
      if (status) status.textContent = `Completed ${trainingState.epochs} epochs · Final Val Loss: ${trainingState.history.valLoss[trainingState.history.valLoss.length - 1].toFixed(3)}`;
      UI.toast(`Model fine-tuning complete! Validation loss converged to ${trainingState.history.valLoss[trainingState.history.valLoss.length - 1].toFixed(3)}`);
    }, 400);
  };

})(window.RenewAI.Views.MLStudio = {});
