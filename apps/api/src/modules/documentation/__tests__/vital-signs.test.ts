import { describe, it, expect } from "vitest";
import { VitalSignsService } from "../services/vital-signs.js";
import { VITAL_SIGN_DEFAULTS } from "@aivio/db";

describe("VitalSignsService.computeAlertFlags", () => {
  const service = new VitalSignsService("test-tenant" as any);

  it("returns no alerts when all values within normal range", () => {
    const reading = {
      systolicBp: 120,
      diastolicBp: 80,
      pulse: 72,
      temperature: "36.8",
      bloodGlucose: "100",
      o2Saturation: 98,
      painNrs: 2,
    };
    const flags = (service as any).computeAlertFlags(
      reading,
      VITAL_SIGN_DEFAULTS,
    );
    expect(Object.values(flags).every((v) => v === false)).toBe(true);
  });

  it("flags systolicBp when above max threshold", () => {
    const reading = { systolicBp: 190 };
    const flags = (service as any).computeAlertFlags(
      reading,
      VITAL_SIGN_DEFAULTS,
    );
    expect(flags["systolic_bp"]).toBe(true);
  });

  it("flags systolicBp when below min threshold", () => {
    const reading = { systolicBp: 80 };
    const flags = (service as any).computeAlertFlags(
      reading,
      VITAL_SIGN_DEFAULTS,
    );
    expect(flags["systolic_bp"]).toBe(true);
  });

  it("flags o2Saturation when below min threshold", () => {
    const reading = { o2Saturation: 88 };
    const flags = (service as any).computeAlertFlags(
      reading,
      VITAL_SIGN_DEFAULTS,
    );
    expect(flags["o2_saturation"]).toBe(true);
  });

  it("flags painNrs when above max threshold", () => {
    const reading = { painNrs: 7 };
    const flags = (service as any).computeAlertFlags(
      reading,
      VITAL_SIGN_DEFAULTS,
    );
    expect(flags["pain_nrs"]).toBe(true);
  });

  it("does not flag null/undefined metrics", () => {
    const reading = { systolicBp: null, pulse: undefined };
    const flags = (service as any).computeAlertFlags(
      reading,
      VITAL_SIGN_DEFAULTS,
    );
    expect(flags["systolic_bp"]).toBe(false);
    expect(flags["pulse"]).toBe(false);
  });

  it("respects patient-specific threshold overrides", () => {
    const customThresholds = {
      ...VITAL_SIGN_DEFAULTS,
      systolic_bp: { min: 100, max: 150 },
    };
    const reading = { systolicBp: 160 };
    const flags = (service as any).computeAlertFlags(reading, customThresholds);
    expect(flags["systolic_bp"]).toBe(true);

    const readingOk = { systolicBp: 145 };
    const flagsOk = (service as any).computeAlertFlags(
      readingOk,
      customThresholds,
    );
    expect(flagsOk["systolic_bp"]).toBe(false);
  });
});

describe("VitalSignsService instance", () => {
  it("can be instantiated with a tenant ID", () => {
    const service = new VitalSignsService("test-tenant" as any);
    expect(service).toBeDefined();
    expect(service.findByPatientId).toBeDefined();
    expect(service.create).toBeDefined();
    expect(service.bulkSync).toBeDefined();
    expect(service.getDeltaSync).toBeDefined();
    expect(service.getThresholds).toBeDefined();
    expect(service.setThreshold).toBeDefined();
  });
});
