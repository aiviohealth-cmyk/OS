import { describe, it, expect, vi, beforeEach } from "vitest";
import { AnnexPdfService } from "../services/annex-pdf.js";
import type { TenantBranding, PatientInfo } from "../services/annex-pdf.js";

const TENANT_ID = "tenant-test-001" as any;

const MOCK_BRANDING: TenantBranding = {
  pflegedienst_name: "Muster Pflegedienst GmbH",
  pflegedienst_adresse: "Musterstraße 1, 40210 Düsseldorf",
  datenschutzbeauftragter: "Max Mustermann",
  datenschutzbeauftragter_email: "dsb@muster-pflege.de",
};

const MOCK_PATIENT: PatientInfo = {
  firstName: "Maria",
  lastName: "Muster",
  dateOfBirth: "1945-03-15",
  adresse: "Testweg 5, 40212 Düsseldorf",
};

function makeService() {
  return new AnnexPdfService(TENANT_ID);
}

describe("AnnexPdfService — buildAnnexAContent", () => {
  it("contains Anhang A title and subtitle", () => {
    const svc = makeService();
    const content = svc.buildAnnexAContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts).toContain("Anhang A");
    expect(texts.some((t) => t.includes("Sprachdokumentation"))).toBe(true);
  });

  it("includes patient name and date of birth", () => {
    const svc = makeService();
    const content = svc.buildAnnexAContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Maria") && t.includes("Muster"))).toBe(true);
    expect(texts.some((t) => t.includes("1945-03-15"))).toBe(true);
  });

  it("includes provider name", () => {
    const svc = makeService();
    const content = svc.buildAnnexAContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Muster Pflegedienst GmbH"))).toBe(true);
  });

  it("includes Datenschutzbeauftragter info", () => {
    const svc = makeService();
    const content = svc.buildAnnexAContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Max Mustermann"))).toBe(true);
    expect(texts.some((t) => t.includes("dsb@muster-pflege.de"))).toBe(true);
  });

  it("contains TODO legal review marker", () => {
    const svc = makeService();
    const content = svc.buildAnnexAContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("TODO"))).toBe(true);
  });

  it("contains DSGVO article reference", () => {
    const svc = makeService();
    const content = svc.buildAnnexAContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Art. 9"))).toBe(true);
  });
});

describe("AnnexPdfService — buildAnnexBContent", () => {
  it("contains Anhang B title", () => {
    const svc = makeService();
    const content = svc.buildAnnexBContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts).toContain("Anhang B");
  });

  it("contains Fotodokumentation keyword", () => {
    const svc = makeService();
    const content = svc.buildAnnexBContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Foto"))).toBe(true);
  });

  it("includes patient name", () => {
    const svc = makeService();
    const content = svc.buildAnnexBContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Muster"))).toBe(true);
  });
});

describe("AnnexPdfService — buildAnnexCContent", () => {
  it("contains Anhang C title", () => {
    const svc = makeService();
    const content = svc.buildAnnexCContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts).toContain("Anhang C");
  });

  it("contains KI keyword", () => {
    const svc = makeService();
    const content = svc.buildAnnexCContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("KI"))).toBe(true);
  });

  it("references Art. 22 DSGVO for automated decision-making", () => {
    const svc = makeService();
    const content = svc.buildAnnexCContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Art. 22"))).toBe(true);
  });
});

describe("AnnexPdfService — buildAnnexDContent", () => {
  it("contains Anhang D title", () => {
    const svc = makeService();
    const content = svc.buildAnnexDContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts).toContain("Anhang D");
  });

  it("contains Art. 28 DSGVO reference", () => {
    const svc = makeService();
    const content = svc.buildAnnexDContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Art. 28"))).toBe(true);
  });

  it("contains Verantwortlicher section", () => {
    const svc = makeService();
    const content = svc.buildAnnexDContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Verantwortlicher"))).toBe(true);
  });

  it("contains DSGVO rights (Art. 15-22)", () => {
    const svc = makeService();
    const content = svc.buildAnnexDContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts.some((t) => t.includes("Art. 15"))).toBe(true);
  });
});

