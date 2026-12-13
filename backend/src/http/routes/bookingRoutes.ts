import { Router } from "express";
import type { BookingService } from "../../services/bookingService.js";
import { currentUser } from "../middleware/auth.js";
import { idParam, parse } from "../validation.js";

/** The caller's own bookings. Mounted behind `authenticate`. */
export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get("/me", (req, res) => {
    res.json(bookings.listForUser(currentUser(req)));
  });

  router.post("/:id/cancel", (req, res) => {
    res.json(bookings.cancel(currentUser(req), parse(idParam, req.params.id)));
  });

  return router;
}
