import type { EventItem } from "../api/types";
import { CATEGORY_STYLES, bookingAvailability, formatPrice, formatTime } from "../lib/events";
import { Button } from "./ui";

export interface AdminActions {
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
  /** Present only for admins. */
  admin?: AdminActions;
  now?: Date;
}

function SeatsBadge({ seats }: { seats: number }) {
  if (seats === 0) return <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Sold out</span>;
  const low = seats <= 10;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${low ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}
    >
      {seats} {seats === 1 ? "seat" : "seats"} left
    </span>
  );
}

/** A single event as a ticket-style card with its Book button and optional admin actions. */
export function EventCard({ event, onBook, admin, now = new Date() }: Props) {
  const style = CATEGORY_STYLES[event.category];
  const availability = bookingAvailability(event, now);
  const date = new Date(event.startsAt);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`relative flex items-start justify-between bg-gradient-to-br ${style.gradient} p-5 text-white`}>
        <div className="rounded-xl bg-white/20 px-3 py-2 text-center backdrop-blur">
          <div className="text-xs font-semibold uppercase tracking-wider">
            {date.toLocaleDateString(undefined, { month: "short" })}
          </div>
          <div className="text-2xl font-black leading-none">{date.getDate()}</div>
        </div>
        <span aria-hidden className="text-4xl drop-shadow">
          {style.icon}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${style.badge}`}>{event.category}</span>
          <span className="font-mono text-xs text-slate-400">{event.code}</span>
        </div>
        <h3 className="text-lg font-bold leading-snug text-slate-900">{event.name}</h3>
        {event.description && <p className="line-clamp-2 text-sm text-slate-600">{event.description}</p>}
        <dl className="space-y-1 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Venue</dt>
            <span aria-hidden>📍</span>
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Time</dt>
            <span aria-hidden>🕒</span>
            <dd>
              {date.toLocaleDateString(undefined, { weekday: "long" })} · {formatTime(event.startsAt)}
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between border-t border-dashed border-slate-200 pt-4">
          <div>
            <div className="text-xl font-extrabold text-slate-900">{formatPrice(event.price)}</div>
            <SeatsBadge seats={event.seatsAvailable} />
          </div>
          <Button disabled={!availability.canBook} onClick={() => onBook(event)}>
            {availability.label}
          </Button>
        </div>

        {admin && (
          <div className="grid grid-cols-3 gap-1 border-t border-slate-100 pt-3">
            <Button variant="ghost" className="px-1 py-1 text-xs" aria-label={`Edit ${event.name}`} onClick={() => admin.onEdit(event)}>
              ✏️ Edit
            </Button>
            <Button variant="ghost" className="px-1 py-1 text-xs" aria-label={`Add seats to ${event.name}`} onClick={() => admin.onAddSeats(event)}>
              ➕ Seats
            </Button>
            <Button
              variant="ghost"
              className="px-1 py-1 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              aria-label={`Delete ${event.name}`}
              onClick={() => admin.onDelete(event)}
            >
              🗑️ Delete
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
