import type { Booking, EventItem } from "../api/types";

export const NOW = new Date("2026-06-01T10:00:00.000Z");

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: "ROCK-1",
  name: "Rock Night",
  description: "Loud guitars.",
  venue: "City Arena",
  category: "concert",
  startsAt: "2026-06-08T19:30:00.000Z",
  price: 49.99,
  seatsAvailable: 10,
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 1,
  userId: 1,
  eventId: 1,
  tickets: 2,
  unitPrice: 49.99,
  totalPrice: 99.98,
  status: "confirmed",
  bookedAt: "2026-05-30T10:00:00.000Z",
  cancelledAt: null,
  cancellable: true,
  event: {
    id: 1,
    code: "ROCK-1",
    name: "Rock Night",
    venue: "City Arena",
    category: "concert",
    startsAt: "2026-06-08T19:30:00.000Z",
  },
  ...overrides,
});
