// @ts-nocheck
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TourMapView } from "../TourMapView";
import type { PlanningTour } from "@/hooks/usePlanningBoard";

// react-leaflet is not available in jsdom — mock the dynamic import
vi.mock("../LeafletMap", () => ({
  default: ({ visits }: { visits: { patientName: string }[] }) => (
    <div data-testid="leaflet-map">
      {visits.map((v) => (
        <span key={v.patientName}>{v.patientName}</span>
      ))}
    </div>
  ),
}));

// next/dynamic with ssr:false resolves synchronously in tests
vi.mock("next/dynamic", () => ({
  default: (fn: () => Promise<{ default: unknown }>) => {
    let Component: React.ComponentType<unknown> | null = null;
    fn().then((mod) => {
      Component = mod.default as React.ComponentType<unknown>;
    });
    const DynamicComponent = (props: unknown) =>
      Component ? <Component {...(props as object)} /> : <div>Loading…</div>;
    DynamicComponent.displayName = "DynamicComponent";
    return DynamicComponent;
  },
}));

vi.mock("@/hooks/useRouting", () => ({
  useRouting: () => ({
    route: null,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

const makeTour = (visitCount = 3): PlanningTour => ({
  id: "tour-1",
  nurseId: "nurse-1",
  nurseName: "Anna Schmidt",
  date: "2026-04-30",
  startTime: "08:00",
  status: "scheduled",
  visits: Array.from({ length: visitCount }, (_, i) => ({
    id: `visit-${i}`,
    patientId: `patient-${i}`,
    patientName: `Patient ${i + 1}`,
    patientAddress: `Teststr. ${i + 1}, 40210 Düsseldorf`,
    scheduledAt: `0${8 + i}:00`,
    durationMin: 45,
    services: ["Körperpflege"],
    position: i,
    travelTimeMin: 10,
    qualificationStatus: { status: "ok" as const, reasons: [] },
    gpsLat: 51.4 + i * 0.01,
    gpsLng: 7.5 + i * 0.01,
  })),
  metrics: {
    totalDurationMin: visitCount * 55,
    contactTimeMin: visitCount * 45,
    travelTimeMin: visitCount * 10,
    wirtschaftlichkeitPercent: 82,
  },
});

describe("TourMapView", () => {
  const onReorder = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the map container", () => {
    render(<TourMapView planningTour={makeTour()} onReorder={onReorder} />);
    expect(screen.getByTestId("tour-map-view")).toBeInTheDocument();
  });

  it("shows visit count in header", () => {
    render(<TourMapView planningTour={makeTour(3)} onReorder={onReorder} />);
    expect(screen.getByText("3 Einsätze")).toBeInTheDocument();
  });

  it("renders numbered stop items in sidebar", () => {
    render(<TourMapView planningTour={makeTour(3)} onReorder={onReorder} />);
    // Patient names may appear twice (sidebar + LeafletMap mock) — use getAllByText
    expect(screen.getAllByText("Patient 1").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Patient 2").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Patient 3").length).toBeGreaterThanOrEqual(1);
    // Sidebar <li> items contain numbered badges
    const listItems = screen.getAllByRole("listitem");
    expect(listItems.some((li) => li.textContent?.includes("1"))).toBe(true);
    expect(listItems.some((li) => li.textContent?.includes("Patient 1"))).toBe(
      true,
    );
  });

  it("calls onClose when close button clicked", () => {
    render(
      <TourMapView
        planningTour={makeTour()}
        onReorder={onReorder}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByLabelText("Karte schließen"));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("shows empty state when tour has no visits", () => {
    render(<TourMapView planningTour={makeTour(0)} onReorder={onReorder} />);
    expect(
      screen.getByText("Keine Einsätze in dieser Tour"),
    ).toBeInTheDocument();
  });

  it("shows no-coords fallback when visits lack GPS", () => {
    const tour = makeTour(2);
    for (const v of tour.visits) {
      v.gpsLat = undefined;
      v.gpsLng = undefined;
    }
    render(<TourMapView planningTour={tour} onReorder={onReorder} />);
    expect(
      screen.getByText("Keine GPS-Koordinaten vorhanden"),
    ).toBeInTheDocument();
  });

  it("calls onReorder with new order after drag drop", async () => {
    render(<TourMapView planningTour={makeTour(3)} onReorder={onReorder} />);

    // Get <li> items from the sidebar (not from the LeafletMap mock spans)
    const listItems = screen.getAllByRole("listitem");
    expect(listItems.length).toBeGreaterThanOrEqual(3);
    // Simulate drag start on first stop, drop onto third stop
    fireEvent.dragStart(listItems[0]!);
    fireEvent.dragOver(listItems[2]!);
    fireEvent.drop(listItems[2]!);

    await waitFor(() => {
      expect(onReorder).toHaveBeenCalledWith("tour-1", expect.any(Array));
    });
  });

  it("applies bottom-sheet layout class", () => {
    render(
      <TourMapView
        planningTour={makeTour()}
        onReorder={onReorder}
        layout="bottom-sheet"
      />,
    );
    const container = screen.getByTestId("tour-map-view");
    expect(container.className).toContain("flex-col");
  });

  it("applies side-panel layout class by default", () => {
    render(<TourMapView planningTour={makeTour()} onReorder={onReorder} />);
    const container = screen.getByTestId("tour-map-view");
    expect(container.className).toContain("flex-row");
  });
});