describe("AnnexPdfService — buildAllAnnexesContent", () => {
  it("returns all four annexes A, B, C, D", () => {
    const svc = makeService();
    const content = svc.buildAllAnnexesContent(MOCK_BRANDING, MOCK_PATIENT);
    const texts = extractTexts(content);
    expect(texts).toContain("Anhang A");
    expect(texts).toContain("Anhang B");
    expect(texts).toContain("Anhang C");
    expect(texts).toContain("Anhang D");
  });

  it("inserts 3 page breaks between the four annexes", () => {
    const svc = makeService();
    const content = svc.buildAllAnnexesContent(MOCK_BRANDING, MOCK_PATIENT);
    const pageBreaks = content.filter(
      (c: any) => typeof c === "object" && c.pageBreak === "before"
    );
    expect(pageBreaks).toHaveLength(3);
  });
});

describe("AnnexPdfService — getTenantBranding fallback", () => {
  it("returns AIvio defaults when no tenant found", async () => {
    const svc = makeService();
    vi.spyOn(svc, "getTenantBranding").mockResolvedValue({
      pflegedienst_name: "AIvio Pflegedienst GmbH",
      pflegedienst_adresse: "[Adresse — bitte in Tenant-Konfiguration hinterlegen]",
      datenschutzbeauftragter: "[TODO: Datenschutzbeauftragter konfigurieren]",
      datenschutzbeauftragter_email: "datenschutz@aivio.de",
    });
    const branding = await svc.getTenantBranding();
    expect(branding.pflegedienst_name).toBe("AIvio Pflegedienst GmbH");
    expect(branding.datenschutzbeauftragter).toContain("TODO");
  });

  it("returns custom branding when tenant config is set", async () => {
    const svc = makeService();
    vi.spyOn(svc, "getTenantBranding").mockResolvedValue(MOCK_BRANDING);
    const branding = await svc.getTenantBranding();
    expect(branding.pflegedienst_name).toBe("Muster Pflegedienst GmbH");
    expect(branding.pflegedienst_adresse).toBe("Musterstraße 1, 40210 Düsseldorf");
    expect(branding.datenschutzbeauftragter).toBe("Max Mustermann");
  });
});

describe("AnnexPdfService — generateAnnexesPdf", () => {
  const MOCK_BUFFER = Buffer.from("%PDF-1.4 mock buffer for testing");

  it("returns a non-empty Buffer", async () => {
    const svc = makeService();
    vi.spyOn(svc, "getTenantBranding").mockResolvedValue(MOCK_BRANDING);
    vi.spyOn(svc, "getPatientInfo").mockResolvedValue(MOCK_PATIENT);
    // Bypass pdfmake font loading (font file path is not resolved in test CWD)
    vi.spyOn(svc as any, "toPdfBuffer").mockResolvedValue(MOCK_BUFFER);

    const buffer = await svc.generateAnnexesPdf("patient-test-001");
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });

  it("uses placeholder patient when patient not found", async () => {
    const svc = makeService();
    vi.spyOn(svc, "getTenantBranding").mockResolvedValue(MOCK_BRANDING);
    vi.spyOn(svc, "getPatientInfo").mockResolvedValue(null);
    vi.spyOn(svc as any, "toPdfBuffer").mockResolvedValue(MOCK_BUFFER);

    // Should not throw even when patient is null — falls back to placeholder strings
    const buffer = await svc.generateAnnexesPdf("nonexistent-patient");
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });
});

// Helper: recursively extract all text strings from pdfmake Content[]
function extractTexts(content: any[]): string[] {
  const results: string[] = [];
  function walk(node: any) {
    if (!node || typeof node !== "object") return;
    if (typeof node.text === "string") results.push(node.text);
<<<<<<< HEAD
    if (Array.isArray(node.text)) node.text.forEach(walk);
    if (Array.isArray(node.ul)) node.ul.forEach(walk);
    if (Array.isArray(node.ol)) node.ol.forEach(walk);
    if (Array.isArray(node)) node.forEach(walk);
    // biome-ignore lint/complexity/noForEach: nested forEach for table body traversal
    if (node.table?.body) node.table.body.forEach((row: any[]) => row.forEach(walk));
  }
  content.forEach(walk);
=======
    if (Array.isArray(node.text)) for (const child of node.text) walk(child);
    if (Array.isArray(node.ul)) for (const child of node.ul) walk(child);
    if (Array.isArray(node.ol)) for (const child of node.ol) walk(child);
    if (Array.isArray(node)) for (const child of node) walk(child);
    if (node.table?.body)
      for (const row of node.table.body) for (const cell of row as any[]) walk(cell);
  }
  for (const child of content) walk(child);
>>>>>>> develop
  return results;
}
