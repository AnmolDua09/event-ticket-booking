import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BookingDialog } from "./BookingDialog";
import { makeEvent } from "../test/fixtures";

describe("BookingDialog", () => {
  it("starts at one ticket and shows the total", () => {
    render(<BookingDialog event={makeEvent()} onConfirm={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByLabelText("Number of tickets")).toHaveValue(1);
    expect(screen.getByTestId("booking-total")).toHaveTextContent("$49.99");
  });

  it("updates the total as the quantity changes and never goes below 1", async () => {
    render(<BookingDialog event={makeEvent()} onConfirm={vi.fn()} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Increase tickets" }));
    await userEvent.click(screen.getByRole("button", { name: "Increase tickets" }));
    expect(screen.getByTestId("booking-total")).toHaveTextContent("$149.97");

    await userEvent.click(screen.getByRole("button", { name: "Decrease tickets" }));
    await userEvent.click(screen.getByRole("button", { name: "Decrease tickets" }));
    expect(screen.getByRole("button", { name: "Decrease tickets" })).toBeDisabled();
  });

  it("does not allow more tickets than seats available", async () => {
    render(<BookingDialog event={makeEvent({ seatsAvailable: 2 })} onConfirm={vi.fn()} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Increase tickets" }));
    expect(screen.getByRole("button", { name: "Increase tickets" })).toBeDisabled();
  });

  it("confirms with the chosen number of tickets", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<BookingDialog event={makeEvent()} onConfirm={onConfirm} onClose={vi.fn()} />);

    const input = screen.getByLabelText("Number of tickets");
    await userEvent.clear(input);
    await userEvent.type(input, "3");
    await userEvent.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith(3);
  });

  it("shows the server's error message when booking fails", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error("Only 1 seat(s) available for this event"));
    render(<BookingDialog event={makeEvent()} onConfirm={onConfirm} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: /confirm booking/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Only 1 seat(s) available for this event");
  });

  it("closes on cancel", async () => {
    const onClose = vi.fn();
    render(<BookingDialog event={makeEvent()} onConfirm={vi.fn()} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
  });
});
