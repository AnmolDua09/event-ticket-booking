/** Types mirroring the backend API contract. */
export type Role = "user" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const EVENT_CATEGORIES = ["concert", "conference", "sports", "theatre", "comedy", "festival", "other"] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventItem {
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

export type EventInput = Omit<EventItem, "id">;

export interface SearchCriteria {
  q?: string;
  category?: EventCategory | "";
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: "confirmed" | "cancelled";
  bookedAt: string;
  cancelledAt: string | null;
  cancellable: boolean;
  event: Pick<EventItem, "id" | "code" | "name" | "venue" | "category" | "startsAt">;
}
