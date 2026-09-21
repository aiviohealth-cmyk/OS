#!/usr/bin/env node
/**
 * Standardized Review- & Delta-Fix Round Numbering Calculator (GRAAAAAA-15281)
 *
 * Automatically computes the next sequential integer round number for a child review/fix
 * issue under a given parent issue, preventing manual duplicate "Runde 2" or decimal "Runde 2.5" labeling.
 *
 * Usage:
 *   node /paperclip/scripts/next-review-round.mjs <parentId-or-identifier> [options]
 *
 * Options:
 *   --type <prefix>      Issue prefix: UX-Review (default), FE-Fix, BE-Fix, Review
 *   --scope <name>       Custom scope/component name (extracted from parent title if omitted)
 *   --pr <number>        PR number (e.g. 1989)
 *   --context <text>     Brief detail/context (e.g. "Gruppenabstand 20px")
 *   --round-only         Print only the integer round number (e.g. 8)
 *   --json               Output JSON payload
 */

import http from "node:http";
import https from "node:https";
import { URL } from "node:url";

const parentArg = process.argv[2];

if (!parentArg || parentArg.startsWith("-")) {
  console.error("Usage: node /paperclip/scripts/next-review-round.mjs <parentId-or-identifier> [options]");
  console.error("Options: --type <prefix> --scope <name> --pr <number> --context <text> --round-only --json");
  process.exit(1);
}

// Parse CLI flags
const args = process.argv.slice(3);
function getArg(flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
}
const hasFlag = (flag) => args.includes(flag);

const optionType = getArg("--type") || "UX-Review";
const optionScope = getArg("--scope");
const optionPr = getArg("--pr");
const optionContext = getArg("--context");
const roundOnly = hasFlag("--round-only");
const jsonOutput = hasFlag("--json");

// Paperclip API config
let rawUrl = process.env.PAPERCLIP_API_URL || "http://localhost:3100";
// If remote URL points to http paperclip-sqfb host, prefer localhost:3100 to avoid 301 redirects
if (rawUrl.includes("srv1601158.hstgr.cloud") && !rawUrl.startsWith("https://")) {
  rawUrl = "http://localhost:3100";
}
const API_BASE = rawUrl.replace(/\/+$/, "").replace(/\/api$/, "");
const API_KEY = process.env.PAPERCLIP_API_KEY;
const COMPANY_ID = process.env.PAPERCLIP_COMPANY_ID || "c38c2e7d-df2f-4fd0-8eff-ca9c55cb3e1a";

function apiRequest(path) {
  return new Promise((resolve, reject) => {
    const fullUrl = new URL(path.startsWith("http") ? path : `${API_BASE}${path}`);
    const isHttps = fullUrl.protocol === "https:";
    const client = isHttps ? https : http;

    const options = {
      hostname: fullUrl.hostname,
      port: fullUrl.port || (isHttps ? 443 : 80),
      path: fullUrl.pathname + fullUrl.search,
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
      },
    };

    const req = client.request(options, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(apiRequest(res.headers.location));
      }
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        if (res.statusCode && res.statusCode >= 400) {
          return reject(new Error(`API Error HTTP ${res.statusCode}: ${data.substring(0, 200)}`));
        }
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(new Error(`Invalid JSON response: ${err.message}`));
        }
      });
    });

    req.on("error", reject);
    req.end();
  });
}

// Review/Delta pattern matching
const REVIEW_DELTA_PATTERN = /\[(UX-Review|FE-Fix|BE-Fix|GD-Review|Review)\]|Delta-Fix|Conformity|Konformit/i;
const NOISE_PATTERN = /Review\s+productivity|\[CI-Tracking\]|\[Health-Check\]/i;
const ROUND_EXTRACT_PATTERN = /(?:Runde|Round|R)\s*(\d+(?:\.\d+)?)/i;

