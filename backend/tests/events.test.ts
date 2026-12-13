import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import {
  adminToken,
  bearer,
  buildTestApp,
  createEvent,
  eventPayload,
  registerUser,
  type TestContext,
} from "./helpers.js";

describe("Events API", () => {
  let ctx: TestContext;
  let admin: string;
  let user: string;

  beforeEach(async () => {
    ctx = buildTestApp();
    admin = await adminToken(ctx.app);
    user = (await registerUser(ctx.app)).token;
  });

  describe("authentication", () => {
    it("rejects requests without a token with 401", async () => {
      const res = await request(ctx.app).get("/api/events");
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/authentication required/i);
    });

    it("rejects a tampered token with 401", async () => {
      const res = await request(ctx.app).get("/api/events").set(bearer(`${user}x`));
      expect(res.status).toBe(401);
    });

    it("rejects a non-bearer authorization header with 401", async () => {
      const res = await request(ctx.app).get("/api/events").set("Authorization", `Basic ${user}`);
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/events", () => {
    it("lets an admin create an event with every required field", async () => {
      const res = await request(ctx.app).post("/api/events").set(bearer(admin)).send(eventPayload());

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        id: expect.any(Number),
        code: "ROCK-2026",
        name: "Rock Night",
        description: "An evening of loud guitars.",
        venue: "City Arena",
        category: "concert",
        startsAt: "2026-06-08T19:30:00.000Z",
        price: 49.99,
        seatsAvailable: 100,
      });
    });

    it("stores event codes in upper case", async () => {
      const event = await createEvent(ctx.app, admin, { code: "jazz-01" });
      expect(event.code).toBe("JAZZ-01");
    });

    it("forbids regular users with 403", async () => {
      const res = await request(ctx.app).post("/api/events").set(bearer(user)).send(eventPayload());
      expect(res.status).toBe(403);
    });

    it("rejects a duplicate event code (case-insensitive) with 409 and a clear error", async () => {
      await createEvent(ctx.app, admin, { code: "DUP-1" });
      const res = await request(ctx.app)
        .post("/api/events")
        .set(bearer(admin))
        .send(eventPayload({ code: "dup-1", name: "Another" }));

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('An event with code "DUP-1" already exists');
    });

    it.each([
      ["unknown category", { category: "circus-of-doom" }],
      ["negative price", { price: -1 }],
      ["price with more than two decimals", { price: 10.999 }],
      ["fractional seats", { seatsAvailable: 10.5 }],
      ["negative seats", { seatsAvailable: -3 }],
      ["missing name", { name: "" }],
      ["missing venue", { venue: undefined }],
      ["invalid date", { startsAt: "next friday" }],
      ["date in the past", { startsAt: "2026-05-01T10:00:00.000Z" }],
      ["code with spaces", { code: "BAD CODE" }],
    ])("rejects %s with 400", async (_label, overrides) => {
      const res = await request(ctx.app).post("/api/events").set(bearer(admin)).send(eventPayload(overrides));
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe("GET /api/events", () => {
    it("lists only upcoming events, soonest first", async () => {
      await createEvent(ctx.app, admin, { code: "LATER", startsAt: "2026-07-01T10:00:00.000Z" });
      await createEvent(ctx.app, admin, { code: "SOON", startsAt: "2026-06-02T10:00:00.000Z" });
      await createEvent(ctx.app, admin, { code: "PASSING", startsAt: "2026-06-01T12:00:00.000Z" });

      // Time moves on: PASSING has now started and must disappear from the list.
      ctx.clock.set(new Date("2026-06-01T13:00:00.000Z"));
      const res = await request(ctx.app).get("/api/events").set(bearer(user));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(["SOON", "LATER"]);
    });
  });

  describe("GET /api/events/:id", () => {
    it("returns a single event", async () => {
      const event = await createEvent(ctx.app, admin);
      const res = await request(ctx.app).get(`/api/events/${event.id}`).set(bearer(user));
      expect(res.status).toBe(200);
      expect(res.body).toEqual(event);
    });

    it("returns 404 for an unknown event", async () => {
      const res = await request(ctx.app).get("/api/events/999").set(bearer(user));
      expect(res.status).toBe(404);
    });

    it("returns 400 for a non-numeric id", async () => {
      const res = await request(ctx.app).get("/api/events/abc").set(bearer(user));
      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/events/:id", () => {
    it("lets an admin update some fields and keeps the rest", async () => {
      const event = await createEvent(ctx.app, admin);
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(admin))
        .send({ name: "Rock Night Deluxe", price: 59.5 });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ...event, name: "Rock Night Deluxe", price: 59.5 });
    });

    it("allows an event to keep its own code", async () => {
      const event = await createEvent(ctx.app, admin, { code: "KEEP" });
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(admin))
        .send({ code: "keep", venue: "New Hall" });
      expect(res.status).toBe(200);
      expect(res.body.code).toBe("KEEP");
    });

    it("rejects changing the code to one another event uses with 409", async () => {
      await createEvent(ctx.app, admin, { code: "TAKEN" });
      const event = await createEvent(ctx.app, admin, { code: "MINE" });
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin)).send({ code: "TAKEN" });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('An event with code "TAKEN" already exists');
    });

    it("forbids regular users with 403", async () => {
      const event = await createEvent(ctx.app, admin);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(user)).send({ name: "Hacked" });
      expect(res.status).toBe(403);
    });

    it("returns 404 for an unknown event", async () => {
      const res = await request(ctx.app).put("/api/events/999").set(bearer(admin)).send({ name: "X" });
      expect(res.status).toBe(404);
    });

    it("rejects an empty update with 400", async () => {
      const event = await createEvent(ctx.app, admin);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin)).send({});
      expect(res.status).toBe(400);
    });

    it("rejects moving an event into the past with 400", async () => {
      const event = await createEvent(ctx.app, admin);
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(admin))
        .send({ startsAt: "2026-01-01T00:00:00.000Z" });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/startsAt: must be in the future/);
    });

    it("rejects invalid values with 400", async () => {
      const event = await createEvent(ctx.app, admin);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin)).send({ price: -5 });
      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/events/:id", () => {
    it("lets an admin delete an event", async () => {
      const event = await createEvent(ctx.app, admin);
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(admin));
      expect(res.status).toBe(204);

      const after = await request(ctx.app).get(`/api/events/${event.id}`).set(bearer(admin));
      expect(after.status).toBe(404);
    });

    it("forbids regular users with 403", async () => {
      const event = await createEvent(ctx.app, admin);
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(user));
      expect(res.status).toBe(403);
    });

    it("returns 404 for an unknown event", async () => {
      const res = await request(ctx.app).delete("/api/events/999").set(bearer(admin));
      expect(res.status).toBe(404);
    });
  });
});
