import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { adminToken, bearer, buildTestApp, createEvent, registerUser, type TestContext } from "./helpers.js";

describe("GET /api/events/search", () => {
  let ctx: TestContext;
  let user: string;

  /** Runs a search and returns the matching event codes, in order. */
  const search = async (query: Record<string, string>) => {
    const res = await request(ctx.app).get("/api/events/search").query(query).set(bearer(user));
    expect(res.status).toBe(200);
    return res.body.map((e: { code: string }) => e.code);
  };

  beforeEach(async () => {
    ctx = buildTestApp();
    const admin = await adminToken(ctx.app);
    user = (await registerUser(ctx.app)).token;

    await createEvent(ctx.app, admin, {
      code: "ROCK", name: "Rock Night", venue: "City Arena", category: "concert",
      startsAt: "2026-06-10T19:00:00.000Z", price: 50,
    });
    await createEvent(ctx.app, admin, {
      code: "TECH", name: "TechConf 2026", venue: "Expo Center", category: "conference",
      startsAt: "2026-07-15T09:00:00.000Z", price: 300,
    });
    await createEvent(ctx.app, admin, {
      code: "DERBY", name: "City Derby", venue: "Riverside Stadium", category: "sports",
      startsAt: "2026-06-20T15:00:00.000Z", price: 80,
    });
    await createEvent(ctx.app, admin, {
      code: "HAMLET", name: "Hamlet", venue: "Royal Theatre", category: "theatre",
      startsAt: "2026-06-03T18:00:00.000Z", price: 35.5,
    });
  });

  it("requires authentication", async () => {
    const res = await request(ctx.app).get("/api/events/search");
    expect(res.status).toBe(401);
  });

  it("returns all upcoming events, soonest first, when no filter is given", async () => {
    expect(await search({})).toEqual(["HAMLET", "ROCK", "DERBY", "TECH"]);
  });

  it("matches the name partially and case-insensitively", async () => {
    expect(await search({ name: "rOcK" })).toEqual(["ROCK"]);
  });

  it("matches the venue partially", async () => {
    expect(await search({ venue: "stadium" })).toEqual(["DERBY"]);
  });

  it("filters by category", async () => {
    expect(await search({ category: "conference" })).toEqual(["TECH"]);
  });

  it("filters by an inclusive date range", async () => {
    expect(
      await search({ from: "2026-06-10T19:00:00.000Z", to: "2026-06-20T15:00:00.000Z" }),
    ).toEqual(["ROCK", "DERBY"]);
  });

  it("accepts plain dates and treats `to` as the end of that day", async () => {
    expect(await search({ from: "2026-06-10", to: "2026-06-20" })).toEqual(["ROCK", "DERBY"]);
  });

  it("filters by an inclusive price range", async () => {
    expect(await search({ minPrice: "35.5", maxPrice: "80" })).toEqual(["HAMLET", "ROCK", "DERBY"]);
  });

  it("matches free text `q` against name, venue and code", async () => {
    expect(await search({ q: "city" })).toEqual(["ROCK", "DERBY"]);
    expect(await search({ q: "tech" })).toEqual(["TECH"]);
  });

  it("combines filters with AND", async () => {
    expect(await search({ q: "city", category: "sports" })).toEqual(["DERBY"]);
  });

  it("treats LIKE wildcards in the query as literal characters", async () => {
    expect(await search({ name: "%" })).toEqual([]);
  });

  it("excludes events that already started unless includePast=true", async () => {
    ctx.clock.set(new Date("2026-06-15T00:00:00.000Z"));
    expect(await search({})).toEqual(["DERBY", "TECH"]);
    expect(await search({ includePast: "true" })).toEqual(["HAMLET", "ROCK", "DERBY", "TECH"]);
  });

  it.each([
    ["an unknown category", { category: "opera-on-ice" }],
    ["an invalid date", { from: "yesterday" }],
    ["a non-numeric price", { minPrice: "cheap" }],
    ["minPrice greater than maxPrice", { minPrice: "100", maxPrice: "10" }],
    ["from after to", { from: "2026-07-01", to: "2026-06-01" }],
  ])("rejects %s with 400", async (_label, query) => {
    const res = await request(ctx.app).get("/api/events/search").query(query).set(bearer(user));
    expect(res.status).toBe(400);
  });
});
