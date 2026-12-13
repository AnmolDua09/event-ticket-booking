import express, { type Express } from "express";
import cors from "cors";
import type { SignOptions } from "jsonwebtoken";
import type { DB } from "./db/database.js";
import type { Clock } from "./services/clock.js";
import { UserRepository } from "./repositories/userRepository.js";
import { TokenService } from "./services/tokenService.js";
import { AuthService } from "./services/authService.js";
import { EventRepository } from "./repositories/eventRepository.js";
import { EventService } from "./services/eventService.js";
import { BookingRepository } from "./repositories/bookingRepository.js";
import { BookingService } from "./services/bookingService.js";
import { bookingRoutes } from "./http/routes/bookingRoutes.js";
import { authRoutes } from "./http/routes/authRoutes.js";
import { eventRoutes } from "./http/routes/eventRoutes.js";
import { authenticate } from "./http/middleware/auth.js";
import { errorHandler, notFoundHandler } from "./http/middleware/errorHandler.js";

export interface AppDependencies {
  db: DB;
  clock: Clock;
  jwtSecret: string;
  jwtExpiresIn: SignOptions["expiresIn"];
  corsOrigin?: string;
}

/**
 * Composition root: wires repositories -> services -> routes.
 * Everything is injected, so tests can swap the database and clock.
 */
export function createApp(deps: AppDependencies): Express {
  const users = new UserRepository(deps.db);
  const tokens = new TokenService(deps.jwtSecret, deps.jwtExpiresIn);
  const auth = new AuthService(users, tokens, deps.clock);
  const eventRepository = new EventRepository(deps.db);
  const events = new EventService(eventRepository, deps.clock);
  const transaction = <T>(work: () => T): T => deps.db.transaction(work)();
  const bookings = new BookingService(new BookingRepository(deps.db), eventRepository, deps.clock, transaction);
  const requireAuth = authenticate(tokens);

  const app = express();
  app.use(cors({ origin: deps.corsOrigin ?? true }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/auth", authRoutes(auth));
  app.use("/api/events", requireAuth, eventRoutes(events, bookings));
  app.use("/api/bookings", requireAuth, bookingRoutes(bookings));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
