import type { AuthResponse, Booking, EventInput, EventItem, SearchCriteria } from "./types";

/** An error returned by the API, carrying the HTTP status and server message. */
export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

/** Sets the bearer token sent with every request (null to sign out). */
export const setAuthToken = (token: string | null) => {
  authToken = token;
};

/** Registers a callback for when the server rejects our token (e.g. it expired). */
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && authToken) onUnauthorized?.();
    throw new ApiError(response.status, data.error ?? `Request failed (${response.status})`, data.details);
  }
  return data as T;
}

/** Builds a query string from the non-empty criteria. */
export function toQueryString(criteria: Record<string, string | boolean | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(criteria)) {
    if (value !== undefined && value !== "" && value !== false) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Typed wrappers for every backend endpoint. */
export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<AuthResponse>("POST", "/auth/register", body),
  login: (body: { email: string; password: string }) => request<AuthResponse>("POST", "/auth/login", body),

  listEvents: () => request<EventItem[]>("GET", "/events"),
  searchEvents: (criteria: SearchCriteria & { includePast?: boolean }) =>
    request<EventItem[]>("GET", `/events/search${toQueryString({ ...criteria })}`),
  createEvent: (input: EventInput) => request<EventItem>("POST", "/events", input),
  updateEvent: (id: number, changes: Partial<EventInput>) => request<EventItem>("PUT", `/events/${id}`, changes),
  deleteEvent: (id: number) => request<void>("DELETE", `/events/${id}`),
  addSeats: (id: number, seats: number) => request<EventItem>("POST", `/events/${id}/add-seats`, { seats }),

  bookTickets: (eventId: number, tickets: number) =>
    request<Booking>("POST", `/events/${eventId}/book`, { tickets }),
  myBookings: () => request<Booking[]>("GET", "/bookings/me"),
  cancelBooking: (id: number) => request<Booking>("POST", `/bookings/${id}/cancel`),
};
