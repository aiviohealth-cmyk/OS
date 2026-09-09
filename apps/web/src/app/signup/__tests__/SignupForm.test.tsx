import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SignupForm from "../SignupForm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => ({
    get: () => null,
  }),
}));

describe("SignupForm", () => {
  it("prefills firstName, lastName and email from oauth-prefill localStorage", () => {
    const profile = { firstName: "Maria", lastName: "Müller", email: "maria@orai.care" };
    localStorage.setItem("oauth-prefill", JSON.stringify(profile));

    render(<SignupForm />);

    fireEvent.change(screen.getByPlaceholderText("Pflegedienst Müller GmbH"), {
      target: { value: "Pflegedienst Müller GmbH" },
    });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "BE" } });

    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));

    expect(screen.getByLabelText(/Vorname/)).toHaveValue("Maria");
    expect(screen.getByLabelText(/Nachname/)).toHaveValue("Müller");
    expect(screen.getByLabelText(/E-Mail/)).toHaveValue("maria@orai.care");
    expect(localStorage.getItem("oauth-prefill")).toBeNull();
  });
});
