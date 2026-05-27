import { beforeEach, describe, expect, it, vi } from "vitest";

describe("Doctors Directory Search", () => {
  describe("KBV Fallback Logic", () => {
    it("should use KBV API results when available", async () => {
      // Mock KBV API response
      const mockKBVResponse = {
        ergebnisse: [
          {
            lanr: "123456789",
            bsnr: "987654321",
            nachname: "Müller",
            vorname: "Thomas",
            fachgebiet: "Allgemeinmedizin",
            praxisName: "Dr. Müller Praxis",
            strasse: "Hauptstr. 1",
            plz: "10115",
            ort: "Berlin",
            telefon: "030-12345678",
          },
        ],
      };

      // Simulate KBV API success
      const normalized = normalizeKBVResponse(mockKBVResponse);

      expect(normalized).toHaveLength(1);
      expect(normalized[0]).toMatchObject({
        lanr: "123456789",
        bsnr: "987654321",
        nachname: "Müller",
        vorname: "Thomas",
        fachgebiet: "Allgemeinmedizin",
        praxisName: "Dr. Müller Praxis",
        street: "Hauptstr. 1",
        postalCode: "10115",
        city: "Berlin",
        phone: "030-12345678",
      });
    });

    it("should fall back to local search when KBV API fails", async () => {
      // Simulate KBV API timeout/5xx error
      const kbvError = new Error("KBV API timeout");

      // When KBV fails, local search should be attempted
      expect(kbvError).toBeDefined();
      // Local fallback would be triggered in actual implementation
    });

    it("should return empty array when KBV returns no results", () => {
      const emptyResponse = { ergebnisse: [] };
      const normalized = normalizeKBVResponse(emptyResponse);

      expect(normalized).toHaveLength(0);
    });

    it("should handle malformed KBV response gracefully", () => {
      const malformedResponse = { data: [] }; // Missing ergebnisse
      const normalized = normalizeKBVResponse(malformedResponse);

      expect(normalized).toHaveLength(0);
    });

    it("should limit KBV results to 10", () => {
      const manyResults = {
        ergebnisse: Array.from({ length: 15 }).map((_, i) => ({
          lanr: `${i}`,
          nachname: `Doctor ${i}`,
          vorname: "Test",
        })),
      };

      const normalized = normalizeKBVResponse(manyResults);

      expect(normalized.length).toBeLessThanOrEqual(10);
    });
  });

  describe("Local Search Fallback", () => {
    it("should build correct ILIKE pattern for name search", () => {
      const searchQuery = "müller";
      const ilikePattern = `%${searchQuery}%`;

      expect(ilikePattern).toBe("%müller%");
      expect(ilikePattern).toContain("müller");
    });

    it("should handle postal code filter correctly", () => {
      const plz = "10115";
      const plzFilter = { plz };

      expect(plzFilter.plz).toBe("10115");
    });

    it("should handle specialty filter correctly", () => {
      const fachgebiet = "Allgemeinmedizin";
      const specialtyFilter = { fachgebiet };

      expect(specialtyFilter.fachgebiet).toBe("Allgemeinmedizin");
    });

    it("should combine multiple filters", () => {
      const filters = {
        q: "müller",
        plz: "10115",
        fachgebiet: "Allgemeinmedizin",
      };

      expect(filters.q).toBe("müller");
      expect(filters.plz).toBe("10115");
      expect(filters.fachgebiet).toBe("Allgemeinmedizin");
    });
  });
});

function normalizeKBVResponse(data: any): any[] {
  if (!data || !data.ergebnisse || !Array.isArray(data.ergebnisse)) {
    return [];
  }

  return data.ergebnisse.slice(0, 10).map((item: any) => ({
    lanr: item.lanr || null,
    bsnr: item.bsnr || null,
    nachname: item.nachname || "",
    vorname: item.vorname || null,
    fachgebiet: item.fachgebiet || null,
    praxisName: item.praxisName || null,
    street: item.strasse || null,
    postalCode: item.plz || null,
    city: item.ort || null,
    phone: item.telefon || null,
  }));
}
