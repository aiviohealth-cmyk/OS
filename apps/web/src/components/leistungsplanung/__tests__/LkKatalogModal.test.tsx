import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LkKatalogModal } from "../LkKatalogModal";

describe("LkKatalogModal", () => {
  const defaultProps = {
    bundesland: "NRW",
    onAdd: vi.fn(),
    onClose: vi.fn(),
  };

  it("renders modal header with bundesland", () => {
    render(<LkKatalogModal {...defaultProps} />);

    expect(screen.getByText(/Leistungskatalog — NRW/i)).toBeInTheDocument();
  });

  it("shows basic service entries", () => {
    render(<LkKatalogModal {...defaultProps} />);

    expect(screen.getByText(/Kleine Morgen- oder Abendtoilette/)).toBeInTheDocument();
  });

  it("shows empty state when no services match", () => {
    render(<LkKatalogModal {...defaultProps} />);

    const searchInput = screen.getByPlaceholderText(/LK-Nummer oder Name suchen/i);
    fireEvent.change(searchInput, { target: { value: "nonexistent" } });

    expect(screen.getByText(/Keine Leistungen gefunden/i)).toBeInTheDocument();
  });
});
