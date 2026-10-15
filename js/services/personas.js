/**
 * RenewAI Stakeholder Registry & Persona Workflows
 * "To Whom It Is Used": Tailored operational lenses for 5 distinct industry personas
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  exports.PERSONAS = [
    {
      id: 'grid-operator',
      title: 'Grid Operators & System Dispatchers',
      organization: 'ISOs / RTOs / Distribution Utilities (CAISO, ERCOT, PJM, National Grid)',
      badge: 'Grid Stability & Reliability',
      badgeColor: 'cyan',
      icon: '⚡',
      objective: 'Ensure 60 Hz grid stability, prevent transmission line congestion, and minimize ramp-rate stress during solar evening dropoff (the "Duck Curve").',
      painPoints: [
        'Steep net load ramp when solar generation drops off rapidly at 17:00-19:00.',
        'Risk of renewable curtailment during midday surplus.',
        'High cost of spinning gas peaker reserves to manage forecast intermittency.'
      ],
      howRenewAiHelps: [
        'Pre-charges battery energy storage during solar peak to absorb excess generation.',
        'Dispatches battery power smoothly across 17:00-22:00 peak hours, reducing transmission congestion by up to 34%.',
        'PINN Machine Learning forecasting reduces day-ahead generation forecast error to < 8%.'
      ],
      customKpis: [
        { label: 'Duck Curve Ramp Flattening', value: '38.2 kW/hr', status: 'kpi-good' },
        { label: 'Loss of Load Probability', value: '0.00 %', status: 'kpi-good' },
        { label: 'Peak Grid Import Avoided', value: '148.6 kW', status: 'kpi-info' }
      ]
    },
    {
      id: 'ipp-owner',
      title: 'Renewable IPPs & Asset Managers',
      organization: 'Independent Power Producers (NextEra, Brookfield, Ormat, Avangrid)',
      badge: 'Revenue & Asset Longevity',
      badgeColor: 'emerald',
      icon: '🌱',
      objective: 'Maximize Power Purchase Agreement (PPA) arbitrage revenue while strictly controlling electrochemical battery cell degradation.',
      painPoints: [
        'Excess battery cycling rapidly consumes cell warranty cycles ($0.02+/kWh fade).',
        'Inability to anticipate day-ahead locational marginal price (LMP) spikes.',
        'Negative wholesale pricing penalties during uncoordinated renewable overgeneration.'
      ],
      howRenewAiHelps: [
        'Dynamic programming solver explicitly penalizes battery throughput ($0.02/kWh degradation term).',
        'Prioritizes battery discharge precisely during highest tariff window ($0.30/kWh peak hours).',
        'Preserves battery State of Health with strictly enforced 10% SOC floor and 95% ceiling.'
      ],
      customKpis: [
        { label: 'Arbitrage Gross Margin', value: '+27.6 %', status: 'kpi-good' },
        { label: 'Battery Cycle Life Preserved', value: '98.6 % SoH', status: 'kpi-good' },
        { label: 'Renewable Curtailment Loss', value: '$0.00 / day', status: 'kpi-good' }
      ]
    },
    {
      id: 'ci-manager',
      title: 'C&I Facility & Microgrid Managers',
      organization: 'Data Centers, Semiconductor Fabs, University Campuses, Manufacturing',
      badge: 'Peak Shaving & Backup Resilience',
      badgeColor: 'amber',
      icon: '🏢',
      objective: 'Slash expensive utility peak demand charges ($15-$30/kW monthly ratchets) and guarantee uninterrupted critical backup power.',
      painPoints: [
        'Utility demand charges represent 40-60% of total commercial electricity bill.',
        'Power grid outages disrupt critical precision manufacturing or server workloads.',
        'High cost of diesel backup generators and fuel logistics.'
      ],
      howRenewAiHelps: [
        'Peak shaving algorithm caps peak demand drawn from the grid transformer below rated limits.',
        'Resilience Lab Monte Carlo models verify 100% power reliability under adverse weather.',
        'Automated islanding readiness with configurable minimum energy reserve floor.'
      ],
      customKpis: [
        { label: 'Peak Demand Shaved', value: '112.4 kW', status: 'kpi-good' },
        { label: 'Estimated Monthly Bill Savings', value: '$2,840', status: 'kpi-good' },
        { label: 'Unmet Critical Demand', value: '0.0 kWh', status: 'kpi-good' }
      ]
    },
    {
      id: 'energy-trader',
      title: 'Energy Traders & Risk Analysts',
      organization: 'Wholesale Power Desks, Commodities Trading Firms, Hedge Funds',
      badge: 'Market Spread & P10/P90 VaR',
      badgeColor: 'purple',
      icon: '📈',
      objective: 'Optimize day-ahead vs real-time wholesale market bidding, capture spark spread, and quantify Value-at-Risk under weather volatility.',
      painPoints: [
        'Asymmetric financial penalties for delivery shortfalls in CAISO / ERCOT day-ahead market.',
        'Stochastic cloud cover events trigger sudden price divergence between day-ahead and real-time.',
        'Lack of probabilistic confidence intervals in traditional point forecasts.'
      ],
      howRenewAiHelps: [
        'Provides P10-P50-P90 probabilistic uncertainty bands derived from 13-day historical backtesting.',
        'Monte Carlo engine simulates 300 price/generation draws for Value-at-Risk (VaR) quantiles.',
        'Quantifies daily cost saving spread against reactive un-optimized baseline.'
      ],
      customKpis: [
        { label: 'P50 Expected Daily Net Cost', value: '$124.85', status: 'kpi-info' },
        { label: '90% Value-at-Risk (P90)', value: '$146.90', status: 'kpi-warn' },
        { label: 'Net Market Advantage vs Base', value: '$47.55 / day', status: 'kpi-good' }
      ]
    },
    {
      id: 'esg-officer',
      title: 'Sustainability & ESG Directors',
      organization: 'Corporate Sustainability Officers, RE100 Enterprises, Municipalities',
      badge: 'Scope 2 Decarbonization',
      badgeColor: 'emerald',
      icon: '🌍',
      objective: 'Accelerate corporate decarbonization, track 24/7 Carbon-Free Energy (CFE) matching, and generate verified Scope 2 GHG audit reports.',
      painPoints: [
        'Annual renewable energy credits (RECs) do not match actual hourly carbon intensity.',
        'Greenwashing risks from unverified or unmeasured emission claims.',
        'Inability to prove hourly renewable displacement of marginal fossil generation.'
      ],
      howRenewAiHelps: [
        'Calculates hourly marginal carbon emissions based on EPA eGRID subregional factors (0.70 kg/kWh).',
        'Tracks 24/7 hourly renewable self-consumption index (Renewable Utilization %).',
        'Provides full 336-hour auditable CSV export with hourly grid import carbon accounting.'
      ],
      customKpis: [
        { label: 'Avoided CO2 vs Grid Baseline', value: '336.5 kg / day', status: 'kpi-good' },
        { label: 'Hourly Renewable Utilization', value: '100.0 %', status: 'kpi-good' },
        { label: '24/7 CFE Energy Index', value: '92.4 %', status: 'kpi-good' }
      ]
    }
  ];

})(window.RenewAI.Personas = {});
