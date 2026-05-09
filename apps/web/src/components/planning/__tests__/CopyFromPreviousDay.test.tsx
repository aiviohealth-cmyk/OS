import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CopyFromPreviousDay } from "../CopyFromPreviousDay/CopyFromPreviousDay";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

vi.mock("@/lib/api/client", () => ({
  apiClient: {
    post: vi.fn(),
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

describe("CopyFromPreviousDay", () => {
  const onCopySuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders copy button", () => {
    render(
      <CopyFromPreviousDay
        currentDateString="2026-05-06"
        onCopySuccess={onCopySuccess}
      />,
      {
        wrapper,
      },
    );
    expect(screen.getByText("Aus Vortag kopieren")).toBeInTheDocument();
  });

  it("shows confirmation dialog when button is clicked", async () => {
    render(
      <CopyFromPreviousDay
        currentDateString="2026-05-06"
        onCopySuccess={onCopySuccess}
      />,
      {
        wrapper,
      },
    );

    fireEvent.click(screen.getByText("Aus Vortag kopieren"));

    await waitFor(() => {
      expect(screen.getByText("Touren kopieren")).toBeInTheDocument();
      expect(
        screen.getByText(
          /Möchten Sie Touren vom 2026-05-05 in den Plan vom 2026-05-06 kopieren/,
        ),
      ).toBeInTheDocument();
    });
  });

  it("calls API with correct parameters when confirmed", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ copiedTours: [] });

    render(
      <CopyFromPreviousDay
        currentDateString="2026-05-06"
        onCopySuccess={onCopySuccess}
      />,
      {
        wrapper,
      },
    );

    fireEvent.click(screen.getByText("Aus Vortag kopieren"));
    await waitFor(() =>
      expect(screen.getByText("Touren kopieren")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByText("Kopieren"));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        "/v1/planning/copy-from-date",
        {
          targetDate: "2026-05-06",
          sourceDate: "2026-05-05",
        },
      );
    });

    expect(onCopySuccess).toHaveBeenCalled();
  });

  it("shows validation dialog when there are invalid visits", async () => {
    const mockResponse = {
      copiedTours: [
        {
          tourId: "t1",
          nurseName: "Max Mustermann",
          totalVisits: 2,
          invalidVisits: [
            {
              visitId: "v1",
              patientName: "Erika Musterfrau",
              reason: "patient_inactive" as const,
            },
          ],
        },
      ],
    };

    vi.mocked(apiClient.post).mockResolvedValue(mockResponse);

    render(
      <CopyFromPreviousDay
        currentDateString="2026-05-06"
        onCopySuccess={onCopySuccess}
      />,
      {
        wrapper,
      },
    );

    fireEvent.click(screen.getByText("Aus Vortag kopieren"));
    await waitFor(() =>
      expect(screen.getByText("Touren kopieren")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByText("Kopieren"));

    await waitFor(() => {
      expect(
        screen.getByText(/1 Einsätze können nicht übernommen werden/),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Erika Musterfrau — Klient inaktiv"),
      ).toBeInTheDocument();
    });
  });

  it("calls onCopySuccess after confirming validation", async () => {
    const mockResponse = {
      copiedTours: [
        {
          tourId: "t1",
          nurseName: "Max Mustermann",
          totalVisits: 2,
          invalidVisits: [
            {
              visitId: "v1",
              patientName: "Erika Musterfrau",
              reason: "patient_inactive" as const,
            },
          ],
        },
      ],
    };

    vi.mocked(apiClient.post).mockResolvedValue(mockResponse);

    render(
      <CopyFromPreviousDay
        currentDateString="2026-05-06"
        onCopySuccess={onCopySuccess}
      />,
      {
        wrapper,
      },
    );

    fireEvent.click(screen.getByText("Aus Vortag kopieren"));
    await waitFor(() =>
      expect(screen.getByText("Touren kopieren")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByText("Kopieren"));

    await waitFor(() =>
      expect(
        screen.getByText(/1 Einsätze können nicht übernommen werden/),
      ).toBeInTheDocument(),
    );
    fireEvent.click(
      screen.getByText("Trotzdem kopieren + ungültige entfernen"),
    );

    await waitFor(() => expect(onCopySuccess).toHaveBeenCalled());
  });
});
