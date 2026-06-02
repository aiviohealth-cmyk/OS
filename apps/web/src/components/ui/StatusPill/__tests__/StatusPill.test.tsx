import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusPill } from "../../StatusPill";
import { STATUS_CONFIG } from "../__mocks__";

describe("StatusPill", () => {
  const testStatuses: Array<
    "active" | "inactive" | "draft" | "planned" | "live" | "conflict" | "waiting"
  > = ["active", "inactive", "draft", "planned", "live", "conflict", "waiting"];

  for (const status of testStatuses) {
    it(`should render ${status} status pill`, () => {
      render(<StatusPill status={status} />);
      const label = STATUS_CONFIG[status].label;
      expect(screen.getByText(new RegExp(label, "i"))).toBeInTheDocument();
    });
  }

  it("should render with sm size", () => {
    render(<StatusPill status="active" size="sm" />);
    expect(screen.getByText(/Aktiv/i)).toBeInTheDocument();
  });

  it("should render with md size", () => {
    render(<StatusPill status="active" size="md" />);
    expect(screen.getByText(/Aktiv/i)).toBeInTheDocument();
  });

  it("should render children when provided", () => {
    render(
      <StatusPill status="active">
        <span data-testid="child-icon">icon</span>
      </StatusPill>
    );
    expect(screen.getByTestId("child-icon")).toBeInTheDocument();
  });
});
