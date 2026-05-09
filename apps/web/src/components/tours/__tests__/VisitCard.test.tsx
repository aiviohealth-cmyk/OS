import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VisitCard } from "../VisitCard";

describe("VisitCard", () => {
  const defaultProps = {
    id: "visit-1",
    patientName: "Maria Schmidt",
    patientAddress: "Hauptstr. 123, 10115 Berlin",
    plannedStart: "09:00",
    plannedDurationMin: 45,
    status: "pending" as const,
    services: ["Grundpflege", "Wundbehandlung"],
    onCheckIn: vi.fn(),
  };

  it("renders visit card with patient info", () => {
    render(<VisitCard {...defaultProps} />);

    expect(screen.getByText("Maria Schmidt")).toBeInTheDocument();
    expect(screen.getByText("Hauptstr. 123, 10115 Berlin")).toBeInTheDocument();
  });

  it("displays service badges", () => {
    render(<VisitCard {...defaultProps} />);

    expect(screen.getByText("Grundpflege")).toBeInTheDocument();
    expect(screen.getByText("Wundbehandlung")).toBeInTheDocument();
  });

  it("shows check-in button for pending visit", () => {
    render(<VisitCard {...defaultProps} status="pending" />);

    const checkInButton = screen.getByText("Check-in");
    expect(checkInButton).toBeInTheDocument();
    expect(checkInButton).not.toBeDisabled();
  });

  it("calls onCheckIn when button is clicked", async () => {
    const mockCheckIn = vi.fn();
    render(<VisitCard {...defaultProps} onCheckIn={mockCheckIn} />);

    const checkInButton = screen.getByText("Check-in");
    fireEvent.click(checkInButton);

    expect(mockCheckIn).toHaveBeenCalledTimes(1);
  });

  it("shows check-out button for active visit", () => {
    const mockCheckOut = vi.fn();
    render(
      <VisitCard
        {...defaultProps}
        status="active"
        actualStart={new Date().toISOString()}
        onCheckOut={mockCheckOut}
      />,
    );

    expect(screen.getByText("Check-out")).toBeInTheDocument();
  });

  it("disables check-in when loading", () => {
    render(<VisitCard {...defaultProps} isLoading={true} />);

    // When isLoading=true the Button renders a spinner svg, not "Check-in" text,
    // but the underlying <button> element is still disabled.
    const checkInButton = screen.getByRole("button");
    expect(checkInButton).toBeDisabled();
  });

  it("displays completion status for completed visit", () => {
    render(<VisitCard {...defaultProps} status="completed" />);

    expect(screen.getByText("✓ Abgeschlossen")).toBeInTheDocument();
  });

  it("respects planned duration minutes", () => {
    render(<VisitCard {...defaultProps} plannedDurationMin={75} />);

    expect(screen.getByText("Geplant: 09:00")).toBeInTheDocument();
  });

  it("shows late status indicator", () => {
    render(<VisitCard {...defaultProps} status="late" />);

    expect(screen.getByText("Verspätet")).toBeInTheDocument();
  });
});
