import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TourHeader } from "../TourHeader";

describe("TourHeader", () => {
  const testDate = new Date("2026-04-28");

  const defaultProps = {
    date: testDate,
    nurseName: "Sandra Klein",
    completedCount: 3,
    totalCount: 8,
    isOffline: false,
    syncStatus: "idle" as const,
  };

  it("renders nurse name", () => {
    render(<TourHeader {...defaultProps} />);
    expect(screen.getByText("Sandra Klein")).toBeInTheDocument();
  });

  it("renders date formatted in German", () => {
    render(<TourHeader {...defaultProps} />);
    const formattedDate = testDate.toLocaleDateString("de-DE", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    expect(screen.getByText(formattedDate)).toBeInTheDocument();
  });

  it("displays progress count", () => {
    render(<TourHeader {...defaultProps} />);
    expect(screen.getByText("3/8")).toBeInTheDocument();
  });

  it("shows offline indicator when offline", () => {
    render(<TourHeader {...defaultProps} isOffline={true} />);
    expect(screen.getByText("Offline")).toBeInTheDocument();
  });

  it("shows syncing indicator when syncing", () => {
    render(<TourHeader {...defaultProps} syncStatus="syncing" />);
    expect(screen.getByText("Synchronisiert...")).toBeInTheDocument();
  });

  it("shows sync error indicator when error", () => {
    render(<TourHeader {...defaultProps} syncStatus="error" />);
    expect(screen.getByText("Sync Fehler")).toBeInTheDocument();
  });

  it("hides status indicators when idle and online", () => {
    render(
      <TourHeader {...defaultProps} isOffline={false} syncStatus="idle" />,
    );
    expect(screen.queryByText("Offline")).not.toBeInTheDocument();
    expect(screen.queryByText("Synchronisiert...")).not.toBeInTheDocument();
    expect(screen.queryByText("Sync Fehler")).not.toBeInTheDocument();
  });

  it("calculates progress percentage correctly", () => {
    const { container } = render(
      <TourHeader {...defaultProps} completedCount={4} totalCount={8} />,
    );
    const progressBar = container.querySelector('div[style*="width"]');
    expect(progressBar).toHaveStyle({ width: "50%" });
  });

  it("handles zero total count", () => {
    render(<TourHeader {...defaultProps} completedCount={0} totalCount={0} />);
    expect(screen.getByText("0/0")).toBeInTheDocument();
  });
});
