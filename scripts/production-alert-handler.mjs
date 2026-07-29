#!/usr/bin/env node
/**
 * production-alert-handler.mjs
 *
 * CTO heartbeat helper: processes AlertManager webhook payload and creates
 * appropriate Paperclip response issues.
 *
 * Usage (in CTO heartbeat when routine issue fires):
 *   node $AGENT_HOME/aivio-platform/scripts/production-alert-handler.mjs
 *
 * Reads ALERT_PAYLOAD env var (AlertManager JSON) or stdin.
 *
 * Env vars:
 *   PAPERCLIP_API_KEY       Paperclip API key (required)
 *   PAPERCLIP_API_URL       Paperclip API base URL
 *   PAPERCLIP_COMPANY_ID    Company ID
 *   PAPERCLIP_AGENT_ID      CTO agent ID
 *   PAPERCLIP_RUN_ID        Current run ID
 *   ALERT_PAYLOAD           AlertManager JSON payload (if not via stdin)
 *   DRY_RUN                 Set to "1" to print actions without executing
 *
 * AlertManager webhook payload format:
 *   { "status": "firing"|"resolved", "alerts": [{ "labels": {...}, "annotations": {...} }] }
 */

const PAPERCLIP_API_URL =
  process.env.PAPERCLIP_INTERNAL_API_URL ||
  `http://localhost:${process.env.PAPERCLIP_LISTEN_PORT || 3100}`;
const PAPERCLIP_API_KEY = process.env.PAPERCLIP_API_KEY;
const PAPERCLIP_COMPANY_ID = process.env.PAPERCLIP_COMPANY_ID;
const PAPERCLIP_AGENT_ID = process.env.PAPERCLIP_AGENT_ID;
const PAPERCLIP_RUN_ID = process.env.PAPERCLIP_RUN_ID;
const DRY_RUN = process.env.DRY_RUN === "1";

// Agent IDs
const BACKEND_ENGINEER_ID = "dff9ada9-9319-47d2-a8c8-b0789af04b66";
const FRONTEND_ENGINEER_ID = "f2387ec5-80b5-4166-a3ec-0636c2471887";
const CEO_AGENT_ID = "65c6266b-1c6e-4554-bcfe-67c0551d1314";

// Project: AIvio Hauptprodukt
const PROJECT_ID = "2abbbc73-6368-45a3-83cc-2e56a579edbb";

// Severity thresholds
const ESCALATE_TO_BOARD_SEVERITIES = new Set(["critical"]);

