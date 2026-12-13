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

/** Visual identity for each category. */
export const CATEGORY_STYLES: Record<EventCategory, { gradient: string; badge: string; icon: string }> = {
  concert: { gradient: "from-fuchsia-500 to-purple-600", badge: "bg-fuchsia-100 text-fuchsia-700", icon: "🎸" },
  conference: { gradient: "from-sky-500 to-indigo-600", badge: "bg-sky-100 text-sky-700", icon: "🎤" },
  sports: { gradient: "from-emerald-500 to-teal-600", badge: "bg-emerald-100 text-emerald-700", icon: "🏟️" },
  theatre: { gradient: "from-rose-500 to-red-600", badge: "bg-rose-100 text-rose-700", icon: "🎭" },
  comedy: { gradient: "from-amber-400 to-orange-500", badge: "bg-amber-100 text-amber-800", icon: "😂" },
  festival: { gradient: "from-pink-500 to-orange-400", badge: "bg-pink-100 text-pink-700", icon: "🎪" },
  other: { gradient: "from-slate-500 to-slate-700", badge: "bg-slate-200 text-slate-700", icon: "✨" },
};
