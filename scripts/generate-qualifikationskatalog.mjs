#!/usr/bin/env node --experimental-strip-types
/**
 * Codegen script: generates frontend qualification catalog constants
 * (apps/web/src/lib/api/generated-qualifikationskatalog.ts)
 * directly from packages/db/src/qualifikationskatalogData.ts.
 *
 * Ensures 100% Single Source of Truth and zero color/code drift between
 * database seeds, backend mapping, and frontend pill rendering.
 *
 * Enforced by CI: scripts/check-qualifikationskatalog.mjs (GRAAAAAA-15279)
 */

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import {
  QUALIFIKATIONSKATALOG_NRW,
  SHORT_DISPLAY_CODES,
  LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE,
  CATALOG_PILL_COLORS,
} from "../packages/db/src/qualifikationskatalogData.ts";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const ROOT = join(__dirname, "..");
const TARGET_FILE = join(ROOT, "apps/web/src/lib/api/generated-qualifikationskatalog.ts");

const codes = QUALIFIKATIONSKATALOG_NRW.map((e) => e.code);

const fileContent = `/**
 * AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY!
 * Generated from packages/db/src/qualifikationskatalogData.ts by scripts/generate-qualifikationskatalog.mjs.
 * To update, modify packages/db/src/qualifikationskatalogData.ts and run:
 *   node --experimental-strip-types scripts/generate-qualifikationskatalog.mjs
 *
 * SSoT reference: Handoff Abschnitt 7.5 — Staff Qualifikations-Pills
 * Enforced by CI check: scripts/check-qualifikationskatalog.mjs (GRAAAAAA-15279)
 */

export const CATALOG_QUALIFICATION_CODES = ${JSON.stringify(codes, null, 2)} as const;

export type CatalogQualificationCode = (typeof CATALOG_QUALIFICATION_CODES)[number];

export interface PillColorConfig {
  textColor: string;
  textColorDark: string;
  bgTint: string;
  langform: string;
}

export const HANDOFF_PILL_COLORS: Record<string, PillColorConfig> = ${JSON.stringify(
  CATALOG_PILL_COLORS,
  null,
  2
)};

export const SHORT_DISPLAY: Record<string, string> = ${JSON.stringify(
  SHORT_DISPLAY_CODES,
  null,
  2
)};

export function pillDisplayCode(code: string): string {
  return SHORT_DISPLAY[code] ?? code;
}

export const LEGACY_TO_CATALOG_CODE: Record<string, CatalogQualificationCode> = ${JSON.stringify(
  LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE,
  null,
  2
)};
`;

writeFileSync(TARGET_FILE, fileContent, "utf8");
try {
  execSync(`npx @biomejs/biome@1.9.4 format --write "${TARGET_FILE}"`, {
    stdio: "ignore",
    cwd: ROOT,
  });
} catch {}
console.log(`✅ Generated ${TARGET_FILE} (${codes.length} catalog codes)`);
