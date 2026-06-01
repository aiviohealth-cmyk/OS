/**
 * k6 Smoke Test — AIvio Staging
 *
 * Thresholds:
 *   - p95 response time < 500ms
 *   - Error rate < 1%
 *
 * Usage:
 *   k6 run k6/smoke-test.js -e BASE_URL=https://staging.aivio.health
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const errorRate = new Rate("aivio_errors");
const requestDuration = new Trend("aivio_request_duration");

const BASE_URL = __ENV.BASE_URL || "https://staging.aivio.health";

export const options = {
  scenarios: {
    smoke: {
      executor: "constant-vus",
      vus: 5,
      duration: "30s",
    },
  },
  thresholds: {
    // p95 response time must be below 500ms
    http_req_duration: ["p(95)<500"],
    // Error rate must be below 1%
    http_req_failed: ["rate<0.01"],
    aivio_errors: ["rate<0.01"],
  },
};

export default function () {
  // Health check — use /healthz (Traefik routes /health unreliably to frontend)
  const healthRes = http.get(`${BASE_URL}/healthz`, {
    tags: { route: "/healthz" },
  });
  const healthOk = check(healthRes, {
    "healthz status is 200": (r) => r.status === 200,
    "healthz response has status:ok": (r) => {
      try {
        return JSON.parse(r.body).status === "ok";
      } catch {
        return false;
      }
    },
  });
  if (!healthOk) errorRate.add(1);
  else errorRate.add(0);
  requestDuration.add(healthRes.timings.duration);

  sleep(0.5);

  // Root page (Next.js)
  const rootRes = http.get(BASE_URL, {
    tags: { route: "/" },
  });
  const rootOk = check(rootRes, {
    "root page status is 200 or 307": (r) => r.status === 200 || r.status === 307,
  });
  if (!rootOk) errorRate.add(1);
  else errorRate.add(0);
  requestDuration.add(rootRes.timings.duration);

  sleep(1);
}

export function handleSummary(data) {
  const p95 = data.metrics.http_req_duration?.values?.["p(95)"] ?? 0;
  const errorRate = data.metrics.http_req_failed?.values?.rate ?? 0;
  const passed = p95 < 500 && errorRate < 0.01;

  console.log("\n📊 AIvio Smoke Test Summary");
  console.log(
    `   p95 latency: ${Math.round(p95)}ms (threshold: <500ms) ${p95 < 500 ? "✅" : "❌"}`
  );
  console.log(
    `   Error rate: ${(errorRate * 100).toFixed(2)}% (threshold: <1%) ${errorRate < 0.01 ? "✅" : "❌"}`
  );
  console.log(`   Result: ${passed ? "✅ PASSED" : "❌ FAILED"}\n`);

  return {};
}
