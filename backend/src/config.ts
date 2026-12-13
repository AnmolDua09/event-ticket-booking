import type { SignOptions } from "jsonwebtoken";

/** Reads configuration from the environment, with safe local defaults. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env) {
  const isProduction = env.NODE_ENV === "production";
  const jwtSecret = env.JWT_SECRET ?? (isProduction ? undefined : "dev-only-secret-change-me");
  if (!jwtSecret) throw new Error("JWT_SECRET must be set in production");

  return {
    port: Number(env.PORT ?? 4000),
    databaseFile: env.DATABASE_FILE ?? "./data/events.db",
    jwtSecret,
    jwtExpiresIn: (env.JWT_EXPIRES_IN ?? "1d") as SignOptions["expiresIn"],
    corsOrigin: env.CORS_ORIGIN ?? "http://localhost:5173",
    admin: {
      name: env.ADMIN_NAME ?? "Admin",
      email: env.ADMIN_EMAIL ?? "admin@example.com",
      password: env.ADMIN_PASSWORD ?? "Admin@12345",
    },
  };
}
