import { describe, it, expect } from "vitest";
import { bookingAvailability, formatPrice } from "./events";
import { NOW, makeEvent } from "../test/fixtures";

describe("bookingAvailability", () => {
  it("allows booking an upcoming event with seats", () => {
    expect(bookingAvailability(makeEvent(), NOW)).toEqual({ canBook: true, label: "Book" });
  });

  it("blocks a sold-out event", () => {
    expect(bookingAvailability(makeEvent({ seatsAvailable: 0 }), NOW)).toEqual({ canBook: false, label: "Sold out" });
  });

  it("blocks an event that has started, even if seats remain", () => {
    const event = makeEvent({ startsAt: NOW.toISOString() });
    expect(bookingAvailability(event, NOW)).toEqual({ canBook: false, label: "Already started" });
  });
});

describe("formatPrice", () => {
  it("formats amounts as currency with two decimals", () => {
    expect(formatPrice(49.9)).toBe("$49.90");
    expect(formatPrice(0)).toBe("Free");
  });
});
