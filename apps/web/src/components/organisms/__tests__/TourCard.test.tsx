// @ts-nocheck
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TourCard } from "../TourCard";
import type { ScheduleTask } from "@/hooks/useSchedule";

describe("TourCard", () => {
  const defaultTask: ScheduleTask = {
    id: "task-1",
    tourId: "tour-1",
    patientId: "patient-1",
    patientName: "Maria Schmidt",
    address: "Hauptstr. 123, 10115 Berlin",
    careType: "Grundpflege",
    duration: 45,
    scheduledTime: new Date("2026-04-28T09:00:00"),
    status: "pending",
    notes: "Wundversorgung erforderlich",
  };

  it("renders patient name", () => {
    const mockOnSelect = vi.fn();
    render(<TourCard task={defaultTask} onSelect={mockOnSelect} />);
    expect(screen.getByText("Maria Schmidt")).toBeInTheDocument();
  });

  it("renders address", () => {
    const mockOnSelect = vi.fn();
    render(<TourCard task={defaultTask} onSelect={mockOnSelect} />);
    expect(screen.getByText("Hauptstr. 123, 10115 Berlin")).toBeInTheDocument();
  });

  it("renders care type badge", () => {
    const mockOnSelect = vi.fn();
    render(<TourCard task={defaultTask} onSelect={mockOnSelect} />);
    expect(screen.getByText("Grundpflege")).toBeInTheDocument();
  });

  it("renders notes badge when notes present", () => {
    const mockOnSelect = vi.fn();
    render(<TourCard task={defaultTask} onSelect={mockOnSelect} />);
    expect(screen.getByText(/Wundversorgung erforderlich/)).toBeInTheDocument();
  });

  it("calls onSelect when card is clicked", () => {
    const mockOnSelect = vi.fn();
    render(<TourCard task={defaultTask} onSelect={mockOnSelect} />);
    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(mockOnSelect).toHaveBeenCalledTimes(1);
  });

  it("shows start button for pending status", () => {
    const mockOnSelect = vi.fn();
    const mockOnStart = vi.fn();
    render(
      <TourCard
        task={{ ...defaultTask, status: "pending" }}
        onSelect={mockOnSelect}
        onStart={mockOnStart}
      />,
    );
    expect(screen.getByText("Start Check-in")).toBeInTheDocument();
  });

  it("calls onStart when start button clicked", () => {
    const mockOnSelect = vi.fn();
    const mockOnStart = vi.fn();
    render(
      <TourCard
        task={{ ...defaultTask, status: "pending" }}
        onSelect={mockOnSelect}
        onStart={mockOnStart}
      />,
    );
    const startButton = screen.getByText("Start Check-in");
    fireEvent.click(startButton);
    expect(mockOnStart).toHaveBeenCalledTimes(1);
  });

  it("hides start button for non-pending status", () => {
    const mockOnSelect = vi.fn();
    const mockOnStart = vi.fn();
    render(
      <TourCard
        task={{ ...defaultTask, status: "completed" }}
        onSelect={mockOnSelect}
        onStart={mockOnStart}
      />,
    );
    expect(screen.queryByText("Start Check-in")).not.toBeInTheDocument();
  });

  it("shows selected state with aria-pressed", () => {
    const mockOnSelect = vi.fn();
    const { container } = render(
      <TourCard task={defaultTask} onSelect={mockOnSelect} isSelected={true} />,
    );
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-pressed", "true");
  });

  it("displays scheduled time formatted", () => {
    const mockOnSelect = vi.fn();
    render(<TourCard task={defaultTask} onSelect={mockOnSelect} />);
    expect(screen.getByText(/09:00/)).toBeInTheDocument();
  });

  it("displays duration", () => {
    const mockOnSelect = vi.fn();
    render(<TourCard task={defaultTask} onSelect={mockOnSelect} />);
    expect(screen.getByText("(45 min)")).toBeInTheDocument();
  });
});
