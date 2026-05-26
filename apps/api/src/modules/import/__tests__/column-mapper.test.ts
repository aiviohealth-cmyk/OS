import { describe, it, expect } from "vitest";
import {
  autoMapColumns,
  autoMapStaffColumns,
  applyMapping,
  applyStaffMapping,
  validateMappedRow,
  validateMappedStaffRow,
} from "../services/column-mapper.js";

describe("autoMapColumns (patients)", () => {
  it("maps standard German headers", () => {
    const result = autoMapColumns(["Vorname", "Nachname", "Geburtsdatum", "PLZ", "Ort"]);
    expect(result["Vorname"]).toBe("firstName");
    expect(result["Nachname"]).toBe("lastName");
    expect(result["Geburtsdatum"]).toBe("dateOfBirth");
    expect(result["PLZ"]).toBe("postalCode");
    expect(result["Ort"]).toBe("city");
  });

  it("maps Medifox-style headers case-insensitively", () => {
    const result = autoMapColumns(["VORNAME", "NACHNAME", "GEB.DATUM", "PFLEGEGRAD"]);
    expect(result["VORNAME"]).toBe("firstName");
    expect(result["NACHNAME"]).toBe("lastName");
    expect(result["GEB.DATUM"]).toBe("dateOfBirth");
    expect(result["PFLEGEGRAD"]).toBe("pflegeGrad");
  });

  it("ignores unknown headers", () => {
    const result = autoMapColumns(["UnbekanntesSpalte", "Vorname"]);
    expect(result["UnbekanntesSpalte"]).toBeUndefined();
    expect(result["Vorname"]).toBe("firstName");
  });

  it("returns empty object for empty headers", () => {
    expect(autoMapColumns([])).toEqual({});
  });

  it("maps Anrede to salutation (not gender)", () => {
    const result = autoMapColumns(["Anrede"]);
    expect(result["Anrede"]).toBe("salutation");
  });

  it("does not map anrede to gender", () => {
    const result = autoMapColumns(["Anrede"]);
    expect(result["Anrede"]).not.toBe("gender");
  });
});

describe("autoMapStaffColumns", () => {
  it("maps anrede to salutation (not gender)", () => {
    const result = autoMapStaffColumns(["anrede"]);
    expect(result["anrede"]).toBe("salutation");
  });

  it("maps staff-specific headers", () => {
    const result = autoMapStaffColumns([
      "Vorname",
      "Nachname",
      "Beschäftigungsart",
      "Qualifikation",
      "Eintrittsdatum",
    ]);
    expect(result["Vorname"]).toBe("firstName");
    expect(result["Nachname"]).toBe("lastName");
    expect(result["Beschäftigungsart"]).toBe("employmentType");
    expect(result["Qualifikation"]).toBe("qualifications");
    expect(result["Eintrittsdatum"]).toBe("startDate");
  });
});

describe("applyMapping", () => {
  it("applies column mapping to raw row", () => {
    const rawRow = { Vorname: "Hans", Nachname: "Müller", PLZ: "12345" };
    const mapping = {
      Vorname: "firstName",
      Nachname: "lastName",
      PLZ: "postalCode",
    };
    const result = applyMapping(rawRow, mapping);
    expect(result).toEqual({
      firstName: "Hans",
      lastName: "Müller",
      postalCode: "12345",
    });
  });

  it("skips headers not in raw row", () => {
    const rawRow = { Vorname: "Hans" };
    const mapping = { Vorname: "firstName", Nachname: "lastName" };
    const result = applyMapping(rawRow, mapping);
    expect(result).toEqual({ firstName: "Hans" });
  });
});

describe("applyStaffMapping", () => {
  it("applies staff column mapping", () => {
    const rawRow = {
      Vorname: "Anna",
      Nachname: "Schmidt",
      Eintrittsdatum: "2020-01-01",
    };
    const mapping = {
      Vorname: "firstName",
      Nachname: "lastName",
      Eintrittsdatum: "startDate",
    };
    const result = applyStaffMapping(rawRow, mapping);
    expect(result).toEqual({
      firstName: "Anna",
      lastName: "Schmidt",
      startDate: "2020-01-01",
    });
  });
});

describe("validateMappedRow (patients)", () => {
  it("returns null for valid row", () => {
    const row = {
      firstName: "Hans",
      lastName: "Müller",
      dateOfBirth: "1950-01-15",
    };
    expect(validateMappedRow(row)).toBeNull();
  });

  it("returns error when firstName missing", () => {
    const row = { lastName: "Müller", dateOfBirth: "1950-01-15" };
    expect(validateMappedRow(row)).toContain("firstName");
  });

  it("returns error when lastName missing", () => {
    const row = { firstName: "Hans", dateOfBirth: "1950-01-15" };
    expect(validateMappedRow(row)).toContain("lastName");
  });

  it("returns error when dateOfBirth missing", () => {
    const row = { firstName: "Hans", lastName: "Müller" };
    expect(validateMappedRow(row)).toContain("dateOfBirth");
  });

  it("returns error for empty string values", () => {
    const row = {
      firstName: "",
      lastName: "Müller",
      dateOfBirth: "1950-01-15",
    };
    expect(validateMappedRow(row)).toContain("firstName");
  });
});

describe("validateMappedStaffRow", () => {
  it("returns null for valid staff row", () => {
    const row = { firstName: "Anna", lastName: "Schmidt" };
    expect(validateMappedStaffRow(row)).toBeNull();
  });

  it("returns error when firstName missing", () => {
    const row = { lastName: "Schmidt" };
    expect(validateMappedStaffRow(row)).toContain("firstName");
  });

  it("returns error when lastName missing", () => {
    const row = { firstName: "Anna" };
    expect(validateMappedStaffRow(row)).toContain("lastName");
  });

  it("allows missing dateOfBirth for staff", () => {
    const row = { firstName: "Anna", lastName: "Schmidt" };
    expect(validateMappedStaffRow(row)).toBeNull();
  });
});
