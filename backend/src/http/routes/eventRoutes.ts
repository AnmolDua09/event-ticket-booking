import { Router } from "express";
import type { EventService } from "../../services/eventService.js";
import { requireRole } from "../middleware/auth.js";
import { createEventSchema, idParam, parse, searchEventsSchema, updateEventSchema } from "../validation.js";

/** Event catalogue routes. Mounted behind `authenticate`. */
export function eventRoutes(events: EventService): Router {
  const router = Router();
  const adminOnly = requireRole("admin");

  router.get("/", (_req, res) => {
    res.json(events.listUpcoming());
  });

  // Declared before "/:id" so "search" is not mistaken for an id.
  router.get("/search", (req, res) => {
    res.json(events.search(parse(searchEventsSchema, req.query)));
  });

  router.get("/:id", (req, res) => {
    res.json(events.get(parse(idParam, req.params.id)));
  });

  router.post("/", adminOnly, (req, res) => {
    res.status(201).json(events.create(parse(createEventSchema, req.body)));
  });

  router.put("/:id", adminOnly, (req, res) => {
    res.json(events.update(parse(idParam, req.params.id), parse(updateEventSchema, req.body)));
  });

  router.delete("/:id", adminOnly, (req, res) => {
    events.delete(parse(idParam, req.params.id));
    res.status(204).end();
  });

  return router;
}