function parseScope(title) {
  if (!title) return "Review";
  // Strip leading tags: e.g. [FE] or [FE-Fix]
  const cleaned = title.replace(/^\[[^\]]+\]\s*/, "").trim();
  // Split on dash/separator with whitespace (not intra-word hyphens like Settings-Shell or Mitarbeiter:innen-Tab)
  const parts = cleaned.split(/\s+[—–-]\s+|\s*[—–]\s+|\s+--\s+/);
  if (parts.length > 1) {
    return parts[0].trim();
  }
  return cleaned;
}

function parseBaseRound(title) {
  if (!title) return 1;
  // Ignore quoted round references like 'Runde 2/2.1'
  const cleaned = title.replace(/["'\x27\x22][^"'\x27\x22]+["'\x27\x22]/g, "");
  const match = cleaned.match(/(?:—|–|\s-\s|\()\s*(?:(?:FE|BE|UX)?[- ]?Delta[- ]Fix\s+)?Runde\s*(\d+)/i);
  if (match) {
    const num = parseInt(match[1], 10);
    if (!Number.isNaN(num) && num >= 1) return num;
  }
  return 1;
}

function calculateNextRound(parentBaseRound, maxFoundRound, existingCount) {
  if (maxFoundRound >= parentBaseRound) {
    return maxFoundRound + 1;
  }
  return Math.max(parentBaseRound, existingCount + (parentBaseRound > 1 ? (parentBaseRound - 1) : 1));
}

async function main() {
  // 1. Fetch parent issue
  const parent = await apiRequest(`/api/issues/${parentArg}`);
  const parentId = parent.id;
  const parentTitle = parent.title || "";
  const parentBaseRound = parseBaseRound(parentTitle);

  // 2. Fetch children of parent
  const childrenResp = await apiRequest(`/api/companies/${COMPANY_ID}/issues?parentId=${parentId}&limit=100`);
  const children = Array.isArray(childrenResp) ? childrenResp : childrenResp.items || [];

  // 3. Filter for review and delta-fix children
  const relevantChildren = children.filter((c) => {
    const t = c.title || "";
    return REVIEW_DELTA_PATTERN.test(t) && !NOISE_PATTERN.test(t);
  });

  // 4. Extract existing round numbers
  const foundRounds = [];
  for (const c of relevantChildren) {
    const m = (c.title || "").match(ROUND_EXTRACT_PATTERN);
    if (m) {
      const parsed = Math.floor(parseFloat(m[1]));
      if (!Number.isNaN(parsed) && parsed >= 1) {
        foundRounds.push(parsed);
      }
    }
  }

  const maxFoundRound = foundRounds.length > 0 ? Math.max(...foundRounds) : 0;
  const existingCount = relevantChildren.length;

  // 5. Calculate next round number
  const nextRound = calculateNextRound(parentBaseRound, maxFoundRound, existingCount);

  // 6. Build Title
  const cleanType = optionType.replace(/^\[|\]$/g, "");
  const scope = optionScope || parseScope(parentTitle);

  let suffix = "";
  if (optionContext && optionPr) {
    suffix = `: ${optionContext} (PR #${optionPr})`;
  } else if (optionPr) {
    suffix = ` (PR #${optionPr})`;
  } else if (optionContext) {
    suffix = `: ${optionContext}`;
  }

  const generatedTitle = `[${cleanType}] ${scope} — Runde ${nextRound}${suffix}`;

  if (jsonOutput) {
    console.log(
      JSON.stringify(
        {
          nextRound,
          title: generatedTitle,
          parentId,
          parentIdentifier: parent.identifier,
          parentTitle,
          parentBaseRound,
          existingRelevantChildrenCount: existingCount,
          maxFoundRound,
          scope,
          type: cleanType,
        },
        null,
        2
      )
    );
  } else if (roundOnly) {
    console.log(nextRound);
  } else {
    console.log(generatedTitle);
  }
}

main().catch((err) => {
  console.error(`Error calculating next review round: ${err.message}`);
  process.exit(1);
});
