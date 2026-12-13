import bcrypt from "bcryptjs";
import type { DB } from "../db/database.js";
import { UserRepository } from "../repositories/userRepository.js";

/**
 * Admins cannot sign up through the public API, so the first admin is
 * created from configuration at start-up. Idempotent: safe to call on
 * every boot.
 */
export function ensureAdminUser(db: DB, admin: { name: string; email: string; password: string }): void {
  const users = new UserRepository(db);
  const email = admin.email.trim().toLowerCase();
  if (users.findByEmail(email)) return;
  users.create({
    name: admin.name,
    email,
    passwordHash: bcrypt.hashSync(admin.password, 10),
    role: "admin",
    createdAt: new Date().toISOString(),
  });
}
