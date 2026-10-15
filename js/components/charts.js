/**
 * RenewAI SVG Charting Engine
 * Renders responsive time-series, shaded confidence intervals, battery dispatch bars, and ML loss curves
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  const formatNum = (num, decimals = 0) => {
    return (+num).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  /**
   * Render Time-Series SVG Chart
   * @param {Array} seriesList - List of series objects { n, v, c, f, d, bar, lo, hi }
   * @param {Object} options - { min, max, label, decimals, height, unit }
   */
  exports.renderTimeSeries = function(seriesList, options = {}) {
    const W = 680;
    const H = options.height || 210;
    const L = 46;
    const R = 12;
    const T = 12;
    const B = 24;
    const n = 24;

    const allValues = [];
    seriesList.forEach(s => {
      if (Array.isArray(s.v)) allValues.push(...s.v);
      if (Array.isArray(s.lo)) allValues.push(...s.lo);
      if (Array.isArray(s.hi)) allValues.push(...s.hi);
    });

    const mn = options.min !== undefined ? options.min : Math.min(0, ...allValues);
    const mxVal = Math.max(...allValues);
    const mx = options.max !== undefined ? options.max : (mxVal > 0 ? mxVal * 1.08 : 1);
    const span = (mx - mn) || 1;

    const X = i => L + (i + 0.5) * (W - L - R) / n;
    const Y = v => T + (1 - (v - mn) / span) * (H - T - B);

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${options.label || 'Chart'}">`;

    // Horizontal grid lines and Y-axis text
    for (let k = 0; k <= 4; k++) {
      const v = mn + span * (k / 4);
      const yPos = Y(v);
      svg += `<line class="chart-gridline" x1="${L}" x2="${W - R}" y1="${yPos.toFixed(1)}" y2="${yPos.toFixed(1)}"/>`;
      svg += `<text class="chart-axis-text" x="${L - 6}" y="${(yPos + 3.5).toFixed(1)}" text-anchor="end">${formatNum(v, options.decimals || 0)}${options.unit ? options.unit : ''}</text>`;
    }

    // X-axis hour ticks
    for (let i = 0; i < n; i += 3) {
      svg += `<text class="chart-axis-text" x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${String(i).padStart(2, '0')}:00</text>`;
    }

    // Series rendering
    seriesList.forEach(q => {
      const pathData = vals => vals.map((y, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ');

      // Shaded Confidence Band (P10 to P90)
      if (q.lo && q.hi && q.lo.length === n && q.hi.length === n) {
        const topPath = pathData(q.lo);
        const bottomReverse = [...q.hi].reverse().map((y, i) => `L${X(23 - i).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ');
        svg += `<path d="${topPath} ${bottomReverse} Z" fill="${q.c}" opacity="0.18"/>`;
      }

      // Bar Chart Mode (Battery charge/discharge)
      if (q.bar) {
        const barWidth = ((W - L - R) / n) * 0.65;
        const zeroY = Y(0);
        q.v.forEach((v, i) => {
          const yVal = Y(v);
          const top = Math.min(yVal, zeroY);
          const height = Math.abs(yVal - zeroY);
          svg += `<rect x="${(X(i) - barWidth / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${height.toFixed(1)}" fill="${q.c}" opacity="0.85" rx="2"/>`;
        });
        return;
      }

      // Area fill under line
      if (q.f) {
        const zeroY = Y(0);
        svg += `<path d="${pathData(q.v)} L${X(23).toFixed(1)} ${zeroY.toFixed(1)} L${X(0).toFixed(1)} ${zeroY.toFixed(1)} Z" fill="${q.c}" opacity="0.14"/>`;
      }

      // Main line stroke
      const dash = q.d ? 'stroke-dasharray="5 4"' : '';
      svg += `<path d="${pathData(q.v)}" fill="none" stroke="${q.c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${dash}/>`;
    });

    svg += '</svg>';

    // Legend
    const legend = `
      <div class="chart-legend">
        ${seriesList.map(q => `
          <div class="chart-legend-item">
            <span class="chart-legend-color" style="background:${q.c}; opacity:${q.f ? 0.8 : 1}"></span>
            <span>${q.n}</span>
          </div>
        `).join('')}
      </div>
    `;

    return `<div class="chart-container">${svg}${legend}</div>`;
  };

  /**
   * Render Training Loss Curve for ML Studio
   */
  exports.renderLossCurve = function(trainLoss, valLoss) {
    const W = 580;
    const H = 190;
    const L = 42;
    const R = 12;
    const T = 12;
    const B = 22;
    const n = trainLoss.length;

    const all = [...trainLoss, ...valLoss];
    const mn = 0;
    const mx = Math.max(0.5, ...all);
    const span = mx - mn;

    const X = i => L + (i / (n - 1 || 1)) * (W - L - R);
    const Y = v => T + (1 - (v - mn) / span) * (H - T - B);

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg">`;

    // Gridlines
    for (let k = 0; k <= 3; k++) {
      const v = mn + span * (k / 3);
      const y = Y(v);
      svg += `<line class="chart-gridline" x1="${L}" x2="${W - R}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
      svg += `<text class="chart-axis-text" x="${L - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end">${v.toFixed(2)}</text>`;
    }

    // Epoch ticks
    svg += `<text class="chart-axis-text" x="${L}" y="${H - 5}" text-anchor="start">Epoch 1</text>`;
    svg += `<text class="chart-axis-text" x="${(W - R) / 2}" y="${H - 5}" text-anchor="middle">Epoch ${Math.floor(n / 2)}</text>`;
    svg += `<text class="chart-axis-text" x="${W - R}" y="${H - 5}" text-anchor="end">Epoch ${n}</text>`;

    const pathData = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');

    svg += `<path d="${pathData(trainLoss)}" fill="none" stroke="#0284c7" stroke-width="2.2" stroke-linecap="round"/>`;
    svg += `<path d="${pathData(valLoss)}" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="4 3"/>`;
    svg += '</svg>';

    const legend = `
      <div class="chart-legend">
        <div class="chart-legend-item"><span class="chart-legend-color" style="background:#0284c7"></span><span>Training Loss (MSE)</span></div>
        <div class="chart-legend-item"><span class="chart-legend-color" style="background:#f59e0b"></span><span>Validation Loss</span></div>
      </div>
    `;

    return `<div class="chart-container">${svg}${legend}</div>`;
  };

  /**
   * Render Horizontal Feature Importance Bars
   */
  exports.renderFeatureImportance = function(features) {
    return `
      <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
        ${features.map(f => `
          <div class="feature-bar-wrap">
            <div class="feature-label">${f.name}</div>
            <div class="feature-bar-bg">
              <div class="feature-bar-fill" style="width: ${(f.importance * 100).toFixed(1)}%"></div>
            </div>
            <div class="feature-val">${(f.importance * 100).toFixed(0)}%</div>
          </div>
        `).join('')}
      </div>
    `;
  };

})(window.RenewAI.Charts = {});
