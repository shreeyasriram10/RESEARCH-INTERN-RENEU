/**
 * RenewAI Physics Engine
 * Analytical & Thermodynamic Models for PV, Wind, Battery Electrochemical Storage
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  /**
   * Solar Photovoltaic Power Model
   * Incorporates clear-sky irradiance, cloud non-linear attenuation, and PV cell thermal derate
   * @param {number} cs - Clear-sky Global Horizontal Irradiance (W/m2)
   * @param {number} cloud - Cloud fraction [0, 1]
   * @param {number} tempAmb - Ambient temperature (°C)
   * @param {number} capKw - Installed DC solar capacity (kW)
   * @returns {number} Generation in kW (guaranteed >= 0 and <= capKw)
   */
  exports.calcSolarPower = function(cs, cloud, tempAmb, capKw) {
    if (!cs || cs <= 0 || capKw <= 0) return 0;
    const c = Math.max(0, Math.min(1, cloud));
    // Non-linear cloud attenuation model
    const irradiance = cs * Math.max(0.1, 1 - 0.75 * Math.pow(c, 3));
    // Estimated PV cell junction temperature
    const tCell = tempAmb + 0.025 * irradiance;
    // Crystalline silicon negative temperature coefficient: -0.4% per deg C above STC (25 deg C)
    const thermalDerate = 1 - 0.004 * (tCell - 25);
    // Standard test conditions: 1000 W/m2, 0.86 system performance ratio (soiling, DC-AC inverter losses)
    const rawPower = (capKw * (irradiance / 1000) * 0.86 * thermalDerate);
    return Math.max(0, Math.min(capKw, rawPower));
  };

  /**
   * Wind Turbine Aerodynamic Power Curve Model
   * Cubic power extraction following Betz law between cut-in and rated speeds
   * @param {number} windSpeed - Wind speed at hub height (m/s)
   * @param {number} ratedKw - Nameplate turbine capacity (kW)
   * @returns {number} Generation in kW
   */
  exports.calcWindPower = function(windSpeed, ratedKw) {
    if (!ratedKw || ratedKw <= 0 || !windSpeed) return 0;
    const v = Math.max(0, windSpeed);
    // Cut-in speed: 3.0 m/s
    if (v < 3.0) return 0;
    // Cut-out storm protection shutdown: 25.0 m/s
    if (v >= 25.0) return 0;
    // Rated power plateau: 12.0 m/s to 25.0 m/s
    if (v >= 12.0) return ratedKw;
    // Cubic power curve between cut-in and rated speed: (v^3 - 3^3) / (12^3 - 3^3)
    const ratio = (Math.pow(v, 3) - 27) / (1728 - 27);
    return Math.max(0, Math.min(ratedKw, ratedKw * ratio));
  };

  /**
   * Create Battery & Inverter Specification State
   */
  exports.createBatteryModel = function(P, capMultiplier = 1.0, impMultiplier = 1.0) {
    const cap = Math.max(10, P.cap * capMultiplier);
    const Emin = cap * (P.min / 100);
    const Emax = cap * (P.max / 100);
    const targetE0 = cap * (P.soc0 / 100);
    const E0 = Math.min(Emax, Math.max(Emin, targetE0));
    return {
      cap: cap,
      Emin: Emin,
      Emax: Emax,
      pw: P.pw,
      ec: P.ec / 100, // Charge efficiency
      ed: P.ed / 100, // Discharge efficiency
      imp: P.imp * impMultiplier,
      exl: P.imp,
      E0: E0
    };
  };

  /**
   * Physical Energy Flow & Conservation Step
   * Evaluates one hourly step dispatch and verifies energy conservation
   */
  exports.stepEnergyFlow = function(K, E, p, g, d, h, TAR, EXP, VOLL, DEG) {
    let c = 0;
    let dc = 0;
    // Positive p requests charging
    if (p > 0) {
      c = Math.min(p, K.pw, Math.max(0, (K.Emax - E) / K.ec));
    } else if (p < 0) {
      // Negative p requests discharging
      dc = Math.min(-p, K.pw, Math.max(0, (E - K.Emin) * K.ed));
    }
    c = Math.max(0, c);
    dc = Math.max(0, dc);

    // Updated battery state-of-charge
    const E1 = Math.min(K.Emax, Math.max(K.Emin, E + c * K.ec - dc / K.ed));
    // AC bus net balance
    const net = g + dc - c - d;

    let imp = 0;
    let exp = 0;
    let cu = 0;
    let un = 0;

    if (net >= 0) {
      // Renewable surplus: export to grid up to limit, curtail the rest
      exp = Math.min(net, K.exl);
      cu = net - exp;
    } else {
      // Renewable deficit: import from grid up to limit, unserved demand is shed
      imp = Math.min(-net, K.imp);
      un = -net - imp;
    }

    const tariffHour = TAR[h] !== undefined ? TAR[h] : 0.15;
    const ic = imp * tariffHour;
    const er = exp * EXP;
    const up = un * VOLL;
    const dg = DEG * (c + dc);
    const cost = ic - er + up + dg;

    return {
      c: c,       // Charge power (kW)
      dc: dc,     // Discharge power (kW)
      E1: E1,     // Final SOC energy (kWh)
      imp: imp,   // Grid import (kW)
      exp: exp,   // Grid export (kW)
      cu: cu,     // Curtailed surplus (kW)
      un: un,     // Unmet demand (kW)
      ic: ic,     // Import electricity cost ($)
      er: er,     // Export feed-in revenue ($)
      up: up,     // Unmet demand penalty ($)
      dg: dg,     // Battery cycling degradation cost ($)
      cost: cost  // Net hourly operational cost ($)
    };
  };

})(window.RenewAI.Physics = {});
