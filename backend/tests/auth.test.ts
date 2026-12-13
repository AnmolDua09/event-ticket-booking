import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { buildTestApp, ADMIN, type TestContext } from "./helpers.js";

describe("Auth API", () => {
  let ctx: TestContext;
  const validUser = { name: "Jane Doe", email: "jane@example.com", password: "Secret123" };

  beforeEach(() => {
    ctx = buildTestApp();
  });

  describe("POST /api/auth/register", () => {
    it("creates a regular user and returns a token without exposing the password", async () => {
      const res = await request(ctx.app).post("/api/auth/register").send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: "Jane Doe",
        email: "jane@example.com",
        role: "user",
      });
      expect(JSON.stringify(res.body)).not.toContain("Secret123");
      expect(res.body.user).not.toHaveProperty("passwordHash");
    });

    it("normalises the email to lower case", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ ...validUser, email: "  Jane@Example.COM " });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe("jane@example.com");
    });

    it("rejects a duplicate email with 409", async () => {
      await request(ctx.app).post("/api/auth/register").send(validUser);
      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ ...validUser, email: "JANE@example.com" });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already registered/i);
    });

    it("never lets a client register itself as an admin", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ ...validUser, role: "admin" });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("user");
    });

    it.each([
      ["missing name", { email: "a@b.com", password: "Secret123" }],
      ["invalid email", { name: "A", email: "not-an-email", password: "Secret123" }],
      ["short password", { name: "A", email: "a@b.com", password: "short" }],
      ["empty body", {}],
    ])("rejects %s with 400 and a clear message", async (_label, body) => {
      const res = await request(ctx.app).post("/api/auth/register").send(body);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
      expect(res.body.details).toEqual(expect.any(Array));
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await request(ctx.app).post("/api/auth/register").send(validUser);
    });

    it("returns a token for valid credentials", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/login")
        .send({ email: "JANE@example.com", password: "Secret123" });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe("jane@example.com");
    });

    it("rejects a wrong password with 401", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/login")
        .send({ email: validUser.email, password: "WrongPass1" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Invalid email or password");
    });

    it("gives the same answer for an unknown email, so accounts cannot be enumerated", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/login")
        .send({ email: "nobody@example.com", password: "Secret123" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Invalid email or password");
    });

    it("lets the seeded admin log in with the admin role", async () => {
      const res = await request(ctx.app).post("/api/auth/login").send(ADMIN);

      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe("admin");
    });

    it("rejects a malformed login body with 400", async () => {
      const res = await request(ctx.app).post("/api/auth/login").send({ email: "x" });
      expect(res.status).toBe(400);
    });
  });
});
