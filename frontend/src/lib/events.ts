import type { EventCategory, EventItem } from "../api/types";

export interface Availability {
  canBook: boolean;
  /** Text for the Book button: explains why booking is unavailable. */
  label: "Book" | "Sold out" | "Already started";
}

/** Mirrors the backend rules: no booking once started or when no seats remain. */
export function bookingAvailability(event: EventItem, now: Date = new Date()): Availability {
  if (new Date(event.startsAt) <= now) return { canBook: false, label: "Already started" };
  if (event.seatsAvailable <= 0) return { canBook: false, label: "Sold out" };
  return { canBook: true, label: "Book" };
}

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatPrice = (amount: number): string => (amount === 0 ? "Free" : currency.format(amount));

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

export const formatDateTime = (iso: string): string => `${formatDate(iso)} · ${formatTime(iso)}`;

/** Converts an ISO timestamp to the local "YYYY-MM-DDTHH:mm" a datetime-local input expects. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Shared look for every category (single-colour theme); only the icon differs. */
const CARD_GRADIENT = "from-brand-500 to-brand-700";
const CATEGORY_BADGE = "bg-brand-50 text-brand-700";

const ICONS: Record<EventCategory, string> = {
  concert: "🎸",
  conference: "🎤",
  sports: "🏟️",
  theatre: "🎭",
  comedy: "😂",
  festival: "🎪",
  other: "✨",
};

export const CATEGORY_STYLES = Object.fromEntries(
  Object.entries(ICONS).map(([category, icon]) => [category, { gradient: CARD_GRADIENT, badge: CATEGORY_BADGE, icon }]),
) as Record<EventCategory, { gradient: string; badge: string; icon: string }>;
