import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../components/Toast";
import { EventsPage } from "./EventsPage";
import { api } from "../api/client";
import { makeBooking, makeEvent } from "../test/fixtures";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return {
    ...actual,
    api: {
      ...actual.api,
      listEvents: vi.fn(),
      searchEvents: vi.fn(),
      bookTickets: vi.fn(),
      createEvent: vi.fn(),
      addSeats: vi.fn(),
      deleteEvent: vi.fn(),
    },
  };
});

const signInAs = (role: "user" | "admin") =>
  localStorage.setItem("auth", JSON.stringify({ token: "t", user: { id: 1, name: "Sam", email: "s@x.com", role } }));

const renderPage = () =>
  render(
    <AuthProvider>
      <ToastProvider>
        <MemoryRouter>
          <EventsPage />
        </MemoryRouter>
      </ToastProvider>
    </AuthProvider>,
  );

// Far-future dates so the "already started" rule never interferes.
const future = "2099-06-08T19:30:00.000Z";

describe("EventsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.listEvents).mockResolvedValue([
      makeEvent({ id: 1, name: "Rock Night", startsAt: future }),
      makeEvent({ id: 2, name: "Jazz Club", code: "JAZZ", startsAt: future, seatsAvailable: 0 }),
    ]);
  });

  it("lists upcoming events with Book disabled for sold-out ones", async () => {
    signInAs("user");
    renderPage();

    const rock = (await screen.findByRole("heading", { name: "Rock Night" })).closest("article")!;
    const jazz = screen.getByRole("heading", { name: "Jazz Club" }).closest("article")!;
    expect(within(rock).getByRole("button", { name: "Book" })).toBeEnabled();
    expect(within(jazz).getByRole("button", { name: "Sold out" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /new event/i })).not.toBeInTheDocument();
  });

  it("books tickets and refreshes the list", async () => {
    signInAs("user");
    vi.mocked(api.bookTickets).mockResolvedValue(makeBooking());
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Book" }));
    await userEvent.click(screen.getByRole("button", { name: "Increase tickets" }));
    await userEvent.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(api.bookTickets).toHaveBeenCalledWith(1, 2);
    expect(await screen.findByText(/booked 2 tickets for rock night/i)).toBeInTheDocument();
    expect(api.listEvents).toHaveBeenCalledTimes(2);
  });

  it("searches with the chosen filters", async () => {
    signInAs("user");
    vi.mocked(api.searchEvents).mockResolvedValue([]);
    renderPage();

    await userEvent.type(await screen.findByLabelText("Search"), "nothing");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(api.searchEvents).toHaveBeenCalledWith({ q: "nothing", includePast: false });
    expect(await screen.findByText(/no events match/i)).toBeInTheDocument();
  });

  it("lets an admin create an event", async () => {
    signInAs("admin");
    vi.mocked(api.createEvent).mockResolvedValue(makeEvent());
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: /new event/i }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Event code"), "NEW-1");
    await userEvent.type(within(dialog).getByLabelText("Name"), "New Show");
    await userEvent.type(within(dialog).getByLabelText("Venue"), "Hall");
    await userEvent.type(within(dialog).getByLabelText("Date & time"), "2099-01-02T20:00");
    await userEvent.type(within(dialog).getByLabelText("Ticket price ($)"), "12.5");
    await userEvent.type(within(dialog).getByLabelText("Seats available"), "40");
    await userEvent.click(within(dialog).getByRole("button", { name: "Create event" }));

    expect(api.createEvent).toHaveBeenCalledWith(
      expect.objectContaining({ code: "NEW-1", name: "New Show", venue: "Hall", price: 12.5, seatsAvailable: 40 }),
    );
    expect(await screen.findByText("Created New Show")).toBeInTheDocument();
  });

  it("lets an admin add seats and delete events", async () => {
    signInAs("admin");
    vi.mocked(api.addSeats).mockResolvedValue(makeEvent());
    vi.mocked(api.deleteEvent).mockResolvedValue(undefined);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Add seats to Jazz Club" }));
    await userEvent.click(screen.getByRole("button", { name: "Add 50 seats" }));
    expect(api.addSeats).toHaveBeenCalledWith(2, 50);

    await userEvent.click(screen.getByRole("button", { name: "Delete Rock Night" }));
    expect(api.deleteEvent).toHaveBeenCalledWith(1);
  });

  it("shows server-side form errors in the dialog", async () => {
    signInAs("admin");
    vi.mocked(api.createEvent).mockRejectedValue(new Error('An event with code "DUP" already exists'));
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: /new event/i }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Event code"), "DUP");
    await userEvent.type(within(dialog).getByLabelText("Name"), "X");
    await userEvent.type(within(dialog).getByLabelText("Venue"), "Y");
    await userEvent.type(within(dialog).getByLabelText("Date & time"), "2099-01-02T20:00");
    await userEvent.type(within(dialog).getByLabelText("Ticket price ($)"), "1");
    await userEvent.type(within(dialog).getByLabelText("Seats available"), "1");
    await userEvent.click(within(dialog).getByRole("button", { name: "Create event" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent('An event with code "DUP" already exists');
  });
});
