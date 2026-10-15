/**
 * RenewAI Battery Electrochemical Degradation & State of Charge (SoC) Engine
 * Models cycle wear, calendar aging, depth-of-discharge (DoD) stress, and State of Health (SoH)
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  // LFP (Lithium Iron Phosphate) degradation parameters based on NREL BLAST & empirical cell aging models
  const SPECS = {
    nominalCapacityKwh: 600,
    cycleLifeRating: 4500,     // 4,500 80% DoD cycles to 80% SoH (end of life)
    replacementCostUsdPerKwh: 140, // $140/kWh replacement cost
    calendarLifeYears: 15,
    thermalOptimumC: 25.0,
    thermalDerateCoeff: 0.015  // +1.5% accelerated fade per deg C above 25°C
  };

  exports.SPECS = SPECS;

  /**
   * Depth of Discharge (DoD) Stress Function
   * Wöhler-like exponential damage function: higher DoD causes non-linear mechanical stress on cathode lattice
   * @param {number} dodFraction - Depth of discharge [0.0 - 1.0]
   * @returns {number} Relative damage multiplier
   */
  exports.calcDodStressMultiplier = function(dodFraction) {
    const dod = Math.max(0.05, Math.min(1.0, dodFraction));
    // Empirical exponential damage fit: damage scales ~ DoD^1.85
    return Math.pow(dod / 0.80, 1.85);
  };

  /**
   * Calculate Battery Health Metrics from 24h Hourly Dispatch Records
   * @param {Array} records - Hourly dispatch records { c, dc, E, ... }
   * @param {Object} K - Battery specs { cap, Emin, Emax, E0 }
   * @param {number} ambientTempC - Average ambient temperature
   * @param {number} historicalCycles - Prior accumulated equivalent full cycles
   */
  exports.analyzeHealth = function(records, K, ambientTempC = 25, historicalCycles = 420) {
    let totalThroughputKwh = 0;
    let minSocKwh = K.E0;
    let maxSocKwh = K.E0;

    records.forEach(r => {
      totalThroughputKwh += (r.c + r.dc);
      if (r.E < minSocKwh) minSocKwh = r.E;
      if (r.E > maxSocKwh) maxSocKwh = r.E;
    });

    // 1. Depth of Discharge for the daily cycle
    const effectiveDod = Math.max(0.1, (maxSocKwh - minSocKwh) / K.cap);
    const dodMultiplier = exports.calcDodStressMultiplier(effectiveDod);

    // 2. Daily Equivalent Full Cycles (EFC)
    // One EFC = one full charge + one full discharge = 2 * nominal capacity
    const dailyEfc = totalThroughputKwh / (2 * K.cap);

    // 3. Thermal aging multiplier (Arrhenius acceleration above 25°C)
    const tempDelta = Math.max(0, ambientTempC - SPECS.thermalOptimumC);
    const thermalStress = 1.0 + tempDelta * SPECS.thermalDerateCoeff;

    // 4. Daily Capacity Fade calculation
    // Base cycle fade per EFC = 20% total allowable fade / 4500 rated cycles
    const baseCycleFadeRate = 0.20 / SPECS.cycleLifeRating;
    const dailyCycleFadePct = dailyEfc * baseCycleFadeRate * dodMultiplier * thermalStress * 100;

    // Daily Calendar fade: (20% allowable / (15 years * 365 days))
    const dailyCalendarFadePct = (0.20 / (SPECS.calendarLifeYears * 365)) * thermalStress * 100;
    const totalDailyFadePct = dailyCycleFadePct + dailyCalendarFadePct;

    // 5. Cumulative State of Health (SoH %)
    const cumulativeFadePct = (historicalCycles * baseCycleFadeRate * 100) + totalDailyFadePct;
    const sohPct = Math.max(70.0, 100.0 - cumulativeFadePct);

    // 6. Remaining Useful Life (RUL) in days and years until 80% SoH
    const remainingAllowableFadePct = Math.max(0, sohPct - 80.0);
    const estimatedRemainingDays = totalDailyFadePct > 0 ? (remainingAllowableFadePct / totalDailyFadePct) : 3650;
    const estimatedRemainingYears = estimatedRemainingDays / 365;

    // 7. Instantaneous Degradation Cost ($/day)
    // Financial asset wear: fraction of capital battery cost consumed
    const assetReplacementCostUsd = K.cap * SPECS.replacementCostUsdPerKwh;
    const dailyDegradationCostUsd = (totalDailyFadePct / 20.0) * assetReplacementCostUsd;

    // 8. Generate 10-point DoD Stress Curve Data for UI Charting
    const dodCurve = [];
    for (let d = 10; d <= 100; d += 10) {
      const mult = exports.calcDodStressMultiplier(d / 100);
      const estCycles = Math.round(SPECS.cycleLifeRating / mult);
      dodCurve.push({ dodPct: d, damageMult: mult, expectedCycles: estCycles });
    }

    return {
      nominalCapacityKwh: K.cap,
      currentEnergyKwh: records.length ? records[records.length - 1].E : K.E0,
      sohPct: +sohPct.toFixed(2),
      effectiveDodPct: +(effectiveDod * 100).toFixed(1),
      dailyEfc: +dailyEfc.toFixed(2),
      totalThroughputKwh: +totalThroughputKwh.toFixed(1),
      totalDailyFadePct: +(totalDailyFadePct * 1000).toFixed(3), // in basis points
      cumulativeFadePct: +cumulativeFadePct.toFixed(2),
      estimatedRemainingYears: +estimatedRemainingYears.toFixed(1),
      estimatedRemainingDays: Math.round(estimatedRemainingDays),
      dailyDegradationCostUsd: +dailyDegradationCostUsd.toFixed(2),
      dodCurve: dodCurve,
      operatingTempC: +(ambientTempC + (totalThroughputKwh / (K.cap * 2)) * 3.5).toFixed(1)
    };
  };

})(window.RenewAI.BatteryDegradation = {});
