import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { DocumentationEditor } from "../DocumentationEditor";

vi.mock("@/hooks/useDocumentation", () => ({
  useDocumentation: () => ({
    currentEntry: {
      id: "entry-1",
      patientId: "patient-1",
      visitId: "visit-1",
      title: "",
      content: "",
      status: "draft",
      updatedAt: new Date().toISOString(),
    },
    selectedTemplate: null,
    startEntry: vi.fn(),
    saveEntry: vi.fn(() => ({ id: "entry-1" })),
    updateContent: vi.fn(),
    updateTitle: vi.fn(),
    getTemplates: vi.fn(() => [
      { id: "tpl-1", name: "Vorlage auswählen", content: "" },
    ]),
    applyTemplate: vi.fn(),
  }),
}));

describe("DocumentationEditor", () => {
  const defaultProps = {
    patientName: "Maria Schmidt",
    visitId: "visit-1",
    patientId: "patient-1",
    onSave: vi.fn(),
    onCancel: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders patient name", () => {
    render(<DocumentationEditor {...defaultProps} />);
    expect(screen.getByText("Maria Schmidt")).toBeInTheDocument();
  });

  it("renders documentation title", () => {
    render(<DocumentationEditor {...defaultProps} />);
    expect(screen.getByText("Dokumentation")).toBeInTheDocument();
  });

  it("has close button with aria-label", () => {
    render(<DocumentationEditor {...defaultProps} />);
    const closeButton = screen.getByLabelText("Dokumentation schließen");
    expect(closeButton).toBeInTheDocument();
  });

  it("calls onCancel when close button clicked", () => {
    const mockOnCancel = vi.fn();
    render(<DocumentationEditor {...defaultProps} onCancel={mockOnCancel} />);
    const closeButton = screen.getByLabelText("Dokumentation schließen");
    fireEvent.click(closeButton);
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it("renders section tabs", () => {
    render(<DocumentationEditor {...defaultProps} />);
    expect(screen.getByText("SIS")).toBeInTheDocument();
    expect(screen.getByText("Maßnahmen")).toBeInTheDocument();
    expect(screen.getByText("Verlauf")).toBeInTheDocument();
  });

  it("has content textarea", () => {
    render(<DocumentationEditor {...defaultProps} />);
    const textarea = screen.getByPlaceholderText(
      /Dokumentieren Sie die durchgeführte Pflege/,
    );
    expect(textarea).toBeInTheDocument();
  });

  it("disables save button when content is empty", () => {
    render(<DocumentationEditor {...defaultProps} />);
    const saveButton = screen.getByRole("button", { name: /Speichern/i });
    expect(saveButton).toBeDisabled();
  });

  it("renders save and cancel buttons", () => {
    render(<DocumentationEditor {...defaultProps} />);
    expect(
      screen.getByRole("button", { name: /Speichern/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Abbrechen")).toBeInTheDocument();
  });

  it("calls onCancel when cancel button clicked", () => {
    const mockOnCancel = vi.fn();
    render(<DocumentationEditor {...defaultProps} onCancel={mockOnCancel} />);
    const cancelButton = screen.getByText("Abbrechen");
    fireEvent.click(cancelButton);
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it("displays character count", () => {
    render(<DocumentationEditor {...defaultProps} />);
    expect(screen.getByText(/Zeichen/)).toBeInTheDocument();
  });

  it("shows dropdown button for templates", () => {
    render(<DocumentationEditor {...defaultProps} />);
    expect(screen.getByText(/Vorlage auswählen/)).toBeInTheDocument();
  });

  it("displays status badge", () => {
    render(<DocumentationEditor {...defaultProps} />);
    expect(screen.getByText(/Status:/)).toBeInTheDocument();
  });

  it("has voice input placeholder button", () => {
    render(<DocumentationEditor {...defaultProps} />);
    expect(screen.getByText(/Voice-Input/)).toBeInTheDocument();
  });
});
