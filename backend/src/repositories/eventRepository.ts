import type { DB } from "../db/database.js";
import type { Event, EventCategory, EventInput } from "../domain/types.js";
import { fromCents, toCents } from "../domain/money.js";

interface EventRow {
  id: number;
  code: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
}

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  description: row.description,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  price: fromCents(row.price_cents),
  seatsAvailable: row.seats_available,
});

const toParams = (e: EventInput) => ({
  code: e.code,
  name: e.name,
  description: e.description,
  venue: e.venue,
  category: e.category,
  startsAt: e.startsAt,
  priceCents: toCents(e.price),
  seatsAvailable: e.seatsAvailable,
});

/** Persistence for events. */
export class EventRepository {
  constructor(private readonly db: DB) {}

  findById(id: number): Event | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE id = ?").get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE code = ?").get(code) as EventRow | undefined;
    return row && toEvent(row);
  }

  /** Events that start strictly after `now`, soonest first. */
  findUpcoming(now: string): Event[] {
    const rows = this.db
      .prepare("SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at, id")
      .all(now) as EventRow[];
    return rows.map(toEvent);
  }

  create(input: EventInput): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, description, venue, category, starts_at, price_cents, seats_available)
         VALUES (@code, @name, @description, @venue, @category, @startsAt, @priceCents, @seatsAvailable)`,
      )
      .run(toParams(input));
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, input: EventInput): Event {
    this.db
      .prepare(
        `UPDATE events SET code = @code, name = @name, description = @description, venue = @venue,
           category = @category, starts_at = @startsAt, price_cents = @priceCents,
           seats_available = @seatsAvailable
         WHERE id = @id`,
      )
      .run({ ...toParams(input), id });
    return this.findById(id)!;
  }

  delete(id: number): void {
    this.db.prepare("DELETE FROM events WHERE id = ?").run(id);
  }
}