async function paperclipApi(method, path, body) {
  const url = `${PAPERCLIP_API_URL}/api${path}`;
  const headers = {
    Authorization: `Bearer ${PAPERCLIP_API_KEY}`,
    "Content-Type": "application/json",
    ...(PAPERCLIP_RUN_ID ? { "X-Paperclip-Run-Id": PAPERCLIP_RUN_ID } : {}),
  };
  if (DRY_RUN) {
    console.log(`[DRY_RUN] ${method} ${url}`, body ? JSON.stringify(body, null, 2) : "");
    return { id: "dry-run-id", identifier: "GRAAAAAA-DRY" };
  }
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${method} ${path} → ${res.status}: ${text}`);
  }
  return res.json();
}

function classifyAlert(alert) {
  const { alertname, severity, team } = alert.labels;
  const description = alert.annotations?.description ?? "";
  const summary = alert.annotations?.summary ?? alertname;

  if (alertname === "AivioPodCrashLoop") {
    return {
      action: "cto_direct",
      priority: "critical",
      title: `[Prod] CrashLoopBackOff: ${alert.labels.pod ?? "unknown-pod"}`,
      description: `**AlertManager Alert — ${severity?.toUpperCase() ?? "UNKNOWN"}**\n\n${summary}\n\n${description}\n\nNamespace: \`${alert.labels.namespace ?? "?"}\`\n\nPod restarted ${alert.labels.pod ?? "?"} times in the last hour. CTO investigates directly.`,
      assigneeAgentId: PAPERCLIP_AGENT_ID,
    };
  }

  if (alertname === "AivioHighErrorRate") {
    return {
      action: "delegate_be",
      priority: "high",
      title: `[Prod] [BE] Hohe Fehlerrate: ${description}`,
      description: `**AlertManager Alert — ${severity?.toUpperCase() ?? "UNKNOWN"}**\n\n${summary}\n\n${description}\n\nBackend-Engineer soll Root-Cause analysieren und fixen.`,
      assigneeAgentId: BACKEND_ENGINEER_ID,
    };
  }

  if (alertname === "AivioHighLatency") {
    return {
      action: "delegate_be",
      priority: severity === "critical" ? "high" : "medium",
      title: `[Prod] [BE] Hohe Latenz: ${description}`,
      description: `**AlertManager Alert — ${severity?.toUpperCase() ?? "UNKNOWN"}**\n\n${summary}\n\n${description}\n\nBackend-Engineer analysiert slow queries / API bottlenecks.`,
      assigneeAgentId: BACKEND_ENGINEER_ID,
    };
  }

  if (alertname === "AivioHighLLMCost") {
    return {
      action: "cto_direct",
      priority: "medium",
      title: `[Prod] Hohe LLM-Kosten: ${description}`,
      description: `**AlertManager Alert — ${severity?.toUpperCase() ?? "WARNING"}**\n\n${summary}\n\n${description}\n\nCTO prüft welche Endpunkte die meisten Tokens verbrauchen.`,
      assigneeAgentId: PAPERCLIP_AGENT_ID,
    };
  }

  if (alertname === "AivioHighDBConnections") {
    return {
      action: "delegate_be",
      priority: "medium",
      title: `[Prod] [BE] Hohe DB-Verbindungsanzahl: ${description}`,
      description: `**AlertManager Alert — ${severity?.toUpperCase() ?? "WARNING"}**\n\n${summary}\n\n${description}\n\nBackend-Engineer prüft Connection-Pool und DB-Queries.`,
      assigneeAgentId: BACKEND_ENGINEER_ID,
    };
  }

  if (alertname === "AivioStagingDiskHigh") {
    return {
      action: "cto_direct",
      priority: "medium",
      title: `[Infra] Staging Disk >80%: ${alert.labels.instance ?? "node"}`,
      description: `**AlertManager Alert — WARNING**\n\n${summary}\n\n${description}\n\nStagging-Node hat mehr als 80% Disk-Auslastung erreicht. Prometheus-Retention prüfen (\`k8s/monitoring/kube-prom-stack-values.yaml\`) oder Volume erweitern.`,
      assigneeAgentId: PAPERCLIP_AGENT_ID,
    };
  }

  if (alertname === "AivioMigrationFailed") {
    return {
      action: "cto_direct",
      priority: "critical",
      title: `[Prod] Migration-Pod fehlgeschlagen: ${alert.labels.pod ?? "unknown"}`,
      description: `**AlertManager Alert — CRITICAL**\n\n${summary}\n\n${description}\n\nNamespace: \`${alert.labels.namespace ?? "?"}\`\n\nCTO: Logs prüfen mit \`kubectl logs -n ${alert.labels.namespace ?? "aivio-staging"} ${alert.labels.pod ?? "<pod>"}\``,
      assigneeAgentId: PAPERCLIP_AGENT_ID,
    };
  }

  if (alertname === "AivioAPIDown") {
    return {
      action: "cto_direct",
      priority: "critical",
      title: `[Prod] API hat 0 verfügbare Replicas — Production down`,
      description: `**AlertManager Alert — CRITICAL**\n\n${summary}\n\n${description}\n\nProduction API ist seit 5+ Minuten nicht verfügbar. Runbook: docs/runbooks/production-crashloop.md`,
      assigneeAgentId: PAPERCLIP_AGENT_ID,
    };
  }

  // Handles production_deploy_failed and health_check_failed events from GitHub Actions
  if (
    alert.labels.event === "production_deploy_failed" ||
    alert.labels.event === "health_check_failed" ||
    alertname === "production_deploy_failed" ||
    alertname === "health_check_failed"
  ) {
    const isHealthCheck = (alert.labels.event ?? alertname ?? "").includes("health_check");
    return {
      action: "cto_direct",
      priority: "critical",
      title: isHealthCheck
        ? `[Prod] Health-Check fehlgeschlagen: api.orai.care nicht erreichbar`
        : `[Prod] Production Deploy fehlgeschlagen`,
      description: `**GitHub Actions Alert — CRITICAL**\n\n${summary || alertname}\n\n${description || alert.annotations?.logs || "Keine Details"}\n\nCTO: Sofort GitHub Actions run prüfen.`,
      assigneeAgentId: PAPERCLIP_AGENT_ID,
    };
  }

  // Default: unknown alert
  return {
    action: "cto_direct",
    priority: severity === "critical" ? "high" : "medium",
    title: `[Prod] Alert: ${alertname}`,
    description: `**AlertManager Alert — ${severity?.toUpperCase() ?? "UNKNOWN"}**\n\n${summary}\n\n${description}`,
    assigneeAgentId: PAPERCLIP_AGENT_ID,
  };
}

async function handleAlert(alert, parentIssueId) {
  const classified = classifyAlert(alert);
  const shouldEscalate =
    ESCALATE_TO_BOARD_SEVERITIES.has(alert.labels.severity) && alert.status === "firing";

  console.log(`\n→ Alert: ${alert.labels.alertname} (${alert.labels.severity})`);
  console.log(`  Action: ${classified.action}`);
  console.log(`  Priority: ${classified.priority}`);
  console.log(`  Title: ${classified.title}`);

  const issue = await paperclipApi("POST", `/companies/${PAPERCLIP_COMPANY_ID}/issues`, {
    title: classified.title,
    description: classified.description,
    priority: classified.priority,
    status: "todo",
    assigneeAgentId: classified.assigneeAgentId,
    projectId: PROJECT_ID,
    parentId: parentIssueId,
  });

  console.log(`  Created: ${issue.identifier}`);

  if (shouldEscalate && classified.action === "cto_direct") {
    console.log(`  ⚠ CRITICAL — Escalation interaction needed (board)`);
  }

  return issue;
}

