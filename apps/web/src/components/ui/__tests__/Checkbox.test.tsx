import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Checkbox } from "../Checkbox";

describe("Checkbox", () => {
  it("renders with label", () => {
    const mockOnCheckedChange = vi.fn();
    render(
      <Checkbox checked={false} onCheckedChange={mockOnCheckedChange} label="Test checkbox" />
    );
    expect(screen.getByText("Test checkbox")).toBeInTheDocument();
  });

  it("shows unchecked state", () => {
    const mockOnCheckedChange = vi.fn();
    render(
      <Checkbox checked={false} onCheckedChange={mockOnCheckedChange} label="Test checkbox" />
    );
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).not.toBeChecked();
  });

  it("shows checked state", () => {
    const mockOnCheckedChange = vi.fn();
    render(<Checkbox checked={true} onCheckedChange={mockOnCheckedChange} label="Test checkbox" />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toBeChecked();
  });

  it("calls onCheckedChange when clicked", () => {
    const mockOnCheckedChange = vi.fn();
    render(
      <Checkbox checked={false} onCheckedChange={mockOnCheckedChange} label="Test checkbox" />
    );
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);
    expect(mockOnCheckedChange).toHaveBeenCalledWith(true);
    expect(mockOnCheckedChange).toHaveBeenCalledTimes(1);
  });

  it("calls onCheckedChange with false when unchecked from checked state", () => {
    const mockOnCheckedChange = vi.fn();
    render(<Checkbox checked={true} onCheckedChange={mockOnCheckedChange} label="Test checkbox" />);
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);
    expect(mockOnCheckedChange).toHaveBeenCalledWith(false);
  });

  it("is disabled when disabled prop is true", () => {
    const mockOnCheckedChange = vi.fn();
    render(
      <Checkbox
        checked={false}
        onCheckedChange={mockOnCheckedChange}
        label="Test checkbox"
        disabled={true}
      />
    );
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toBeDisabled();
  });

  it("does not call onCheckedChange when disabled", () => {
    const mockOnCheckedChange = vi.fn();
    render(
      <Checkbox
        checked={false}
        onCheckedChange={mockOnCheckedChange}
        label="Test checkbox"
        disabled={true}
      />
    );
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);
    expect(mockOnCheckedChange).not.toHaveBeenCalled();
  });

  it("has correct touch target size (44x44px)", () => {
    const mockOnCheckedChange = vi.fn();
    const { container } = render(
      <Checkbox checked={false} onCheckedChange={mockOnCheckedChange} label="Test checkbox" />
    );
    const checkboxRoot = container.firstChild?.firstChild as HTMLElement;
    expect(checkboxRoot).toHaveClass("h-[44px]");
    expect(checkboxRoot).toHaveClass("w-[44px]");
  });
});
