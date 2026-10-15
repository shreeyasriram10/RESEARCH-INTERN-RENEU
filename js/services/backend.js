/**
 * RenewAI Backend Services & API Simulator
 * Exposes microservices architecture, REST API route dispatcher, and real-time request/response logging
 */

window.RenewAI = window.RenewAI || {};

(function(exports) {
  'use strict';

  // In-memory request/response audit log
  const apiAuditLogs = [];
  const maxLogs = 50;

  // Registered Microservices Status
  exports.SERVICES = [
    {
      id: 'weather-ingestion',
      name: 'NWP Weather Ingestion Service',
      version: 'v2.4.1',
      status: 'HEALTHY',
      protocol: 'gRPC / HTTPS',
      uptime: '99.98%',
      latency: '18 ms',
      endpoint: 'grpc://ingest.renewai.internal:50051',
      desc: 'Connects to NOAA GFS 0.25° and ECMWF ERA5 streams with auto-failover caching.'
    },
    {
      id: 'ml-inference',
      name: 'Machine Learning Inference Worker',
      version: 'v3.1.0',
      status: 'HEALTHY',
      protocol: 'ONNX Runtime / TensorRT',
      uptime: '99.95%',
      latency: '12 ms',
      endpoint: 'https://ml-engine.renewai.internal/v1/infer',
      desc: 'Executes Hybrid PINN, LSTM, and XGBoost models on GPU/Wasm acceleration.'
    },
    {
      id: 'dispatch-optimizer',
      name: 'Dynamic Programming Dispatch Solver',
      version: 'v4.0.2',
      status: 'HEALTHY',
      protocol: 'WebAssembly / C++ Core',
      uptime: '100.0%',
      latency: '34 ms',
      endpoint: 'https://optimizer.renewai.internal/v1/solve',
      desc: 'State-space dynamic programming Bellman equation solver over 60-state SOC grid.'
    },
    {
      id: 'scada-bridge',
      name: 'SCADA & Inverter Controller Bridge',
      version: 'v1.8.4',
      status: 'HEALTHY',
      protocol: 'Modbus TCP / SunSpec / MQTT',
      uptime: '99.99%',
      latency: '5 ms',
      endpoint: 'tcp://scada-gateway.plant.internal:502',
      desc: 'Dispatches active power setpoints (kW) to LFP battery PCS and records telemetry.'
    }
  ];

  // Registered Public API Endpoints
  exports.ENDPOINTS = [
    {
      method: 'GET',
      path: '/api/v1/forecast/solar',
      desc: 'Retrieves 24-hour day-ahead solar PV generation forecast with P10/P90 confidence bounds.',
      params: 'day (int: 0-13), model (string: pinn|xgboost|lstm|physics)',
      sampleResponse: {
        status: 'success',
        day: 4,
        model: 'pinn',
        total_kwh: 2841.5,
        peak_kw: 382.4,
        hourly_forecast_kw: [0, 0, 0, 0, 0, 0, 32.1, 142.5, 278.4, 345.1, 382.4, 379.0, 360.2, 298.5, 212.0, 110.4, 25.1, 0, 0, 0, 0, 0, 0, 0]
      }
    },
    {
      method: 'GET',
      path: '/api/v1/forecast/wind',
      desc: 'Retrieves 24-hour wind turbine power forecast based on hub-height aerodynamic models.',
      params: 'day (int: 0-13), rated_kw (int)',
      sampleResponse: {
        status: 'success',
        day: 4,
        model: 'pinn',
        total_kwh: 3412.0,
        peak_kw: 300.0,
        hourly_forecast_kw: [180.2, 175.0, 160.4, 150.1, 145.0, 150.2, 170.5, 210.0, 260.4, 300.0, 300.0, 290.5, 275.0, 240.1, 210.5, 180.2, 160.0, 140.5, 120.0, 110.2, 95.0, 80.4, 70.1, 65.0]
      }
    },
    {
      method: 'POST',
      path: '/api/v1/optimizer/dispatch',
      desc: 'Runs multi-period dynamic programming solver to compute optimal 24-hour inverter dispatch.',
      params: 'plant_config (object), forecast (object), tariff (array)',
      sampleResponse: {
        status: 'optimal',
        solver_time_ms: 38.4,
        objective_net_cost_usd: 124.85,
        baseline_cost_usd: 172.40,
        cost_savings_usd: 47.55,
        savings_percentage: 27.58,
        curtailed_kwh: 0.0,
        unmet_kwh: 0.0,
        emissions_kg_co2: 480.2
      }
    },
    {
      method: 'GET',
      path: '/api/v1/battery/telemetry',
      desc: 'Polls real-time battery energy storage system (BESS) state of charge, voltage, and health.',
      params: 'unit_id (string: bess-01)',
      sampleResponse: {
        status: 'online',
        soc_percentage: 64.2,
        stored_energy_kwh: 385.2,
        inverter_power_kw: -45.0,
        battery_temperature_c: 24.8,
        cycle_count: 412,
        state_of_health_pct: 98.6
      }
    },
    {
      method: 'POST',
      path: '/api/v1/resilience/simulate',
      desc: 'Executes Monte Carlo uncertainty stress test with 300 stochastic weather perturbations.',
      params: 'disturbances (object), sigma_error (float)',
      sampleResponse: {
        status: 'completed',
        iterations: 300,
        p10_cost_usd: 118.2,
        p50_median_cost_usd: 128.5,
        p90_cost_usd: 146.9,
        risk_of_unmet_demand_pct: 0.0
      }
    }
  ];

  /**
   * Execute API Request Call (Simulated Backend Dispatcher)
   */
  exports.callEndpoint = function(endpointPath, requestPayload) {
    const ep = exports.ENDPOINTS.find(e => e.path === endpointPath);
    if (!ep) {
      return { status: 404, error: 'Endpoint Not Found' };
    }

    const latency = Math.floor(10 + Math.random() * 25); // 10-35 ms
    const timestamp = new Date().toISOString().slice(11, 23);
    const responsePayload = JSON.parse(JSON.stringify(ep.sampleResponse));

    // Dynamic response augmentation
    if (endpointPath === '/api/v1/battery/telemetry') {
      const App = window.RenewAI.App;
      if (App && App.state) {
        responsePayload.stored_energy_kwh = +(App.state.P.cap * App.state.P.soc0 / 100).toFixed(1);
        responsePayload.soc_percentage = App.state.P.soc0;
      }
    }

    const logEntry = {
      timestamp: timestamp,
      method: ep.method,
      path: ep.path,
      statusCode: 200,
      latencyMs: latency,
      requestPayload: requestPayload || null,
      responsePayload: responsePayload
    };

    apiAuditLogs.unshift(logEntry);
    if (apiAuditLogs.length > maxLogs) apiAuditLogs.pop();

    return logEntry;
  };

  /**
   * Get Recent Audit Logs
   */
  exports.getLogs = function() {
    return apiAuditLogs;
  };

  // Seed with initial realistic server activity
  setTimeout(() => {
    exports.callEndpoint('/api/v1/forecast/solar');
    exports.callEndpoint('/api/v1/forecast/wind');
    exports.callEndpoint('/api/v1/optimizer/dispatch');
  }, 100);

})(window.RenewAI.Backend = {});
