/**
 * RenewAI Virtual Power Plant (VPP) Aggregation Engine
 * Aggregates and coordinates distributed energy resources (DERs) for grid flexibility and demand response
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  // 4 Distributed Energy Resource (DER) Assets in the VPP Aggregation Fleet
  const DER_ASSETS = [
    {
      id: 'der-solar-hub',
      name: 'North Solar-Storage Microgrid Hub',
      type: 'Solar PV + BESS',
      location: 'Substation Bus 12 (North)',
      solarKw: 400,
      windKw: 0,
      storageKwh: 600,
      inverterKw: 150,
      status: 'ONLINE',
      flexibilityUpKw: 150,
      flexibilityDownKw: 150,
      socPct: 62.5
    },
    {
      id: 'der-wind-farm',
      name: 'Coastal Wind & Storage Farm',
      type: 'Wind Turbine + BESS',
      location: 'West Feeder 04 (Coastal)',
      solarKw: 0,
      windKw: 300,
      storageKwh: 400,
      inverterKw: 120,
      status: 'ONLINE',
      flexibilityUpKw: 120,
      flexibilityDownKw: 120,
      socPct: 54.0
    },
    {
      id: 'der-campus-hub',
      name: 'Metro University Campus Microgrid',
      type: 'Rooftop PV + Genset + BESS',
      location: 'Central Metro Bus 08',
      solarKw: 200,
      windKw: 0,
      storageKwh: 300,
      inverterKw: 90,
      status: 'ONLINE',
      flexibilityUpKw: 140, // 90 kW BESS + 50 kW genset fast ramp
      flexibilityDownKw: 90,
      socPct: 71.0
    },
    {
      id: 'der-ev-depot',
      name: 'Transit Electric Bus Charging Hub',
      type: 'Bidirectional V2G Fleet + BESS',
      location: 'South Depot Feeder 02',
      solarKw: 50,
      windKw: 0,
      storageKwh: 250,
      inverterKw: 80,
      status: 'STANDBY',
      flexibilityUpKw: 80,
      flexibilityDownKw: 80,
      socPct: 48.0
    }
  ];

  exports.DER_ASSETS = DER_ASSETS;

  /**
   * Aggregate Fleet Metrics
   */
  exports.getFleetOverview = function() {
    let totalSolarKw = 0;
    let totalWindKw = 0;
    let totalStorageKwh = 0;
    let totalInverterKw = 0;
    let totalFlexibilityUpKw = 0;
    let totalFlexibilityDownKw = 0;
    let weightedSocSum = 0;

    DER_ASSETS.forEach(asset => {
      totalSolarKw += asset.solarKw;
      totalWindKw += asset.windKw;
      totalStorageKwh += asset.storageKwh;
      totalInverterKw += asset.inverterKw;
      totalFlexibilityUpKw += asset.flexibilityUpKw;
      totalFlexibilityDownKw += asset.flexibilityDownKw;
      weightedSocSum += (asset.socPct * asset.storageKwh);
    });

    const fleetAvgSocPct = +(weightedSocSum / totalStorageKwh).toFixed(1);

    return {
      assetCount: DER_ASSETS.length,
      totalSolarKw,
      totalWindKw,
      totalRenewableKw: totalSolarKw + totalWindKw,
      totalStorageKwh,
      totalInverterKw,
      totalFlexibilityUpKw,
      totalFlexibilityDownKw,
      fleetAvgSocPct
    };
  };

  /**
   * Simulate Virtual Power Plant 24h Aggregated Dispatch Schedule
   */
  exports.simulateFleetDispatch = function(baseSolarFc, baseWindFc, baseDemandFc) {
    const hours = 24;
    const aggregatedGen = [];
    const aggregatedStorageDischarge = [];
    const aggregatedDemandResponseAvailable = [];

    for (let h = 0; h < hours; h++) {
      // Scale base generation across aggregated fleet nameplate ratio (650 kW total solar / 400 kW base = 1.625)
      const fleetSolar = (baseSolarFc[h] || 0) * 1.625;
      const fleetWind = (baseWindFc[h] || 0) * 1.0;
      const totalGen = fleetSolar + fleetWind;
      aggregatedGen.push(+totalGen.toFixed(1));

      // Peak hours (17:00-21:00) VPP fleet dispatches coordinated battery power to grid
      let vppDischarge = 0;
      if (h >= 17 && h <= 21) {
        vppDischarge = 340 + Math.sin(h) * 45; // Up to ~385 kW aggregate injection
      } else if (h >= 10 && h <= 14) {
        vppDischarge = -280; // Aggregate fleet charging during solar overproduction
      }
      aggregatedStorageDischarge.push(+vppDischarge.toFixed(1));

      // Fast-acting Demand Response buffer available
      aggregatedDemandResponseAvailable.push(h >= 16 && h <= 22 ? 240 : 150);
    }

    return {
      aggregatedGen,
      aggregatedStorageDischarge,
      aggregatedDemandResponseAvailable
    };
  };

  /**
   * Dispatch Emergency Demand Response (DR) Event
   * Triggers simultaneous coordinated DER power injection
   */
  exports.triggerDemandResponseEvent = function(durationHours = 2, targetReductionKw = 300) {
    const timestamp = new Date().toISOString().slice(11, 19);
    return {
      eventId: 'DR-EVENT-' + Math.floor(1000 + Math.random() * 9000),
      timestamp: timestamp,
      status: 'DISPATCHED_ACTIVE',
      targetReductionKw: targetReductionKw,
      dispatchedAssets: DER_ASSETS.map(a => ({
        id: a.id,
        name: a.name,
        curtailmentContributionKw: Math.round(targetReductionKw * (a.inverterKw / 440)),
        inverterResponseMode: 'FAST_PEAK_DISCHARGE_VPP'
      })),
      gridOperatorAcknowledgment: 'CAISO Dispatch Instruction Confirmed'
    };
  };

})(window.RenewAI.VppFleet = {});
