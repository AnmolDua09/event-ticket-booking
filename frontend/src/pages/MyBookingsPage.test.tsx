import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { MyBookingsPage } from "./MyBookingsPage";
import { api } from "../api/client";
import { makeBooking } from "../test/fixtures";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: { ...actual.api, myBookings: vi.fn(), cancelBooking: vi.fn() } };
});

describe("MyBookingsPage", () => {
  const renderPage = () =>
    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>,
    );

  beforeEach(() => {
    vi.mocked(api.myBookings).mockReset();
    vi.mocked(api.cancelBooking).mockReset();
  });

  it("shows an empty state when there are no bookings", async () => {
    vi.mocked(api.myBookings).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });

  it("offers Cancel only on bookings that can still be cancelled", async () => {
    vi.mocked(api.myBookings).mockResolvedValue([
      makeBooking({ id: 1, event: { ...makeBooking().event, name: "Open Show" } }),
      makeBooking({ id: 2, status: "cancelled", cancellable: false, event: { ...makeBooking().event, name: "Gone Show" } }),
      makeBooking({ id: 3, cancellable: false, event: { ...makeBooking().event, name: "Past Show" } }),
    ]);
    renderPage();

    const open = (await screen.findByText("Open Show")).closest("article")!;
    const gone = screen.getByText("Gone Show").closest("article")!;
    const past = screen.getByText("Past Show").closest("article")!;

    expect(within(open).getByRole("button", { name: /cancel/i })).toBeEnabled();
    expect(within(gone).queryByRole("button", { name: /cancel/i })).not.toBeInTheDocument();
    expect(within(gone).getByText("Cancelled")).toBeInTheDocument();
    expect(within(past).queryByRole("button", { name: /cancel/i })).not.toBeInTheDocument();
  });

  it("cancels a booking after confirmation and updates it in place", async () => {
    vi.mocked(api.myBookings).mockResolvedValue([makeBooking({ id: 7 })]);
    vi.mocked(api.cancelBooking).mockResolvedValue(
      makeBooking({ id: 7, status: "cancelled", cancellable: false, cancelledAt: "2026-06-01T10:00:00.000Z" }),
    );
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: /cancel booking/i }));

    expect(api.cancelBooking).toHaveBeenCalledWith(7);
    expect(await screen.findByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});
