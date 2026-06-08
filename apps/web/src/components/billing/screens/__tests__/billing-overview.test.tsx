import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BillingOverviewScreen } from "../billing-overview";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe("BillingOverviewScreen", () => {
  const defaultProps = {
    year: 2026,
    month: 6,
  };

  it("renders billing header", async () => {
    render(<BillingOverviewScreen {...defaultProps} />, { wrapper });

    expect(await screen.findByText("Abrechnung")).toBeInTheDocument();
  });

  it("renders month navigation", () => {
    render(<BillingOverviewScreen {...defaultProps} />, { wrapper });

    expect(screen.getByText("Abrechnung")).toBeInTheDocument();
    expect(screen.getByLabelText("Monat auswählen")).toBeInTheDocument();
    expect(screen.getByLabelText("Vorheriger Monat")).toBeInTheDocument();
    expect(screen.getByLabelText("Nächster Monat")).toBeInTheDocument();
  });

  it("renders KPI cards after data loads", async () => {
    vi.mock("@/lib/api/billing", async () => {
      const actual = await vi.importActual<typeof import("@/lib/api/billing")>("@/lib/api/billing");
      return {
        ...actual,
        billingClient: {
          listBillingClaims: vi.fn().mockResolvedValue({ data: [] }),
          getBillingDashboard: vi.fn().mockResolvedValue({
            openClaims: 3,
            errorRate: 0.025,
            awaitingCassettes: 1,
            rejectedCount: 2,
          }),
          getBillingSparkline: vi.fn().mockResolvedValue([]),
        },
      };
    });

    render(<BillingOverviewScreen {...defaultProps} />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText("Offene Forderungen")).toBeInTheDocument();
    });

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Fehlerquote")).toBeInTheDocument();
    expect(screen.getByText("2.5%")).toBeInTheDocument();
    expect(screen.getByText("Ausstehende Kassen")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Abgelehnt")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });
});
