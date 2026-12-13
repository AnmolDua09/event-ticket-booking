import type { EventRepository } from "../repositories/eventRepository.js";
import type { Event, EventInput, EventSearchCriteria } from "../domain/types.js";
import type { Clock } from "./clock.js";
import { ConflictError, NotFoundError, ValidationError } from "../domain/errors.js";

/** Event catalogue use cases and the rules that guard them. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  listUpcoming(): Event[] {
    return this.events.findUpcoming(this.clock.now().toISOString());
  }

  search(criteria: EventSearchCriteria): Event[] {
    return this.events.search(criteria, this.clock.now().toISOString());
  }

  get(id: number): Event {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError(`Event ${id} not found`);
    return event;
  }

  create(input: EventInput): Event {
    this.assertCodeIsFree(input.code);
    this.assertInFuture(input.startsAt);
    return this.events.create(input);
  }

  update(id: number, changes: Partial<EventInput>): Event {
    const current = this.get(id);
    if (changes.code !== undefined) this.assertCodeIsFree(changes.code, id);
    if (changes.startsAt !== undefined) this.assertInFuture(changes.startsAt);
    return this.events.update(id, { ...current, ...changes });
  }

  addSeats(id: number, seats: number): Event {
    this.get(id);
    this.events.addSeats(id, seats);
    return this.get(id);
  }

  delete(id: number): void {
    this.get(id);
    this.events.delete(id);
  }

  private assertCodeIsFree(code: string, ignoreEventId?: number): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== ignoreEventId) {
      throw new ConflictError(`An event with code "${existing.code}" already exists`);
    }
  }

  private assertInFuture(startsAt: string): void {
    if (new Date(startsAt) <= this.clock.now()) {
      throw new ValidationError("Invalid request - startsAt: must be in the future", [
        { field: "startsAt", message: "must be in the future" },
      ]);
    }
  }
}
