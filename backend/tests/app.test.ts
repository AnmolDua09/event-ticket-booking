import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { adminToken, bearer, buildTestApp } from "./helpers.js";

describe("HTTP plumbing", () => {
  it("reports health without authentication", async () => {
    const res = await request(buildTestApp().app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await request(buildTestApp().app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Route GET /api/nope not found");
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(buildTestApp().app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Malformed JSON body");
  });

  it("hides internal details of unexpected errors behind a generic 500", async () => {
    const ctx = buildTestApp();
    const token = await adminToken(ctx.app);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    ctx.db.close(); // simulate the database going away

    const res = await request(ctx.app).get("/api/events").set(bearer(token));

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Something went wrong" });
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});
