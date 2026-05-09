import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VehicleSelector } from "../VehicleSelector/VehicleSelector";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

vi.mock("@/lib/api/client", () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe("VehicleSelector", () => {
  const mockVehicles = [
    {
      id: "v1",
      name: "Fahrzeug A",
      licensePlate: "ABC-123",
      type: "pkw" as const,
      status: "active" as const,
      capacityPersons: 4,
    },
    {
      id: "v2",
      name: "Fahrzeug B",
      licensePlate: "DEF-456",
      type: "transporter" as const,
      status: "active" as const,
      capacityPersons: 3,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiClient.get).mockResolvedValue(mockVehicles);
  });

  it("renders loading state initially", () => {
    render(
      <VehicleSelector
        tourId="t1"
        initialVehicleId={null}
        onChange={vi.fn()}
      />,
      {
        wrapper,
      },
    );
    expect(screen.getByText("Lädt..."));
  });

  it("displays vehicle options when clicked", async () => {
    const onChange = vi.fn();
    render(
      <VehicleSelector
        tourId="t1"
        initialVehicleId={null}
        onChange={onChange}
      />,
      {
        wrapper,
      },
    );

    await waitFor(() =>
      expect(screen.getByText("Fahrzeug wählen")).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByText("Fahrzeug wählen"));

    expect(screen.getByText("Kein Fahrzeug")).toBeInTheDocument();
    expect(screen.getByText("Fahrzeug A")).toBeInTheDocument();
    expect(screen.getByText("ABC-123")).toBeInTheDocument();
    expect(screen.getByText("Fahrzeug B")).toBeInTheDocument();
    expect(screen.getByText("DEF-456")).toBeInTheDocument();
  });

  it("calls onChange and API when vehicle is selected", async () => {
    const onChange = vi.fn();
    vi.mocked(apiClient.patch).mockResolvedValue({});

    render(
      <VehicleSelector
        tourId="t1"
        initialVehicleId={null}
        onChange={onChange}
      />,
      {
        wrapper,
      },
    );

    await waitFor(() =>
      expect(screen.getByText("Fahrzeug wählen")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByText("Fahrzeug wählen"));

    fireEvent.click(screen.getByText("Fahrzeug A"));

    await waitFor(() => expect(onChange).toHaveBeenCalledWith("v1"));

    expect(apiClient.patch).toHaveBeenCalledWith("/v1/tours/t1", {
      vehicleId: "v1",
    });
  });

  it("handles API error gracefully", async () => {
    const onChange = vi.fn();
    vi.mocked(apiClient.patch).mockRejectedValue(new Error("Network error"));

    render(
      <VehicleSelector
        tourId="t1"
        initialVehicleId={null}
        onChange={onChange}
      />,
      {
        wrapper,
      },
    );

    await waitFor(() =>
      expect(screen.getByText("Fahrzeug wählen")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByText("Fahrzeug wählen"));

    fireEvent.click(screen.getByText("Fahrzeug A"));

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(null));
  });
});
