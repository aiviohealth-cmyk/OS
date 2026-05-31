import { Counter, Histogram, Registry, collectDefaultMetrics } from "prom-client";

export const register = new Registry();
register.setDefaultLabels({ app: "aivio-api" });
collectDefaultMetrics({ register });

export const httpRequestsTotal = new Counter({
  name: "aivio_http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"],
  registers: [register],
});

export const httpRequestDurationMs = new Histogram({
  name: "aivio_http_request_duration_ms",
  help: "HTTP request duration in milliseconds",
  labelNames: ["method", "route"],
  buckets: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
  registers: [register],
});

export const llmRequestsTotal = new Counter({
  name: "aivio_llm_requests_total",
  help: "Total number of LLM API calls",
  labelNames: ["model"],
  registers: [register],
});

export const llmTokensTotal = new Counter({
  name: "aivio_llm_tokens_total",
  help: "Total LLM tokens consumed",
  labelNames: ["model", "type"],
  registers: [register],
});

export const llmRequestDurationMs = new Histogram({
  name: "aivio_llm_request_duration_ms",
  help: "LLM request duration in milliseconds",
  labelNames: ["model"],
  buckets: [100, 500, 1000, 2500, 5000, 10000, 30000],
  registers: [register],
});
