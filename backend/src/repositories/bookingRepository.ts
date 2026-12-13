import type { DB } from "../db/database.js";
import type { BookingRecord, BookingStatus, EventCategory } from "../domain/types.js";
import { fromCents, toCents } from "../domain/money.js";

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_starts_at: string;
}

const SELECT_WITH_EVENT = `
  SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
         e.category AS event_category, e.starts_at AS event_starts_at
  FROM bookings b JOIN events e ON e.id = b.event_id`;

const toRecord = (row: BookingRow): BookingRecord => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  unitPrice: fromCents(row.unit_price_cents),
  totalPrice: fromCents(row.total_price_cents),
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
  event: {
    id: row.event_id,
    code: row.event_code,
    name: row.event_name,
    venue: row.event_venue,
    category: row.event_category,
    startsAt: row.event_starts_at,
  },
});

export interface NewBooking {
  userId: number;
  eventId: number;
  tickets: number;
  unitPrice: number;
  bookedAt: string;
}

/** Persistence for bookings. */
export class BookingRepository {
  constructor(private readonly db: DB) {}

  findById(id: number): BookingRecord | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id) as BookingRow | undefined;
    return row && toRecord(row);
  }

  /** A user's bookings, most recent first. */
  findByUser(userId: number): BookingRecord[] {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId) as BookingRow[];
    return rows.map(toRecord);
  }

  create(booking: NewBooking): BookingRecord {
    const unitCents = toCents(booking.unitPrice);
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, unit_price_cents, total_price_cents, status, booked_at)
         VALUES (?, ?, ?, ?, ?, 'confirmed', ?)`,
      )
      .run(booking.userId, booking.eventId, booking.tickets, unitCents, unitCents * booking.tickets, booking.bookedAt);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  markCancelled(id: number, cancelledAt: string): BookingRecord {
    this.db.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?").run(cancelledAt, id);
    return this.findById(id)!;
  }
}
