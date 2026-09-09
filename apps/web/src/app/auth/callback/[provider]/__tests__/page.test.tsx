import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import OAuthCallbackPage from "../page";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => ({ provider: "google" }),
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => ({
    get: (key: string) => {
      const params: Record<string, string> = {
        status: "pending_registration",
        module: "voice-agent",
        profile: encodeURIComponent(
          JSON.stringify({ firstName: "Maria", lastName: "Müller", email: "maria@orai.care" })
        ),
      };
      return params[key] ?? null;
    },
  }),
}));

describe("OAuthCallbackPage", () => {
  beforeEach(() => {
    pushMock.mockClear();
    vi.stubGlobal("fetch", vi.fn());
    Storage.prototype.setItem = vi.fn();
    Storage.prototype.removeItem = vi.fn();
  });

  it("prefills profile and redirects new users to signup with module", async () => {
    render(<OAuthCallbackPage />);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/signup?module=voice-agent");
    });

    expect(Storage.prototype.setItem).toHaveBeenCalledWith(
      "oauth-prefill",
      JSON.stringify({ firstName: "Maria", lastName: "Müller", email: "maria@orai.care" })
    );
  });
});
