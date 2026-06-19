import { db } from "@aivio/db";
import { doctorsDirectory } from "@aivio/db";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

describe("Doctors Directory Search", () => {
  const testDoctors = [
    {
      lanr: "111111111",
      bsnr: "222222222",
      vorname: "Max",
      nachname: "Mustermann",
      fachgebiet: "Allgemeinmedizin",
      praxisName: "Praxis Mustermann",
      street: "Hauptstr. 1",
      postalCode: "10115",
      city: "Berlin",
      phone: "030-12345678",
      bundesland: "Berlin",
    },
    {
      lanr: "333333333",
      bsnr: "444444444",
      vorname: "Erika",
      nachname: "Musterfrau",
      fachgebiet: "Kardiologie",
      praxisName: "Kardiologie Musterfrau",
      street: "Berliner Str. 10",
      postalCode: "80331",
      city: "München",
      phone: "089-87654321",
      bundesland: "Bayern",
    },
    {
      lanr: "555555555",
      bsnr: "666666666",
      vorname: "Hans",
      nachname: "Arzt",
      fachgebiet: "Pädiatrie",
      praxisName: "Kinderarztpraxis",
      street: "Musterweg 5",
      postalCode: "10115",
      city: "Berlin",
      phone: "030-11111111",
      bundesland: "Berlin",
    },
  ];

  beforeAll(async () => {
    await db
      .delete(doctorsDirectory)
      .where(sql`lanr IN (${testDoctors[0].lanr}, ${testDoctors[1].lanr}, ${testDoctors[2].lanr})`);
    await db.insert(doctorsDirectory).values(testDoctors);
  });

  afterAll(async () => {
    await db
      .delete(doctorsDirectory)
      .where(sql`lanr IN (${testDoctors[0].lanr}, ${testDoctors[1].lanr}, ${testDoctors[2].lanr})`);
  });

  describe("Search by Name", () => {
    it("should find doctor by last name", async () => {
      const results = await db
        .select()
        .from(doctorsDirectory)
        .where(sql`nachname LIKE ${"%Mustermann"}`)
        .limit(10);

      expect(results).toHaveLength(1);
      expect(results[0].nachname).toBe("Mustermann");
      expect(results[0].vorname).toBe("Max");
    });

    it("should find doctor by first name", async () => {
      const results = await db
        .select()
        .from(doctorsDirectory)
        .where(sql`vorname LIKE ${"%Erika"}`)
        .limit(10);

      expect(results).toHaveLength(1);
      expect(results[0].nachname).toBe("Musterfrau");
      expect(results[0].vorname).toBe("Erika");
    });

    it("should handle partial matches", async () => {
      const results = await db
        .select()
        .from(doctorsDirectory)
        .where(sql`nachname ILIKE ${"%arzt"}`)
        .limit(10);

      expect(results.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Search by Postal Code", () => {
    it("should find doctors by postal code", async () => {
      const results = await db
        .select()
        .from(doctorsDirectory)
        .where(eq(doctorsDirectory.postalCode, "10115"))
        .limit(10);

      expect(results.length).toBeGreaterThanOrEqual(2);
      for (const r of results) {
        expect(r.postalCode).toBe("10115");
      }
    });

    it("should return empty for non-existent postal code", async () => {
      const results = await db
        .select()
        .from(doctorsDirectory)
        .where(eq(doctorsDirectory.postalCode, "99999"))
        .limit(10);

      expect(results).toHaveLength(0);
    });
  });

  describe("Search by Specialty", () => {
    it("should find doctor by specialty", async () => {
      const results = await db
        .select()
        .from(doctorsDirectory)
        .where(sql`fachgebiet LIKE ${"%Kardiologie"}`)
        .limit(10);

      // Seed data (migration 0085) also contains Kardiologie doctors
      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results.every((r) => r.fachgebiet === "Kardiologie")).toBe(true);
    });

    it("should handle case-insensitive search", async () => {
      const results = await db
        .select()
        .from(doctorsDirectory)
        .where(sql`LOWER(fachgebiet) LIKE ${"%kardiologie"}`)
        .limit(10);

      // Seed data (migration 0085) also contains Kardiologie doctors
      expect(results.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Combined Filters", () => {
    it("should combine name and postal code filters", async () => {
      const results = await db
        .select()
        .from(doctorsDirectory)
        .where(
          sql`${doctorsDirectory.postalCode} = ${"10115"} AND ${doctorsDirectory.nachname} LIKE ${"%mann"}`
        )
        .limit(10);

      expect(results).toHaveLength(1);
      expect(results[0].nachname).toBe("Mustermann");
      expect(results[0].postalCode).toBe("10115");
    });
  });

  describe("Result Ordering", () => {
    it("should respect LIMIT clause", async () => {
      const limit = 2;
      const results = await db.select().from(doctorsDirectory).limit(limit);

      expect(results.length).toBeLessThanOrEqual(limit);
    });
  });
});
