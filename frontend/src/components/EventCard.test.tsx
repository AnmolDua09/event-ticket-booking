import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EventCard } from "./EventCard";
import { NOW, makeEvent } from "../test/fixtures";

describe("EventCard", () => {
  it("shows the event details", () => {
    render(<EventCard event={makeEvent()} now={NOW} onBook={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Rock Night" })).toBeInTheDocument();
    expect(screen.getByText("City Arena")).toBeInTheDocument();
    expect(screen.getByText("$49.99")).toBeInTheDocument();
    expect(screen.getByText(/10 seats left/i)).toBeInTheDocument();
  });

  it("calls onBook when the Book button is clicked", async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole("button", { name: "Book" }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it("disables the Book button when the event is sold out", () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={NOW} onBook={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
  });

  it("disables the Book button when the event has already started", () => {
    render(<EventCard event={makeEvent({ startsAt: "2026-06-01T09:00:00.000Z" })} now={NOW} onBook={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Already started" })).toBeDisabled();
  });

  it("hides admin actions from regular users", () => {
    render(<EventCard event={makeEvent()} now={NOW} onBook={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /edit/i })).not.toBeInTheDocument();
  });

  it("shows edit, add seats and delete actions to admins", async () => {
    const onEdit = vi.fn();
    const onAddSeats = vi.fn();
    const onDelete = vi.fn();
    const event = makeEvent();
    render(
      <EventCard event={event} now={NOW} onBook={vi.fn()} admin={{ onEdit, onAddSeats, onDelete }} />,
    );

    await userEvent.click(screen.getByRole("button", { name: /edit rock night/i }));
    await userEvent.click(screen.getByRole("button", { name: /add seats to rock night/i }));
    await userEvent.click(screen.getByRole("button", { name: /delete rock night/i }));

    expect(onEdit).toHaveBeenCalledWith(event);
    expect(onAddSeats).toHaveBeenCalledWith(event);
    expect(onDelete).toHaveBeenCalledWith(event);
  });
});
