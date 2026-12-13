import request from "supertest";
import type { Express } from "express";
import { createApp } from "../src/app.js";
import { openDatabase } from "../src/db/database.js";
import { FixedClock } from "../src/services/clock.js";
import { ensureAdminUser } from "../src/services/adminSeeder.js";
import type { DB } from "../src/db/database.js";

/** The moment "now" for every test unless a test moves the clock. */
export const NOW = new Date("2026-06-01T10:00:00.000Z");

export const ADMIN = { email: "admin@test.com", password: "AdminPass123" };

export interface TestContext {
  app: Express;
  clock: FixedClock;
  db: DB;
}

/**
 * Builds a fully wired application backed by a fresh SQLite database.
 * Each test gets its own isolated database, so tests never leak state.
 */
export function buildTestApp(now: Date = NOW): TestContext {
  const db = openDatabase(":memory:");
  const clock = new FixedClock(now);
  ensureAdminUser(db, { name: "Admin", ...ADMIN });
  const app = createApp({ db, clock, jwtSecret: "test-secret", jwtExpiresIn: "1h" });
  return { app, clock, db };
}

let userCounter = 0;

/** Registers a brand-new regular user and returns its bearer token. */
export async function registerUser(
  app: Express,
  overrides: Partial<{ name: string; email: string; password: string }> = {},
): Promise<{ token: string; user: { id: number; email: string } }> {
  userCounter += 1;
  const body = {
    name: `User ${userCounter}`,
    email: `user${userCounter}@test.com`,
    password: "Password123",
    ...overrides,
  };
  const res = await request(app).post("/api/auth/register").send(body);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

/** Logs in as the seeded admin and returns its bearer token. */
export async function adminToken(app: Express): Promise<string> {
  const res = await request(app).post("/api/auth/login").send(ADMIN);
  if (res.status !== 200) throw new Error(`admin login failed: ${res.status}`);
  return res.body.token;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** A valid event payload, one week after NOW. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: "ROCK-2026",
    name: "Rock Night",
    description: "An evening of loud guitars.",
    venue: "City Arena",
    category: "concert",
    startsAt: "2026-06-08T19:30:00.000Z",
    price: 49.99,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event as admin and returns the created resource. */
export async function createEvent(app: Express, token: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app).post("/api/events").set(bearer(token)).send(eventPayload(overrides));
  if (res.status !== 201) throw new Error(`create event failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}
