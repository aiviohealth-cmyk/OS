import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import OAuthButtons from "../OAuthButtons";

describe("OAuthButtons", () => {
  const originalLocation = window.location;

  beforeEach(() => {
    vi.stubGlobal(
      "location",
      // biome-ignore lint/suspicious/noExplicitAny: minimal location mock for redirect assertions
      { href: "" } as any
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    // restore the real location object so other tests are not affected
    Object.defineProperty(window, "location", {
      writable: true,
      value: originalLocation,
    });
  });

  it("renders Google, Microsoft and Apple buttons", () => {
    render(<OAuthButtons mode="login" />);
    expect(screen.getByRole("button", { name: "Mit Google anmelden" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mit Microsoft anmelden" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mit Apple anmelden" })).toBeInTheDocument();
  });

  it("redirects to the backend OAuth start endpoint with mode and module", () => {
    render(<OAuthButtons mode="signup" module="voice-agent" />);
    fireEvent.click(screen.getByRole("button", { name: "Mit Google anmelden" }));

    const url = new URL(window.location.href, "http://localhost");
    expect(url.pathname).toBe("/api/v1/auth/oauth/google/start");
    expect(url.searchParams.get("mode")).toBe("signup");
    expect(url.searchParams.get("module")).toBe("voice-agent");
  });

  it("does not include module when omitted", () => {
    render(<OAuthButtons mode="login" />);
    fireEvent.click(screen.getByRole("button", { name: "Mit Microsoft anmelden" }));

    const url = new URL(window.location.href, "http://localhost");
    expect(url.pathname).toBe("/api/v1/auth/oauth/microsoft/start");
    expect(url.searchParams.get("mode")).toBe("login");
    expect(url.searchParams.has("module")).toBe(false);
  });
});
