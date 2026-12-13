import { describe, it, expect, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDatabase } from "../src/db/database.js";
import { ensureAdminUser } from "../src/services/adminSeeder.js";
import { UserRepository } from "../src/repositories/userRepository.js";

describe("SQLite database file", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "events-db-"));
  const file = path.join(dir, "nested", "events.db");

  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("creates the file (and its folder), persists data and re-opens without re-running migrations", () => {
    const first = openDatabase(file);
    ensureAdminUser(first, { name: "Admin", email: "Boss@Example.com", password: "Password123" });
    first.close();

    expect(fs.existsSync(file)).toBe(true);

    const second = openDatabase(file);
    expect(second.pragma("user_version", { simple: true })).toBe(3);
    expect(new UserRepository(second).findByEmail("boss@example.com")?.role).toBe("admin");
    second.close();
  });

  it("seeds the admin only once", () => {
    const db = openDatabase(":memory:");
    const admin = { name: "Admin", email: "admin@example.com", password: "Password123" };
    ensureAdminUser(db, admin);
    ensureAdminUser(db, admin);

    const count = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
    expect(count.n).toBe(1);
  });
});
