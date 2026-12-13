import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import {
  NOW,
  adminToken,
  bearer,
  buildTestApp,
  createEvent,
  registerUser,
  type TestContext,
} from "./helpers.js";

describe("Bookings", () => {
  let ctx: TestContext;
  let admin: string;
  let alice: string;
  let bob: string;
  let event: { id: number; startsAt: string };

  const book = (token: string, eventId: number, body: unknown) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(bearer(token)).send(body as object);

  const seatsOf = async (eventId: number) =>
    (await request(ctx.app).get(`/api/events/${eventId}`).set(bearer(admin))).body.seatsAvailable;

  beforeEach(async () => {
    ctx = buildTestApp();
    admin = await adminToken(ctx.app);
    alice = (await registerUser(ctx.app, { name: "Alice" })).token;
    bob = (await registerUser(ctx.app, { name: "Bob" })).token;
    event = await createEvent(ctx.app, admin, {
      code: "SHOW",
      price: 49.99,
      seatsAvailable: 10,
      startsAt: "2026-06-08T19:30:00.000Z",
    });
  });

  describe("POST /api/events/:id/book", () => {
    it("books tickets, records the booking and decreases seats available", async () => {
      const res = await book(alice, event.id, { tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        eventId: event.id,
        tickets: 2,
        unitPrice: 49.99,
        totalPrice: 99.98,
        status: "confirmed",
        bookedAt: NOW.toISOString(),
        cancelledAt: null,
        cancellable: true,
        event: { id: event.id, code: "SHOW", name: "Rock Night", venue: "City Arena" },
      });
      expect(await seatsOf(event.id)).toBe(8);
    });

    it("allows booking exactly the remaining seats, leaving the event sold out", async () => {
      expect((await book(alice, event.id, { tickets: 10 })).status).toBe(201);
      expect(await seatsOf(event.id)).toBe(0);
    });

    it.each([
      ["zero tickets", { tickets: 0 }],
      ["negative tickets", { tickets: -2 }],
      ["fractional tickets", { tickets: 1.5 }],
      ["tickets as a string", { tickets: "2" }],
      ["missing tickets", {}],
    ])("rejects %s with 400 and leaves seats unchanged", async (_label, body) => {
      const res = await book(alice, event.id, body);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/tickets/);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it("rejects more tickets than seats available with a clear error and leaves seats unchanged", async () => {
      const res = await book(alice, event.id, { tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("Only 10 seat(s) available for this event");
      expect(await seatsOf(event.id)).toBe(10);
    });

    it("rejects booking a sold-out event", async () => {
      await book(alice, event.id, { tickets: 10 });
      const res = await book(bob, event.id, { tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/sold out/i);
    });

    it("rejects booking an event that has already started", async () => {
      ctx.clock.set(new Date(event.startsAt));
      const res = await book(alice, event.id, { tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("This event has already started and can no longer be booked");
      expect(await seatsOf(event.id)).toBe(10);
    });

    it("returns 404 for an unknown event", async () => {
      expect((await book(alice, 999, { tickets: 1 })).status).toBe(404);
    });

    it("requires authentication", async () => {
      const res = await request(ctx.app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/events/:id/add-seats", () => {
    const addSeats = (token: string, eventId: number, body: unknown) =>
      request(ctx.app).post(`/api/events/${eventId}/add-seats`).set(bearer(token)).send(body as object);

    it("lets an admin add seats", async () => {
      const res = await addSeats(admin, event.id, { seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it("reopens a sold-out event for booking", async () => {
      await book(alice, event.id, { tickets: 10 });
      await addSeats(admin, event.id, { seats: 5 });
      expect((await book(bob, event.id, { tickets: 5 })).status).toBe(201);
    });

    it("forbids regular users with 403", async () => {
      expect((await addSeats(alice, event.id, { seats: 50 })).status).toBe(403);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it.each([[{ seats: 0 }], [{ seats: -5 }], [{ seats: 2.5 }], [{}]])(
      "rejects %j with 400",
      async (body) => {
        expect((await addSeats(admin, event.id, body)).status).toBe(400);
        expect(await seatsOf(event.id)).toBe(10);
      },
    );

    it("returns 404 for an unknown event", async () => {
      expect((await addSeats(admin, 999, { seats: 5 })).status).toBe(404);
    });
  });

  describe("GET /api/bookings/me", () => {
    it("lists only the caller's bookings, newest first", async () => {
      const second = await createEvent(ctx.app, admin, { code: "SECOND", name: "Second Show" });
      await book(alice, event.id, { tickets: 1 });
      ctx.clock.set(new Date(NOW.getTime() + 60_000));
      await book(alice, second.id, { tickets: 3 });
      await book(bob, event.id, { tickets: 2 });

      const res = await request(ctx.app).get("/api/bookings/me").set(bearer(alice));

      expect(res.status).toBe(200);
      expect(res.body.map((b: { event: { code: string }; tickets: number }) => [b.event.code, b.tickets])).toEqual([
        ["SECOND", 3],
        ["SHOW", 1],
      ]);
    });

    it("keeps the price paid even if the event price changes later", async () => {
      await book(alice, event.id, { tickets: 2 });
      await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin)).send({ price: 500 });

      const res = await request(ctx.app).get("/api/bookings/me").set(bearer(alice));
      expect(res.body[0]).toMatchObject({ unitPrice: 49.99, totalPrice: 99.98 });
    });

    it("marks bookings of started events as not cancellable", async () => {
      await book(alice, event.id, { tickets: 1 });
      ctx.clock.set(new Date(event.startsAt));

      const res = await request(ctx.app).get("/api/bookings/me").set(bearer(alice));
      expect(res.body[0].cancellable).toBe(false);
    });

    it("returns an empty list for a user without bookings", async () => {
      const res = await request(ctx.app).get("/api/bookings/me").set(bearer(bob));
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("requires authentication", async () => {
      expect((await request(ctx.app).get("/api/bookings/me")).status).toBe(401);
    });
  });

  describe("POST /api/bookings/:id/cancel", () => {
    const cancel = (token: string, bookingId: number) =>
      request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(token));

    let bookingId: number;

    beforeEach(async () => {
      bookingId = (await book(alice, event.id, { tickets: 4 })).body.id;
    });

    it("cancels the booking and returns its tickets to the event", async () => {
      ctx.clock.set(new Date(NOW.getTime() + 5_000));
      const res = await cancel(alice, bookingId);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: bookingId,
        status: "cancelled",
        cancelledAt: new Date(NOW.getTime() + 5_000).toISOString(),
        cancellable: false,
      });
      expect(await seatsOf(event.id)).toBe(10);
    });

    it("forbids cancelling someone else's booking, even for an admin", async () => {
      expect((await cancel(bob, bookingId)).status).toBe(403);
      expect((await cancel(admin, bookingId)).status).toBe(403);
      expect(await seatsOf(event.id)).toBe(6);
    });

    it("rejects cancelling the same booking twice and does not return seats again", async () => {
      await cancel(alice, bookingId);
      const res = await cancel(alice, bookingId);

      expect(res.status).toBe(409);
      expect(res.body.error).toBe("This booking is already cancelled");
      expect(await seatsOf(event.id)).toBe(10);
    });

    it("rejects cancelling once the event has started", async () => {
      ctx.clock.set(new Date(event.startsAt));
      const res = await cancel(alice, bookingId);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("This event has already started, so the booking can no longer be cancelled");
      expect(await seatsOf(event.id)).toBe(6);
    });

    it("returns 404 for an unknown booking", async () => {
      expect((await cancel(alice, 999)).status).toBe(404);
    });

    it("requires authentication", async () => {
      expect((await request(ctx.app).post(`/api/bookings/${bookingId}/cancel`)).status).toBe(401);
    });
  });

  describe("deleting an event that has bookings", () => {
    it("removes the event together with its bookings", async () => {
      await book(alice, event.id, { tickets: 1 });
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(admin));

      expect(res.status).toBe(204);
      const mine = await request(ctx.app).get("/api/bookings/me").set(bearer(alice));
      expect(mine.body).toEqual([]);
    });
  });
});
