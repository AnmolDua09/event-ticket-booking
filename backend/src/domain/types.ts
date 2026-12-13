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
