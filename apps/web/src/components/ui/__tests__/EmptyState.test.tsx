import { render, screen } from "@testing-library/react";
import { FileText } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { EmptyState } from "../EmptyState";

describe("EmptyState", () => {
  it("renders title and icon", () => {
    render(
      <EmptyState
        icon={FileText}
        title="Noch keine Kostenvoranschläge"
        description="Erstellen Sie den ersten Kostenvoranschlag."
      />
    );
    expect(screen.getByText("Noch keine Kostenvoranschläge")).toBeInTheDocument();
    expect(screen.getByText("Erstellen Sie den ersten Kostenvoranschlag.")).toBeInTheDocument();
  });

  it("renders action button when provided", () => {
    const mockOnClick = vi.fn();
    render(
      <EmptyState
        icon={FileText}
        title="Noch keine Einträge"
        action={{ label: "+ Eintrag erstellen", onClick: mockOnClick }}
      />
    );
    expect(screen.getByText("+ Eintrag erstellen")).toBeInTheDocument();
  });

  it("calls onClick when action button is clicked", () => {
    const mockOnClick = vi.fn();
    render(
      <EmptyState
        icon={FileText}
        title="Noch keine Einträge"
        action={{ label: "+ Eintrag erstellen", onClick: mockOnClick }}
      />
    );
    const button = screen.getByText("+ Eintrag erstellen");
    button.click();
    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it("does not render description when not provided", () => {
    render(<EmptyState icon={FileText} title="Nur Titel" />);
    expect(screen.getByText("Nur Titel")).toBeInTheDocument();
  });

  it("applies custom className", () => {
    const { container } = render(
      <EmptyState icon={FileText} title="Test" className="custom-class" />
    );
    expect(container.firstChild).toHaveClass("custom-class");
  });

  it("renders icon with correct styling", () => {
    const { container } = render(<EmptyState icon={FileText} title="Test" />);
    const icon = container.querySelector("svg");
    expect(icon).toHaveClass("h-12", "w-12", "text-brand-slate");
  });
});
