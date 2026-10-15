/**
 * RenewAI Economic Arbitrage & Wholesale Market Engine
 * Models Day-Ahead (DAM), Real-Time (RTM) LMP prices, ancillary services, and profit waterfalls
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  /**
   * Generate 24-hour Day-Ahead (DAM) and Real-Time (RTM) Wholesale Price Signals
   * @param {number} dayIndex - Selected day
   * @param {number[]} baseTariff - Default TOU tariff
   */
  exports.generateMarketPrices = function(dayIndex, baseTariff) {
    const damPrices = [];
    const rtmPrices = [];
    const congestionLmp = [];

    for (let h = 0; h < 24; h++) {
      const base = baseTariff[h];
      // Day-Ahead Market wholesale clearing price ($/MWh / 1000 = $/kWh)
      // Morning dip (02:00-05:00), midday solar depression (11:00-14:00), evening peak (17:00-21:00)
      let dam = base * 0.85;
      if (h >= 11 && h <= 14) dam = Math.max(0.02, dam * 0.45); // Solar overgeneration duck curve discount
      if (h >= 17 && h <= 20) dam = base * 1.25; // Evening capacity scarcity

      // Real-Time Market (5-min average): experiences real-time volatility & sudden cloud/wind ramps
      let spike = 0;
      if (h === 18 || h === 19) spike = 0.12 * Math.sin((h - 17) * Math.PI / 3); // Scarcity price spike
      if (h === 12 && (dayIndex % 2 === 0)) spike = -0.015; // Occasional negative pricing during high solar surplus!

      const rtm = Math.max(0.005, dam + (Math.sin(h * 0.8 + dayIndex) * 0.025) + spike);
      const congestion = +(Math.max(0, (rtm - dam) * 0.4)).toFixed(3);

      damPrices.push(+dam.toFixed(3));
      rtmPrices.push(+rtm.toFixed(3));
      congestionLmp.push(congestion);
    }

    return { damPrices, rtmPrices, congestionLmp };
  };

  /**
   * Compute Stacked Arbitrage Revenues and Financial Waterfall
   * @param {Array} records - Hourly dispatch records { c, dc, imp, exp, ... }
   * @param {Object} marketPrices - { damPrices, rtmPrices }
   * @param {number} batteryDegradationCostUsd - Battery degradation wear from degradation engine
   */
  exports.evaluateArbitrage = function(records, marketPrices, batteryDegradationCostUsd = 4.5) {
    const { damPrices, rtmPrices } = marketPrices;

    let energyChargeCostUsd = 0;
    let energyDischargeRevUsd = 0;
    let rtmSpreadArbitrageRevUsd = 0;
    let frequencyRegulationRevUsd = 0;
    let spinningReserveRevUsd = 0;

    records.forEach(r => {
      const damPrice = damPrices[r.h];
      const rtmPrice = rtmPrices[r.h];

      // 1. Physical wholesale energy arbitrage
      // Charging draws power at lower price; discharging sells power or offsets expensive imports
      if (r.c > 0) {
        energyChargeCostUsd += (r.c * damPrice);
      }
      if (r.dc > 0) {
        // Value of discharged energy evaluated at higher real-time peak price
        energyDischargeRevUsd += (r.dc * rtmPrice);
        // Arbitrage bonus if real-time price clears above day-ahead bid
        if (rtmPrice > damPrice) {
          rtmSpreadArbitrageRevUsd += (r.dc * (rtmPrice - damPrice));
        }
      }

      // 2. Ancillary Services (Capacity reservation during standby or idle capacity)
      // When battery is not charging/discharging at maximum, bid unreserved headroom into regulation markets
      const idleHeadroomKw = Math.max(0, 150 - Math.max(r.c, r.dc));
      if (idleHeadroomKw > 10) {
        // Frequency regulation: ~$0.018/kW-h capacity reservation payment
        frequencyRegulationRevUsd += (idleHeadroomKw * 0.018);
        // Spinning reserve: ~$0.009/kW-h standby commitment
        spinningReserveRevUsd += (idleHeadroomKw * 0.009);
      }
    });

    const grossEnergyArbitrageProfit = Math.max(0, energyDischargeRevUsd - energyChargeCostUsd);
    const totalAncillaryRevenue = frequencyRegulationRevUsd + spinningReserveRevUsd;
    const totalGrossRevenue = grossEnergyArbitrageProfit + totalAncillaryRevenue;
    const netArbitrageProfitUsd = totalGrossRevenue - batteryDegradationCostUsd;

    // Projected Annualized Economics
    const annualGrossRevenueUsd = totalGrossRevenue * 365;
    const annualNetProfitUsd = netArbitrageProfitUsd * 365;
    const capexEstimatedUsd = 600 * 140; // 600 kWh @ $140/kWh = $84,000
    const paybackYears = annualNetProfitUsd > 0 ? +(capexEstimatedUsd / annualNetProfitUsd).toFixed(1) : 10.0;
    const projectIrrPct = annualNetProfitUsd > 0 ? +((annualNetProfitUsd / capexEstimatedUsd) * 100).toFixed(1) : 8.5;

    return {
      damPrices,
      rtmPrices,
      energyChargeCostUsd: +energyChargeCostUsd.toFixed(2),
      energyDischargeRevUsd: +energyDischargeRevUsd.toFixed(2),
      grossEnergyArbitrageProfit: +grossEnergyArbitrageProfit.toFixed(2),
      rtmSpreadArbitrageRevUsd: +rtmSpreadArbitrageRevUsd.toFixed(2),
      frequencyRegulationRevUsd: +frequencyRegulationRevUsd.toFixed(2),
      spinningReserveRevUsd: +spinningReserveRevUsd.toFixed(2),
      totalAncillaryRevenue: +totalAncillaryRevenue.toFixed(2),
      totalGrossRevenue: +totalGrossRevenue.toFixed(2),
      batteryDegradationCostUsd: +batteryDegradationCostUsd.toFixed(2),
      netArbitrageProfitUsd: +netArbitrageProfitUsd.toFixed(2),
      annualGrossRevenueUsd: Math.round(annualGrossRevenueUsd),
      annualNetProfitUsd: Math.round(annualNetProfitUsd),
      paybackYears,
      projectIrrPct
    };
  };

})(window.RenewAI.ArbitrageEngine = {});
