// @ts-nocheck
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ServiceRecordingScreen } from "../screens/service-recording";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe("ServiceRecordingScreen", () => {
  const defaultProps = {
    patientId: "patient-123",
    staffId: "staff-456",
  };

  it("renders the service recording form", () => {
    render(<ServiceRecordingScreen {...defaultProps} />, { wrapper });

    expect(screen.getByText("Leistung erfassen")).toBeInTheDocument();
    expect(screen.getByText("Leistung")).toBeInTheDocument();
    expect(screen.getByText("Datum")).toBeInTheDocument();
    expect(screen.getByText("Menge")).toBeInTheDocument();
  });

  it("shows LK buttons for quick selection", async () => {
    render(<ServiceRecordingScreen {...defaultProps} />, { wrapper });

    // Wait for LKs to load
    await waitFor(() => {
      expect(screen.getByText("LK01")).toBeInTheDocument();
    });

    // Check several LKs are visible
    expect(screen.getByText("LK03")).toBeInTheDocument();
    expect(screen.getByText("LK05")).toBeInTheDocument();
  });

  it("enables submit button only when LK is selected", async () => {
    render(<ServiceRecordingScreen {...defaultProps} />, { wrapper });

    const submitButton = screen.getByText("Erfassen");

    // Initially disabled
    expect(submitButton).toBeDisabled();

    // Select an LK
    const lk01Button = await waitFor(() => screen.getByText("LK01"));
    fireEvent.click(lk01Button);

    // Now enabled
    await waitFor(() => {
      expect(submitButton).not.toBeDisabled();
    });
  });

  it("allows quantity adjustment", async () => {
    render(<ServiceRecordingScreen {...defaultProps} />, { wrapper });

    const quantityInput = screen.getByDisplayValue("1") as HTMLInputElement;

    // Click + button
    const addButton = screen.getAllByText("+")[0];
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(quantityInput.value).toBe("2");
    });
  });

  it("calls onCancel when Cancel button is clicked", async () => {
    const onCancel = vi.fn();
    render(<ServiceRecordingScreen {...defaultProps} onCancel={onCancel} />, {
      wrapper,
    });

    const cancelButton = screen.getByText("Abbrechen");
    fireEvent.click(cancelButton);

    expect(onCancel).toHaveBeenCalled();
  });

  it("shows confirmation screen after creating service record", async () => {
    const onSuccess = vi.fn();
    render(<ServiceRecordingScreen {...defaultProps} onSuccess={onSuccess} />, {
      wrapper,
    });

    // Select LK
    const lk01Button = await waitFor(() => screen.getByText("LK01"));
    fireEvent.click(lk01Button);

    // Click create/erfassen button
    const erfassenButton = screen.getByText("Erfassen");
    fireEvent.click(erfassenButton);

    // Should show confirmation screen
    await waitFor(() => {
      expect(screen.getByText("Leistung bestätigen")).toBeInTheDocument();
    });
  });

  it("displays selected date in form", async () => {
    render(<ServiceRecordingScreen {...defaultProps} />, { wrapper });

    const today = new Date().toISOString().split("T")[0];
    const dateInput = screen.getByDisplayValue(today) as HTMLInputElement;

    expect(dateInput).toBeInTheDocument();

    // Change date
    fireEvent.change(dateInput, { target: { value: "2026-05-01" } });
    expect(dateInput.value).toBe("2026-05-01");
  });
});
