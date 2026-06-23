import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db, doctorsDirectory } from "@orai/db";
import { sql } from "drizzle-orm";

/**
 * Test suite for full-text search on doctors_directory
 *
 * Tests verify:
 * 1. GIN index exists and is used
 * 2. Full-text search returns relevant results
 * 3. Search ranking works correctly
 */

describe("Doctors Directory Full-Text Search", () => {
  beforeAll(async () => {
    // Insert test data
    await db.insert(doctorsDirectory).values([
      {
        id: "test-doctor-1",
        nachname: "Müller",
        vorname: "Hans",
        fachgebiet: "Allgemeinmedizin",
        city: "Berlin",
        postalCode: "10115",
        street: "Hauptstraße 1",
        active: true,
      },
      {
        id: "test-doctor-2",
        nachname: "Müller",
        vorname: "Petra",
        fachgebiet: "Kardiologie",
        city: "München",
        postalCode: "80331",
        street: "Bahnhofstraße 2",
        active: true,
      },
      {
        id: "test-doctor-3",
        nachname: "Schmidt",
        vorname: "Thomas",
        fachgebiet: "Allgemeinmedizin",
        city: "Hamburg",
        postalCode: "20095",
        street: "Mühlenweg 3",
        active: true,
      },
    ]);
  });

  afterAll(async () => {
    // Clean up test data
    await db
      .delete(doctorsDirectory)
      .where(sql`id IN ('test-doctor-1', 'test-doctor-2', 'test-doctor-3')`);
  });

  it("should have GIN index for search_vector", async () => {
    const result = await db.execute(sql`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE tablename = 'doctors_directory'
      AND indexdef ILIKE '%using gin%'
    `);

    expect(result.length).toBeGreaterThan(0);
    expect(result[0].indexdef).toContain("gin");
  });

  it("should find doctors by last name using full-text search", async () => {
    const searchQuery = "müller";
    const results = await db
      .select()
      .from(doctorsDirectory)
      .where(sql`${doctorsDirectory.searchVector} @@ to_tsquery('german', ${searchQuery})`);

    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results.some((r) => r.nachname === "Müller")).toBe(true);
  });

  it("should find doctors by city", async () => {
    const searchQuery = "berlin";
    const results = await db
      .select()
      .from(doctorsDirectory)
      .where(sql`${doctorsDirectory.searchVector} @@ to_tsquery('german', ${searchQuery})`);

    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].city).toBe("Berlin");
  });

  it("should rank results by relevance", async () => {
    const searchQuery = "müller";
    const results = await db
      .select({
        id: doctorsDirectory.id,
        nachname: doctorsDirectory.nachname,
        rank: sql`ts_rank(${doctorsDirectory.searchVector}, to_tsquery('german', ${searchQuery}))`,
      })
      .from(doctorsDirectory)
      .where(sql`${doctorsDirectory.searchVector} @@ to_tsquery('german', ${searchQuery})`)
      .orderBy(
        sql`ts_rank(${doctorsDirectory.searchVector}, to_tsquery('german', ${searchQuery})) DESC`
      );

    expect(results.length).toBeGreaterThanOrEqual(2);
    // Results should be ordered by rank (descending)
    if (results.length > 1) {
      expect(results[0].rank).toBeGreaterThanOrEqual(results[1].rank);
    }
  });

  it("should handle multi-term searches", async () => {
    const searchQuery = "müller & berlin";
    const results = await db
      .select()
      .from(doctorsDirectory)
      .where(sql`${doctorsDirectory.searchVector} @@ to_tsquery('german', ${searchQuery})`);

    // Should find Müller from Berlin (exact match for both terms)
    expect(results.length).toBeGreaterThanOrEqual(1);
  });
});
