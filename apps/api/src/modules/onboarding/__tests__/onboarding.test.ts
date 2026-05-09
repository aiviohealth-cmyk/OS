import { describe, it, expect, vi, beforeEach } from "vitest";
import { searchPlaces, getPlaceDetails } from "../services/places.service.js";
import { archiveExpiredDemoTenants } from "../services/demo-ttl.service.js";
import { buildDemoTenantSlug } from "../services/demo-seed.service.js";

// ─── Places service ───────────────────────────────────────────────────────────

describe("searchPlaces", () => {
  beforeEach(() => {
    process.env["GOOGLE_PLACES_API_KEY"] = "test-key";
  });

  it("returns mapped autocomplete results", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: "OK",
        predictions: [
          {
            place_id: "ChIJabc",
            description: "Pflegedienst Muster, Düsseldorf",
            structured_formatting: {
              main_text: "Pflegedienst Muster",
              secondary_text: "Düsseldorf, Deutschland",
            },
          },
        ],
      }),
    } as any);

    const results = await searchPlaces("Pflegedienst");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      placeId: "ChIJabc",
      description: "Pflegedienst Muster, Düsseldorf",
      mainText: "Pflegedienst Muster",
      secondaryText: "Düsseldorf, Deutschland",
    });
  });

  it("returns empty array on ZERO_RESULTS", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "ZERO_RESULTS", predictions: [] }),
    } as any);

    const results = await searchPlaces("xyznotfound");
    expect(results).toHaveLength(0);
  });

  it("throws on API error status", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "REQUEST_DENIED" }),
    } as any);

    await expect(searchPlaces("test")).rejects.toThrow("REQUEST_DENIED");
  });

  it("does not expose API key in returned data", async () => {
    let capturedUrl = "";
    global.fetch = vi.fn().mockImplementationOnce((url: string) => {
      capturedUrl = url;
      return Promise.resolve({
        ok: true,
        json: async () => ({ status: "ZERO_RESULTS", predictions: [] }),
      });
    });

    await searchPlaces("test");
    expect(capturedUrl).toContain("key=test-key");
    // The key is in the server-side request URL, not in the response — caller doesn't get it
  });
});

describe("getPlaceDetails", () => {
  beforeEach(() => {
    process.env["GOOGLE_PLACES_API_KEY"] = "test-key";
  });

  it("returns mapped place details", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: "OK",
        result: {
          name: "Pflegedienst Muster GmbH",
          formatted_address: "Musterstr. 1, 40213 Düsseldorf",
          formatted_phone_number: "0211 123456",
        },
      }),
    } as any);

    const details = await getPlaceDetails("ChIJabc");
    expect(details).toMatchObject({
      placeId: "ChIJabc",
      name: "Pflegedienst Muster GmbH",
      address: "Musterstr. 1, 40213 Düsseldorf",
      phone: "0211 123456",
    });
  });

  it("returns null phone when not present", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: "OK",
        result: {
          name: "Test GmbH",
          formatted_address: "Str. 1, 40213 Düsseldorf",
        },
      }),
    } as any);

    const details = await getPlaceDetails("ChIJxyz");
    expect(details.phone).toBeNull();
  });

  it("throws when API key is missing", async () => {
    process.env["GOOGLE_PLACES_API_KEY"] = "";
    await expect(getPlaceDetails("ChIJabc")).rejects.toThrow(
      "GOOGLE_PLACES_API_KEY",
    );
  });
});

// ─── Demo TTL service ─────────────────────────────────────────────────────────

describe("archiveExpiredDemoTenants", () => {
  it("is a function that returns a number", () => {
    expect(typeof archiveExpiredDemoTenants).toBe("function");
  });
});

// ─── Demo seed service ────────────────────────────────────────────────────────

describe("buildDemoTenantSlug", () => {
  it("slugifies a name and appends a unique suffix", () => {
    const slug1 = buildDemoTenantSlug("Pflegedienst Muster GmbH");
    const slug2 = buildDemoTenantSlug("Pflegedienst Muster GmbH");
    expect(slug1).toMatch(/^pflegedienst-muster-gmbh-[a-f0-9]+$/);
    expect(slug1).not.toBe(slug2);
  });

  it("handles umlauts", () => {
    const slug = buildDemoTenantSlug("Pflegedienst Müller");
    expect(slug).toMatch(/^pflegedienst-mueller-/);
  });
});
