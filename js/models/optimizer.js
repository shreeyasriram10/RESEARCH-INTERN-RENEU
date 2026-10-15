/**
 * RenewAI Grid & Battery Optimization Solver
 * Implements Dynamic Programming (DP) state-space solver over 60 SOC levels
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  const Physics = window.RenewAI.Physics;

  /**
   * Deterministic PRNG for Monte Carlo simulation
   */
  function createRng(seed) {
    let a = seed | 0;
    return function() {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Solve Optimal Day-Ahead Energy Dispatch via Dynamic Programming
   * Solves exact multi-period problem minimizing grid import costs, degradation, and lost load
   */
  exports.solveOptimalSchedule = function(K, g, d, TAR, EXP, VOLL, DEG, TV) {
    const N = 60; // 60 discrete SOC discretization levels
    const s = (K.Emax - K.Emin) / N;
    const V = [];
    const A = [];

    // Helper: translate battery energy delta (kWh) to required inverter AC power (kW)
    const pw = deltaE => (deltaE >= 0 ? deltaE / K.ec : deltaE * K.ed);

    // Terminal boundary condition: credit battery final stored energy at rate TV
    V[24] = Float64Array.from({ length: N + 1 }, (_, i) => -TV * (K.Emin + i * s));

    // Backward Bellman recurrence: from hour 23 down to 1
    for (let h = 23; h >= 1; h--) {
      V[h] = new Float64Array(N + 1);
      A[h] = new Int16Array(N + 1);

      for (let i = 0; i <= N; i++) {
        let bestCost = 1e18;
        let bestNextIndex = i;

        for (let j = 0; j <= N; j++) {
          const power = pw((j - i) * s);
          // Inverter capacity constraint check
          if (Math.abs(power) > K.pw + 1e-9) continue;

          const step = Physics.stepEnergyFlow(K, K.Emin + i * s, power, g[h], d[h], h, TAR, EXP, VOLL, DEG);
          const totalCost = step.cost + V[h + 1][j];

          if (totalCost < bestCost) {
            bestCost = totalCost;
            bestNextIndex = j;
          }
        }
        V[h][i] = bestCost;
        A[h][i] = bestNextIndex;
      }
    }

    // Step 0: Optimize from initial state K.E0
    let bestCost0 = 1e18;
    let bestNextIndex0 = 0;

    for (let j = 0; j <= N; j++) {
      const power = pw(K.Emin + j * s - K.E0);
      if (Math.abs(power) > K.pw + 1e-9) continue;

      const step = Physics.stepEnergyFlow(K, K.E0, power, g[0], d[0], 0, TAR, EXP, VOLL, DEG);
      const totalCost = step.cost + V[1][j];

      if (totalCost < bestCost0) {
        bestCost0 = totalCost;
        bestNextIndex0 = j;
      }
    }

    // Forward path reconstruction: extract hourly battery power commands
    const ps = [Math.min(K.pw, Math.max(-K.pw, pw(K.Emin + bestNextIndex0 * s - K.E0)))];
    let currentIndex = bestNextIndex0;

    for (let h = 1; h < 24; h++) {
      const nextIndex = A[h][currentIndex];
      const p = Math.min(K.pw, Math.max(-K.pw, pw((nextIndex - currentIndex) * s)));
      ps.push(p);
      currentIndex = nextIndex;
    }

    return ps;
  };

  /**
   * Simulate Dispatch Execution & Collect Comprehensive Diagnostics
   * @param {Object} K - Battery specs
   * @param {number[]} g - Generation profile (kW)
   * @param {number[]} d - Demand profile (kW)
   * @param {number[]|null} ps - Pre-planned dispatch schedule, or null for reactive baseline
   */
  exports.simulateDispatch = function(K, g, d, ps, TAR, EXP, VOLL, DEG, TV, EF) {
    let E = K.E0;
    const records = [];
    const totals = {
      ic: 0, er: 0, up: 0, dg: 0, imp: 0, exp: 0, cu: 0, un: 0,
      c: 0, dc: 0, g: 0, d: 0, res: 0, minE: E, maxE: E, maxP: 0
    };

    for (let h = 0; h < 24; h++) {
      // If ps is provided, execute planned schedule; otherwise react to net surplus/deficit
      const p = ps ? ps[h] : (g[h] - d[h]);
      const flow = Physics.stepEnergyFlow(K, E, p, g[h], d[h], h, TAR, EXP, VOLL, DEG);

      // Verify energy balance equation: gen + discharge + import === demand + charge + export + curtail + unmet
      const residual = Math.abs((g[h] + flow.dc + flow.imp) - (d[h] + flow.c + flow.exp + flow.cu + flow.un));
      E = flow.E1;

      records.push({
        h: h,
        g: g[h],
        d: d[h],
        c: flow.c,
        dc: flow.dc,
        E: E,
        imp: flow.imp,
        exp: flow.exp,
        cu: flow.cu,
        un: flow.un,
        ic: flow.ic,
        er: flow.er,
        up: flow.up,
        dg: flow.dg,
        cost: flow.cost
      });

      for (const k of ['ic', 'er', 'up', 'dg', 'imp', 'exp', 'cu', 'un', 'c', 'dc']) {
        totals[k] += flow[k];
      }
      totals.g += g[h];
      totals.d += d[h];
      totals.res = Math.max(totals.res, residual);
      totals.minE = Math.min(totals.minE, E);
      totals.maxE = Math.max(totals.maxE, E);
      totals.maxP = Math.max(totals.maxP, flow.c, flow.dc);
    }

    totals.E = E;
    // Net operational cost including terminal energy credit
    totals.net = totals.ic + totals.up + totals.dg - totals.er - TV * (E - K.E0);
    totals.re = totals.g > 0 ? (1 - totals.cu / totals.g) : 1;
    totals.dep = totals.d > 0 ? (totals.imp / totals.d) : 0;
    totals.rel = totals.d > 0 ? (1 - totals.un / totals.d) : 1;
    totals.em = totals.imp * EF;

    return { records: records, totals: totals };
  };

  /**
   * Monte Carlo Uncertainty Stress Tester
   */
  exports.runMonteCarlo = function(K, g, d, ps, sigma, runs = 300, seed = 7, TAR, EXP, VOLL, DEG, TV, EF) {
    const rng = createRng(seed + 999);
    // Box-Muller transform for standard normal draws
    const sampleNormal = () => Math.sqrt(-2 * Math.log(rng() + 1e-12)) * Math.cos(2 * Math.PI * rng());

    const optCosts = [];
    const baseCosts = [];
    let optUnmetCount = 0;
    let baseUnmetCount = 0;

    for (let k = 0; k < runs; k++) {
      const z = sampleNormal();
      const noisyG = g.map(v => v * Math.max(0, 1 + sigma * (0.7 * z + 0.5 * sampleNormal())));
      const simOpt = exports.simulateDispatch(K, noisyG, d, ps, TAR, EXP, VOLL, DEG, TV, EF).totals;
      const simBase = exports.simulateDispatch(K, noisyG, d, null, TAR, EXP, VOLL, DEG, TV, EF).totals;

      optCosts.push(simOpt.net);
      baseCosts.push(simBase.net);

      if (simOpt.un > 0.5) optUnmetCount++;
      if (simBase.un > 0.5) baseUnmetCount++;
    }

    const calcQuantiles = arr => {
      const sorted = [...arr].sort((a, b) => a - b);
      return [
        sorted[Math.floor(0.10 * runs)], // P10
        sorted[Math.floor(0.50 * runs)], // P50 (Median)
        sorted[Math.floor(0.90 * runs)]  // P90
      ];
    };

    return {
      optQuantiles: calcQuantiles(optCosts),
      baseQuantiles: calcQuantiles(baseCosts),
      pUnmetOpt: optUnmetCount / runs,
      pUnmetBase: baseUnmetCount / runs
    };
  };

  /**
   * Run 13-day Historical Backtest Accuracy Benchmarking
   */
  exports.runBacktest = function(DS, P) {
    const n = DS.cs.length;
    const solarObs = [];
    const solarFc = [];
    const windObs = [];
    const windFc = [];

    for (let i = 0; i < n; i++) {
      solarObs.push(Physics.calcSolarPower(DS.cs[i], DS.cd[i] / 100, DS.tp[i], P.sol));
      solarFc.push(Physics.calcSolarPower(DS.cs[i], DS.fc[i] / 100, DS.tp[i], P.sol));
      windObs.push(Physics.calcWindPower(DS.ws[i] / 10, P.wind));
      windFc.push(Physics.calcWindPower(DS.fw[i] / 10, P.wind));
    }

    const computeMetrics = (fc, obs) => {
      let sumAbs = 0;
      let sumSq = 0;
      let sumAbsPersist = 0;
      let sumSqPersist = 0;
      let count = 0;

      for (let i = 24; i < n; i++) {
        const error = fc[i] - obs[i];
        const persistError = obs[i - 24] - obs[i];
        sumAbs += Math.abs(error);
        sumSq += error * error;
        sumAbsPersist += Math.abs(persistError);
        sumSqPersist += persistError * persistError;
        count++;
      }

      const mae = sumAbs / count;
      const rmse = Math.sqrt(sumSq / count);
      const persistRmse = Math.sqrt(sumSqPersist / count);
      const skill = 1 - (rmse / persistRmse);

      return { mae: mae, rmse: rmse, persistRmse: persistRmse, skill: skill };
    };

    return {
      solar: computeMetrics(solarFc, solarObs),
      wind: computeMetrics(windFc, windObs),
      demand: computeMetrics(DS.fd, DS.dm)
    };
  };

})(window.RenewAI.Optimizer = {});
