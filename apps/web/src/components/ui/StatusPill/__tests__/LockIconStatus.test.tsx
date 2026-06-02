import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LockIconStatus } from "../LockIconStatus";
import { STATUS_CONFIG } from "../__mocks__";

describe("LockIconStatus", () => {
  const testStatuses: Array<
    "active" | "inactive" | "draft" | "planned" | "live" | "conflict" | "waiting"
  > = ["active", "inactive", "draft", "planned", "live", "conflict", "waiting"];

  for (const status of testStatuses) {
    it(`should render ${status} status with label from config`, () => {
      render(<LockIconStatus status={status} />);
      const label = STATUS_CONFIG[status].label;
      expect(screen.getByText(new RegExp(label, "i"))).toBeInTheDocument();
    });
  }

  it("should render with sm size", () => {
    render(<LockIconStatus status="active" size="sm" />);
    expect(screen.getByText(/Aktiv/i)).toBeInTheDocument();
  });

  it("should render with md size", () => {
    render(<LockIconStatus status="active" size="md" />);
    expect(screen.getByText(/Aktiv/i)).toBeInTheDocument();
  });
});
