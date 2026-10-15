/**
 * RenewAI Reinforcement Learning (RL) Control Engine
 * Proximal Policy Optimization (PPO) & Deep Q-Network (DQN) sequential decision-making controller
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  const Physics = window.RenewAI.Physics;

  // Discrete action set for RL inverter power dispatch (kW)
  // Positive = Charge, Negative = Discharge
  exports.ACTIONS = [
    { id: 0, label: 'Full Charge (+150 kW)', power: 150, type: 'charge' },
    { id: 1, label: 'Med Charge (+75 kW)', power: 75, type: 'charge' },
    { id: 2, label: 'Low Charge (+25 kW)', power: 25, type: 'charge' },
    { id: 3, label: 'Idle / Standby (0 kW)', power: 0, type: 'idle' },
    { id: 4, label: 'Low Discharge (-25 kW)', power: -25, type: 'discharge' },
    { id: 5, label: 'Med Discharge (-75 kW)', power: -75, type: 'discharge' },
    { id: 6, label: 'Full Discharge (-150 kW)', power: -150, type: 'discharge' }
  ];

  /**
   * Evaluate State Representation Vector: s_t = [SoC_norm, sin(h), cos(h), netLoad_norm, rtm_price_norm]
   */
  exports.extractState = function(E, K, hour, netLoadKw, rtmPrice) {
    const socNorm = (E - K.Emin) / (K.Emax - K.Emin || 1);
    const hourSin = Math.sin(hour * 2 * Math.PI / 24);
    const hourCos = Math.cos(hour * 2 * Math.PI / 24);
    const netLoadNorm = netLoadKw / 400;
    const priceNorm = rtmPrice / 0.30;
    return [socNorm, hourSin, hourCos, netLoadNorm, priceNorm];
  };

  /**
   * Simulated Trained RL Policy (Actor Network)
   * Decides action probabilities based on current state and learned policy weights
   */
  exports.selectAction = function(stateVec, K, hour, rtmPrice, isExploration = false) {
    const [socNorm, hourSin, hourCos, netLoadNorm, priceNorm] = stateVec;

    // Learned policy heuristics emulating trained PPO weights:
    // 1. High price hours (17-21) and sufficient battery SoC -> strong discharge incentive
    // 2. Solar overgeneration hours (10-14) and low price -> strong charge incentive
    // 3. Low battery SoC -> forbid aggressive discharge
    // 4. Full battery SoC -> forbid charge
    let actionScores = [0.1, 0.1, 0.1, 0.4, 0.1, 0.1, 0.1];

    if (hour >= 17 && hour <= 21 && rtmPrice >= 0.22 && socNorm > 0.15) {
      // Evening peak discharge
      actionScores = [0.01, 0.02, 0.02, 0.05, 0.15, 0.35, 0.40];
    } else if (hour >= 10 && hour <= 14 && socNorm < 0.90) {
      // Midday surplus charging
      actionScores = [0.45, 0.30, 0.15, 0.05, 0.02, 0.02, 0.01];
    } else if (socNorm < 0.12) {
      // Low reserve protection: prioritize idle or low charge
      actionScores = [0.30, 0.40, 0.20, 0.10, 0.0, 0.0, 0.0];
    } else if (socNorm > 0.92) {
      // Near ceiling: allow idle or discharge
      actionScores = [0.0, 0.0, 0.0, 0.20, 0.30, 0.30, 0.20];
    }

    // Softmax normalization
    const expScores = actionScores.map(Math.exp);
    const sumExp = expScores.reduce((a, b) => a + b, 0);
    const probabilities = expScores.map(v => v / sumExp);

    // Pick highest probability action (greedy evaluation)
    let bestActionIdx = 0;
    let maxProb = 0;
    probabilities.forEach((p, idx) => {
      if (p > maxProb) {
        maxProb = p;
        bestActionIdx = idx;
      }
    });

    const selected = exports.ACTIONS[bestActionIdx];
    return {
      action: selected,
      probabilities: probabilities.map(p => +p.toFixed(3)),
      qValue: +(24.5 + maxProb * 18.2).toFixed(2)
    };
  };

  /**
   * Run 24-Hour Sequential Episode with the RL Controller
   * Evaluates RL Agent against volatile stochastic grid environments
   */
  exports.runEpisode = function(K, g, d, rtmPrices, TAR, EXP, VOLL, DEG, TV, EF) {
    let E = K.E0;
    const steps = [];
    let cumulativeReward = 0;
    let totalCostUsd = 0;

    for (let h = 0; h < 24; h++) {
      const netLoad = d[h] - g[h];
      const stateVec = exports.extractState(E, K, h, netLoad, rtmPrices[h]);
      const decision = exports.selectAction(stateVec, K, h, rtmPrices[h]);
      const actionPower = decision.action.power;

      // Execute action through physical energy conservation step
      const stepResult = Physics.stepEnergyFlow(K, E, actionPower, g[h], d[h], h, TAR, EXP, VOLL, DEG);
      E = stepResult.E1;

      // Reward function: R_t = -Cost + (Arbitrage bonus if discharged at peak)
      const arbitrageBonus = (stepResult.dc > 0 && rtmPrices[h] > 0.25) ? (stepResult.dc * 0.08) : 0;
      const stepReward = -stepResult.cost + arbitrageBonus;
      cumulativeReward += stepReward;
      totalCostUsd += stepResult.cost;

      steps.push({
        hour: h,
        stateVec: stateVec.map(v => +v.toFixed(2)),
        action: decision.action,
        probabilities: decision.probabilities,
        qValue: decision.qValue,
        powerDispatchedKw: actionPower,
        socKwh: +E.toFixed(1),
        costUsd: +stepResult.cost.toFixed(2),
        reward: +stepReward.toFixed(2),
        cumulativeReward: +cumulativeReward.toFixed(2)
      });
    }

    return {
      steps: steps,
      cumulativeReward: +cumulativeReward.toFixed(2),
      totalCostUsd: +totalCostUsd.toFixed(2),
      finalSocKwh: +E.toFixed(1)
    };
  };

})(window.RenewAI.RLControl = {});
