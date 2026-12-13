import { describe, it, expect } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("uses safe local defaults", () => {
    const config = loadConfig({});
    expect(config.port).toBe(4000);
    expect(config.databaseFile).toBe("./data/events.db");
    expect(config.admin.email).toBe("admin@example.com");
  });

  it("reads values from the environment", () => {
    const config = loadConfig({ PORT: "5000", JWT_SECRET: "s3cret", ADMIN_EMAIL: "root@x.com" });
    expect(config.port).toBe(5000);
    expect(config.jwtSecret).toBe("s3cret");
    expect(config.admin.email).toBe("root@x.com");
  });

  it("refuses to start in production without a JWT secret", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow("JWT_SECRET must be set in production");
  });
});