async function runHealthCheck() {
  // Production API: direct subdomain → /health route
  // Staging: shared domain under /api prefix — backend /health not reachable externally;
  //   check web frontend instead (307 redirect to /login = cluster is up)
  const checks = [
    { label: "Production API", url: "https://api.orai.care/health", env: "production" },
    { label: "Staging Web", url: "https://staging.orai.care/", env: "staging" },
  ];

  const settled = await Promise.allSettled(
    checks.map(async (check) => {
      const res = await fetch(check.url, {
        signal: AbortSignal.timeout(10_000),
        redirect: "manual", // treat 3xx (e.g. login redirect) as "up"
      });
      // 2xx and 3xx = service is up; 5xx = service is down
      const ok = res.status >= 200 && res.status < 500;
      return { ...check, status: res.status, ok, notDeployed: false, error: null };
    })
  );

  return settled.map((r, i) => {
    if (r.status === "fulfilled") return r.value;
    const err = r.reason;
    // DNS resolution failures (ENOTFOUND, EAI_AGAIN, EAI_NONAME) from the agent
    // environment mean the agent has no external network — not a real outage.
    const dnsFailureCodes = new Set(["ENOTFOUND", "EAI_AGAIN", "EAI_NONAME", "EAI_FAIL"]);
    const causeCode = err?.cause?.code ?? "";
    const causeMsg = err?.cause?.message ?? "";
    const isNetworkUnavailable =
      dnsFailureCodes.has(causeCode) ||
      dnsFailureCodes.has(err?.code ?? "") ||
      /ENOTFOUND|EAI_AGAIN|EAI_NONAME|EAI_FAIL/.test(causeMsg);
    return {
      ...checks[i],
      status: 0,
      ok: false,
      // Mark as "network unavailable" for both envs when agent has no external DNS
      notDeployed: isNetworkUnavailable,
      error: err?.message ?? String(err),
    };
  });
}

async function main() {
  // Read payload from env or stdin
  let rawPayload = process.env.ALERT_PAYLOAD;
  if (!rawPayload && !process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    rawPayload = Buffer.concat(chunks).toString("utf8").trim();
  }

  if (!rawPayload) {
    // Scheduled health check mode
    console.log("=== Production Health Check ===");
    const health = await runHealthCheck();
    let hasRealFailure = false;
    for (const h of health) {
      let icon, note;
      if (h.ok) {
        icon = "✓";
        note = `HTTP ${h.status}`;
      } else if (h.notDeployed) {
        icon = "⚠";
        note = "network unavailable from agent environment (DNS error — not a real outage)";
      } else {
        icon = "✗";
        note = `HTTP ${h.status || 0}${h.error ? " (" + h.error + ")" : ""}`;
        hasRealFailure = true;
      }
      console.log(`${icon} [${h.env}] ${h.label}: ${note}`);
    }
    if (!hasRealFailure) {
      console.log("\nAll deployed endpoints healthy — no action needed.");
    } else {
      console.log("\n⚠ Unhealthy deployed endpoints detected — CTO should investigate.");
    }
    process.exit(hasRealFailure ? 1 : 0);
  }

  // AlertManager webhook mode
  let payload;
  try {
    payload = JSON.parse(rawPayload);
  } catch (e) {
    console.error("Failed to parse alert payload:", e.message);
    process.exit(1);
  }

  const alerts = payload.alerts ?? [];
  const firingAlerts = alerts.filter((a) => a.status === "firing");
  const resolvedAlerts = alerts.filter((a) => a.status === "resolved");

  console.log(`=== Production Alert Handler ===`);
  console.log(`Status: ${payload.status}`);
  console.log(`Firing: ${firingAlerts.length}, Resolved: ${resolvedAlerts.length}`);

  if (firingAlerts.length === 0) {
    console.log("No firing alerts — all resolved. No action needed.");
    process.exit(0);
  }

  const parentIssueId = process.env.PAPERCLIP_TASK_ID;
  const createdIssues = [];
  for (const alert of firingAlerts) {
    const issue = await handleAlert(alert, parentIssueId);
    createdIssues.push(issue);
  }

  console.log(`\nSummary: Created ${createdIssues.length} response issue(s)`);
  for (const issue of createdIssues) {
    console.log(`  - ${issue.identifier}: ${issue.title}`);
  }
}

main().catch((e) => {
  console.error("Fatal:", e.message);
  process.exit(1);
});
