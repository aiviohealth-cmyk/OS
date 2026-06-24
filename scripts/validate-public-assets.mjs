#!/usr/bin/env node
/**
 * Validates that every static asset referenced in Next.js source files
 * (via src="/..." or src='/...') actually exists in apps/web/public/.
 *
 * Catches broken images from rebrands where filenames are updated in code
 * but the actual public/ files are never renamed (root cause: GRAAAAAA-7643).
 */
import { readFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const PUBLIC_DIR = resolve(ROOT, "apps/web/public");
const SRC_DIR = resolve(ROOT, "apps/web/src");

// Regex: matches src="/filename.ext" or src='/filename.ext' for image/font/media assets
const STATIC_SRC_RE = /src=["'](\/([\w.-]+\.(png|jpg|jpeg|gif|svg|webp|ico|woff2?|ttf|eot|mp4|webm)))["']/g;
// Also match href for fonts/icons
const STATIC_HREF_RE = /href=["'](\/([\w.-]+\.(png|jpg|jpeg|gif|svg|webp|ico|woff2?|ttf|eot)))["']/g;

function getSourceFiles() {
  const output = execSync(
    `find ${SRC_DIR} -type f \\( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \\) -not -path "*/node_modules/*" -not -path "*/__tests__/*" -not -name "*.test.*" -not -name "*.spec.*"`,
    { encoding: "utf8" }
  );
  return output.trim().split("\n").filter(Boolean);
}

const files = getSourceFiles();
const broken = [];

for (const file of files) {
  const content = readFileSync(file, "utf8");
  const relativePath = file.replace(ROOT + "/", "");

  for (const re of [STATIC_SRC_RE, STATIC_HREF_RE]) {
    let match;
    re.lastIndex = 0;
    while ((match = re.exec(content)) !== null) {
      const assetPath = match[1]; // e.g. /wordmark-orai-care-white.png
      const fullPath = resolve(PUBLIC_DIR, assetPath.slice(1)); // strip leading /
      if (!existsSync(fullPath)) {
        broken.push({ file: relativePath, asset: assetPath });
      }
    }
  }
}

if (broken.length === 0) {
  console.log("✓ All referenced public assets exist.");
  process.exit(0);
} else {
  console.error("✗ Missing public assets detected:\n");
  for (const { file, asset } of broken) {
    console.error(`  ${file}\n    → ${asset} (not found in apps/web/public/)\n`);
  }
  console.error(
    `${broken.length} missing asset(s). Add the file(s) to apps/web/public/ or update the src reference.`
  );
  process.exit(1);
}
