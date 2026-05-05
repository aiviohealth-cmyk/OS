import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VehicleSelector } from "../VehicleSelector/VehicleSelector";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Mock API client
jest.mock("@/lib/api/client", () => ({
  apiClient: {
    get: jest.fn(),
    patch: jest.fn()
  }
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false
    }
  }
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    {children}
  </QueryClientProvider>
);

describe("VehicleSelector", () => {
  const mockVehicles = [
    { id: "v1", name: "Fahrzeug A", licensePlate: "ABC-123", type: "pkw" as const, status: "active" as const, capacityPersons: 4 },
    { id: "v2", name: "Fahrzeug B", licensePlate: "DEF-456", type: "transporter" as const, status: "active" as const, capacityPersons: 3 }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (require("@/lib/api/client").apiClient.get as jest.Mock).mockResolvedValue(mockVehicles);
  });

  it("renders loading state initially", () => {
    render(<VehicleSelector tourId="t1" initialVehicleId={null} onChange={jest.fn()} />, { wrapper });
    expect(screen.getByText("Lädt..."));
  });

  it("displays vehicle options when clicked", async () => {
    const onChange = jest.fn();
    render(<VehicleSelector tourId="t1" initialVehicleId={null} onChange={onChange} />, { wrapper });
    
    // Wait for vehicles to load
    await waitFor(() => expect(screen.getByText("Fahrzeug wählen")).toBeInTheDocument());
    
    // Click to open dropdown
    fireEvent.click(screen.getByText("Fahrzeug wählen"));
    
    // Check options are visible
    expect(screen.getByText("Kein Fahrzeug")).toBeInTheDocument();
    expect(screen.getByText("Fahrzeug A")).toBeInTheDocument();
    expect(screen.getByText("ABC-123")).toBeInTheDocument();
    expect(screen.getByText("Fahrzeug B")).toBeInTheDocument();
    expect(screen.getByText("DEF-456")).toBeInTheDocument();
  });

  it("calls onChange and API when vehicle is selected", async () => {
    const onChange = jest.fn();
    (require("@/lib/api/client").apiClient.patch as jest.Mock).mockResolvedValue({});
    
    render(<VehicleSelector tourId="t1" initialVehicleId={null} onChange={onChange} />, { wrapper });
    
    // Wait for load and open dropdown
    await waitFor(() => expect(screen.getByText("Fahrzeug wählen")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Fahrzeug wählen"));
    
    // Select a vehicle
    fireEvent.click(screen.getByText("Fahrzeug A"));
    
    // Verify onChange was called
    await waitFor(() => expect(onChange).toHaveBeenCalledWith("v1"));
    
    // Verify API was called
    expect(require("@/lib/api/client").apiClient.patch).toHaveBeenCalledWith("/v1/tours/t1", { vehicleId: "v1" });
  });

  it("handles API error gracefully", async () => {
    const onChange = jest.fn();
    (require("@/lib/api/client").apiClient.patch as jest.Mock).mockRejectedValue(new Error("Network error"));
    
    render(<VehicleSelector tourId="t1" initialVehicleId={null} onChange={onChange} />, { wrapper });
    
    // Wait for load and open dropdown
    await waitFor(() => expect(screen.getByText("Fahrzeug wählen")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Fahrzeug wählen"));
    
    // Select a vehicle
    fireEvent.click(screen.getByText("Fahrzeug A"));
    
    // Verify onChange was called with initial value after error
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(null));
  });
});