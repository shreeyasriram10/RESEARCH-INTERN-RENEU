# RenewAI: Renewable Energy Optimization Dashboard

A browser-only simulator for a solar + wind + battery microgrid: dispatch optimization, forecast comparison, battery wear and market economics, built with plain JavaScript and no dependencies.

![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Vercel](https://img.shields.io/badge/deployed_on-Vercel-black?style=flat-square&logo=vercel)

**Live demo:** https://researchreneu.vercel.app/

## About

Built during a research internship as a teaching and exploration tool for microgrid energy management. It runs a 14-day hourly benchmark (synthetic weather, demand and time-of-use tariff data, Oct 1–14, 2026) through physics models and an optimizer, then shows the results across about 20 dashboard views. Everything runs client-side; there is no server.

**What is real computation vs. illustration**

| Real (computed in the browser) | Simulated / illustrative |
|---|---|
| PV and wind power from irradiance, cloud cover, temperature and wind speed (`models/physics.js`) | The 14-day dataset is synthetic, hard-coded in `js/data/dataset.js` |
| Day-ahead battery dispatch by dynamic programming over 60 state-of-charge levels (`models/optimizer.js`) | "XGBoost", "LSTM" and "PINN" forecasts are fixed correction formulas, not trained models; their accuracy metrics are hard-coded |
| Monte Carlo stress test (300 seeded draws) of the dispatch plan | The "RL agent" is a rule-based policy (price/hour/SoC rules), not a trained PPO network |
| P10–P90 forecast bands from a Gaussian error model | The ML training loss curve is generated with `Math.random()` |
| LFP battery degradation and state-of-health estimates | Wholesale DAM/RTM prices are generated from the tariff with formulas |
| 14 in-browser verification tests | Microservice list, REST endpoints and `curl` examples on the Backend page are mock-ups; no backend exists |
| | Login accepts any password and roles are enforced only in the UI |

## Features

- **Executive Home / Command Center**: energy balance for the selected benchmark day (solar, wind, load, grid import/export, battery).
- **Probabilistic Forecast**: P10/P50/P90 bands and weather regimes.
- **ML Model Studio**: side-by-side comparison of the physics model and the three simulated forecasters, with feature-importance charts.
- **Grid & Battery Optimizer**: DP dispatch schedule with cost, unmet load and carbon totals.
- **Plant Settings** (admin): edit plant parameters and re-run the models.
- **Battery Degradation & SoC**, **Economic Arbitrage Engine**, **Virtual Power Plant** (four sample DER sites), **RL Policy Control**.
- **Resilience Lab** and **Fault-Injection Sandbox**: Monte Carlo and scenario stress tests.
- **Grid Topology Map** (SVG), **Carbon-Credit Ledger**, **System Alerts**, **Stakeholder personas**.
- **Data Provenance**: the public datasets the models are designed around (NREL NSRDB, ERA5, and others). These are references; the app does not download them.
- **Automated Test Suite** page that runs the 14 checks and reports pass/fail.
- Dark/light theme and demo role switching (viewer / operator / admin), saved in `localStorage`.

## How it works

```mermaid
flowchart LR
    D["dataset.js: 14-day synthetic hourly data"] --> P["physics.js: PV + wind power"]
    P --> M["ml-models.js: forecast variants"]
    M --> O["optimizer.js: DP dispatch + Monte Carlo"]
    O --> B["battery, arbitrage, VPP, RL modules"]
    B --> V["views/*.js rendered by app.js"]
    C["charts.js: SVG charts"] --> V
```

Each file attaches itself to a global `window.RenewAI` namespace, and `index.html` loads them in dependency order with plain `<script>` tags. `js/app.js` holds the state (selected day, active tab, user, theme) and re-renders the active view.

## Tech stack

- Vanilla JavaScript (IIFE modules, no framework, no build step)
- Hand-written SVG charting (`js/components/charts.js`)
- HTML5 + CSS3 with CSS custom properties for theming
- Hosted as a static site on Vercel

## Running locally

No install needed. Serve the folder with any static server:

```bash
python -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly from disk also works.

## Testing

The test suite lives in `js/testing/test-suite.js` and runs in the browser: log in as **admin** (any password) and open **Automated Test Suite**. Five suites check physics constraints (zero solar at night, wind cut-in, rated cap and cut-out), energy balance, battery SoC and inverter limits, forecast sanity, and that the DP plan costs no more than a reactive baseline. All 14 tests pass.

Note: the "PINN beats persistence" test compares formula-based forecasts that partly use the observed values, so it confirms the code runs rather than measuring forecast skill.

## Project structure

```
├── index.html            # entry point, loads all scripts in order
├── css/                  # main.css (layout, theme), components.css
└── js/
    ├── app.js            # state, routing, theme, login
    ├── data/             # dataset.js (synthetic benchmark), provenance.js
    ├── models/           # physics, optimizer, ml-models, battery, arbitrage, weather, rl, vpp
    ├── services/         # backend.js (mock API catalogue), personas.js
    ├── components/       # charts, sidebar, ui helpers
    ├── testing/          # test-suite.js
    └── views/            # one file per dashboard page
```

`RenewAI — Renewable Energy Optimization (1).html` is an older copy of `index.html` (before login was added) and is not used by the app.

## Future improvements

- Load real irradiance and wind data (e.g. NSRDB or ERA5) in place of the synthetic dataset.
- Train actual forecasting models offline and ship their predictions and measured errors, in place of the correction formulas and fixed metrics.
- Replace the rule-based "RL" policy with a trained agent, or rename it to match what it does.
- Port the in-browser test suite to a Node test runner so it can run in CI.
- Remove the duplicate HTML file.

## Author

Built by [Shreeya S](https://github.com/shreeyasriram10).

## License

License: not yet specified.
