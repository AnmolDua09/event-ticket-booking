import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { LoginPage } from "./LoginPage";
import { api, ApiError } from "../api/client";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: { ...actual.api, login: vi.fn() } };
});

const renderLogin = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Events home</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );

describe("LoginPage", () => {
  beforeEach(() => {
    // Braces matter: a function returned from beforeEach is run as a teardown hook.
    vi.mocked(api.login).mockReset();
  });

  it("logs in and goes to the events page", async () => {
    vi.mocked(api.login).mockResolvedValue({
      token: "t",
      user: { id: 1, name: "Jane", email: "jane@x.com", role: "user" },
    });
    renderLogin();

    await userEvent.type(screen.getByLabelText("Email"), "jane@x.com");
    await userEvent.type(screen.getByLabelText("Password"), "Secret123");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(api.login).toHaveBeenCalledWith({ email: "jane@x.com", password: "Secret123" });
    expect(await screen.findByText("Events home")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("auth") ?? "{}").token).toBe("t");
  });

  it("shows the error when credentials are wrong", async () => {
    vi.mocked(api.login).mockRejectedValue(new ApiError(401, "Invalid email or password"));
    renderLogin();

    await userEvent.type(screen.getByLabelText("Email"), "jane@x.com");
    await userEvent.type(screen.getByLabelText("Password"), "nope");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });
});
