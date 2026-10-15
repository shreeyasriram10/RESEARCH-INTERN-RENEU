/**
 * RenewAI UI Components & Notification Helpers
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  let toastTimer = null;

  /**
   * Display floating toast notification
   */
  exports.toast = function(message, duration = 2800) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.style.display = 'none';
    }, duration);
  };

  /**
   * Safe asynchronous clipboard copy with browser fallback
   */
  exports.copyToClipboard = function(text, successMessage = 'Copied to clipboard!') {
    if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => exports.toast(successMessage))
        .catch(() => exports.fallbackCopy(text, successMessage));
    } else {
      exports.fallbackCopy(text, successMessage);
    }
  };

  /**
   * Fallback execCommand copy method
   */
  exports.fallbackCopy = function(text, successMessage) {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      exports.toast(successMessage);
    } catch (e) {
      exports.toast('Clipboard write not allowed by browser.');
    }
  };

  /**
   * Number formatter with fixed fraction digits
   */
  exports.format = function(val, decimals = 0) {
    if (val === undefined || val === null || isNaN(val)) return '0';
    return (+val).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  /**
   * Math clamp
   */
  exports.clamp = function(val, min, max) {
    return Math.min(max, Math.max(min, val));
  };

  /**
   * Create KPI Card HTML
   */
  exports.kpi = function(label, value, subtext = '', statusClass = '', badgeHtml = '') {
    return `
      <div class="kpi-card">
        <div class="kpi-label">
          <span>${label}</span>
          ${badgeHtml}
        </div>
        <div class="kpi-value ${statusClass}">${value}</div>
        <div class="kpi-subtext">${subtext}</div>
      </div>
    `;
  };

  /**
   * Create Standard Card HTML
   */
  exports.card = function(title, body, subtitle = '', extraStyle = '', actionsHtml = '') {
    return `
      <div class="card" ${extraStyle}>
        <div class="card-header">
          <div>
            <div class="card-title">${title}</div>
            ${subtitle ? `<div class="card-subtitle">${subtitle}</div>` : ''}
          </div>
          ${actionsHtml ? `<div>${actionsHtml}</div>` : ''}
        </div>
        <div>${body}</div>
      </div>
    `;
  };

  /**
   * Create Status Badge HTML
   */
  exports.badge = function(text, color = 'emerald') {
    return `<span class="badge badge-${color}">${text}</span>`;
  };

})(window.RenewAI.UI = {});
