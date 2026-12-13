export type Role = "user" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
}

/** The shape of a user that is safe to send to clients. */
export type PublicUser = Pick<User, "id" | "name" | "email" | "role">;

/** Identity attached to an authenticated request. */
export interface AuthUser {
  id: number;
  role: Role;
}

export const EVENT_CATEGORIES = ["concert", "conference", "sports", "theatre", "comedy", "festival", "other"] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/**
 * An event as exposed by the API. Prices are decimals here; internally
 * they are stored as integer cents to avoid floating-point drift.
 */
export interface Event {
  id: number;
  code: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export type EventInput = Omit<Event, "id">;

/** Criteria for event search. Every field is optional and they combine with AND. */
export interface EventSearchCriteria {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export type BookingStatus = "confirmed" | "cancelled";

/** A booking as stored, with a summary of the event it belongs to. */
export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price at the moment of booking. */
  unitPrice: number;
  /** unitPrice x tickets, fixed at booking time. */
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: Pick<Event, "id" | "code" | "name" | "venue" | "category" | "startsAt">;
}

/** A booking as returned by the API: the record plus derived state. */
export interface Booking extends BookingRecord {
  /** True while the booking is confirmed and its event has not started. */
  cancellable: boolean;
}
