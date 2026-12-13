import { describe, it, expect } from "vitest";
import { openDatabase } from "../src/db/database.js";
import { EventRepository } from "../src/repositories/eventRepository.js";
import { BookingRepository } from "../src/repositories/bookingRepository.js";
import { UserRepository } from "../src/repositories/userRepository.js";
import { BookingService } from "../src/services/bookingService.js";
import { FixedClock, SystemClock } from "../src/services/clock.js";
import { ValidationError } from "../src/domain/errors.js";

/**
 * Unit-level tests for BookingService using real repositories over an
 * in-memory SQLite database, focused on situations that are hard to
 * reach through the HTTP API.
 */
describe("BookingService", () => {
  function setup() {
    const db = openDatabase(":memory:");
    const user = new UserRepository(db).create({
      name: "U", email: "u@test.com", passwordHash: "x", role: "user", createdAt: "2026-01-01T00:00:00.000Z",
    });
    const events = new EventRepository(db);
    const event = events.create({
      code: "RACE", name: "Race", description: "", venue: "V", category: "sports",
      startsAt: "2027-01-01T00:00:00.000Z", price: 10, seatsAvailable: 5,
    });
    const clock = new FixedClock(new Date("2026-06-01T00:00:00.000Z"));
    const service = new BookingService(new BookingRepository(db), events, clock, (work) => db.transaction(work)());
    return { db, user, events, event, service };
  }

  it("refuses to oversell when seats were taken between reading and reserving", () => {
    const { db, user, events, event, service } = setup();
    // Simulate a competing request that grabs 4 of the 5 seats after we read the event.
    const original = events.reserveSeats.bind(events);
    events.reserveSeats = (id, count) => {
      original(id, 4);
      return original(id, count);
    };

    const attempt = () => service.book({ id: user.id, role: "user" }, event.id, 3);

    expect(attempt).toThrow(ValidationError);
    expect(attempt).toThrow("Only 1 seat(s) available for this event"); // the fresh count, not the stale 5
    const bookings = db.prepare("SELECT COUNT(*) AS n FROM bookings").get() as { n: number };
    expect(bookings.n).toBe(0);
  });

  it("rolls back the seat reservation when saving the booking fails", () => {
    const { db, events, event, service } = setup();
    // A user id that does not exist violates the foreign key on insert.
    expect(() => service.book({ id: 9999, role: "user" }, event.id, 2)).toThrow();
    expect(events.findById(event.id)?.seatsAvailable).toBe(5);
    db.close();
  });

  it("computes the total from integer cents without floating-point drift", () => {
    const { user, events, service } = setup();
    const cheap = events.create({
      code: "CENTS", name: "C", description: "", venue: "V", category: "other",
      startsAt: "2027-01-01T00:00:00.000Z", price: 0.1, seatsAvailable: 10,
    });
    expect(service.book({ id: user.id, role: "user" }, cheap.id, 3).totalPrice).toBe(0.3);
  });
});

describe("SystemClock", () => {
  it("returns the current time", () => {
    const before = Date.now();
    const now = new SystemClock().now().getTime();
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });
});
