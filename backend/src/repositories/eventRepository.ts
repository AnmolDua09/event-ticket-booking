import type { DB } from "../db/database.js";
import type { Event, EventCategory, EventInput, EventSearchCriteria } from "../domain/types.js";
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

/** Escapes LIKE wildcards so user input is matched literally. */
const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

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

  /**
   * Finds events matching every given criterion, soonest first.
   * `now` bounds results to upcoming events unless `includePast` is set.
   */
  search(criteria: EventSearchCriteria, now: string): Event[] {
    const where: string[] = [];
    const params: Record<string, string | number> = {};
    /** Adds "(col1 LIKE @key OR col2 LIKE @key ...)" matching `text` literally. */
    const matchText = (key: string, columns: string[], text: string | undefined) => {
      if (!text) return;
      where.push(`(${columns.map((c) => `${c} LIKE @${key} ESCAPE '\\'`).join(" OR ")})`);
      params[key] = likePattern(text);
    };
    /** Adds "column <op> @key" when `value` is present. */
    const compare = (key: string, column: string, op: string, value: string | number | undefined) => {
      if (value === undefined) return;
      where.push(`${column} ${op} @${key}`);
      params[key] = value;
    };

    if (!criteria.includePast) compare("now", "starts_at", ">", now);
    matchText("q", ["name", "venue", "code"], criteria.q);
    matchText("name", ["name"], criteria.name);
    matchText("venue", ["venue"], criteria.venue);
    compare("category", "category", "=", criteria.category);
    compare("from", "starts_at", ">=", criteria.from);
    compare("to", "starts_at", "<=", criteria.to);
    compare("minPrice", "price_cents", ">=", criteria.minPrice === undefined ? undefined : toCents(criteria.minPrice));
    compare("maxPrice", "price_cents", "<=", criteria.maxPrice === undefined ? undefined : toCents(criteria.maxPrice));

    const sql = `SELECT * FROM events ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY starts_at, id`;
    return (this.db.prepare(sql).all(params) as EventRow[]).map(toEvent);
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

  /**
   * Atomically takes `count` seats if at least that many are left.
   * Returns false (and changes nothing) when there are not enough seats,
   * so concurrent bookings can never oversell an event.
   */
  reserveSeats(id: number, count: number): boolean {
    const result = this.db
      .prepare("UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?")
      .run(count, id, count);
    return result.changes === 1;
  }

  /** Adds `count` seats back (cancellation) or on top (admin top-up). */
  addSeats(id: number, count: number): void {
    this.db.prepare("UPDATE events SET seats_available = seats_available + ? WHERE id = ?").run(count, id);
  }

  delete(id: number): void {
    this.db.prepare("DELETE FROM events WHERE id = ?").run(id);
  }
}
