import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth } from "./AuthContext";

function Probe() {
  const { user, isAdmin, logout } = useAuth();
  return (
    <div>
      <p>{user ? `${user.name}${isAdmin ? " (admin)" : ""}` : "signed out"}</p>
      <button onClick={logout}>logout</button>
    </div>
  );
}

describe("AuthContext", () => {
  it("restores the session from localStorage", () => {
    localStorage.setItem("auth", JSON.stringify({ token: "t", user: { id: 1, name: "Ada", email: "a@x.com", role: "admin" } }));
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByText("Ada (admin)")).toBeInTheDocument();
  });

  it("ignores corrupted storage", () => {
    localStorage.setItem("auth", "{not json");
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByText("signed out")).toBeInTheDocument();
  });

  it("clears the session on logout", async () => {
    localStorage.setItem("auth", JSON.stringify({ token: "t", user: { id: 1, name: "Ada", email: "a@x.com", role: "user" } }));
    render(<AuthProvider><Probe /></AuthProvider>);

    await userEvent.click(screen.getByRole("button", { name: "logout" }));

    expect(screen.getByText("signed out")).toBeInTheDocument();
    expect(localStorage.getItem("auth")).toBeNull();
  });

  it("throws a helpful error when used outside the provider", () => {
    expect(() => render(<Probe />)).toThrow("useAuth must be used inside <AuthProvider>");
  });
});
