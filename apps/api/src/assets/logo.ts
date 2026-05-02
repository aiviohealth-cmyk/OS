import { readFileSync } from "node:fs";
import { join } from "node:path";

let _cachedDataUrl: string | null = null;

export function getLogoDataUrl(): string {
  if (_cachedDataUrl) return _cachedDataUrl;
  try {
    const logoPath = join(__dirname, "logo.png");
    const buf = readFileSync(logoPath);
    _cachedDataUrl = `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    _cachedDataUrl = "";
  }
  return _cachedDataUrl;
}
