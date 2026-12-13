import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Booking } from "../api/types";
import { CATEGORY_STYLES, formatDateTime, formatPrice } from "../lib/events";
import { Button, ErrorAlert, Spinner } from "../components/ui";

function StatusBadge({ booking }: { booking: Booking }) {
  if (booking.status === "cancelled") {
    return <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Cancelled</span>;
  }
  return <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Confirmed</span>;
}

function BookingTicket({ booking, onCancel }: { booking: Booking; onCancel: (b: Booking) => void }) {
  const style = CATEGORY_STYLES[booking.event.category];
  const cancelled = booking.status === "cancelled";

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 sm:flex-row ${cancelled ? "opacity-70" : ""}`}
    >
      <div className={`flex items-center justify-center bg-gradient-to-br ${style.gradient} p-5 text-4xl sm:w-28`} aria-hidden>
        {style.icon}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`text-lg font-bold text-slate-900 ${cancelled ? "line-through" : ""}`}>{booking.event.name}</h2>
            <StatusBadge booking={booking} />
          </div>
          <p className="text-sm text-slate-600">
            📍 {booking.event.venue} · 🕒 {formatDateTime(booking.event.startsAt)}
          </p>
          <p className="text-xs text-slate-500">
            Booking #{booking.id} · booked {formatDateTime(booking.bookedAt)}
            {booking.cancelledAt && ` · cancelled ${formatDateTime(booking.cancelledAt)}`}
          </p>
        </div>
        <div className="flex items-center gap-4 sm:flex-col sm:items-end">
          <div className="text-right">
            <div className="text-xl font-extrabold text-slate-900">{formatPrice(booking.totalPrice)}</div>
            <div className="text-xs text-slate-500">
              {booking.tickets} × {formatPrice(booking.unitPrice)}
            </div>
          </div>
          {booking.cancellable ? (
            <Button variant="danger" className="px-3 py-1.5 text-xs" onClick={() => onCancel(booking)}>
              Cancel booking
            </Button>
          ) : (
            !cancelled && <span className="text-xs text-slate-500">Event started</span>
          )}
        </div>
      </div>
    </article>
  );
}

/** The signed-in user's bookings with the option to cancel upcoming ones. */
export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .myBookings()
      .then(setBookings)
      .catch((err: Error) => setError(err.message));
  }, []);

  const cancel = async (booking: Booking) => {
    if (!window.confirm(`Cancel your ${booking.tickets} ticket(s) for "${booking.event.name}"?`)) return;
    setError(null);
    try {
      const updated = await api.cancelBooking(booking.id);
      setBookings((list) => list?.map((b) => (b.id === updated.id ? updated : b)) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel the booking");
    }
  };

  const active = bookings?.filter((b) => b.status === "confirmed") ?? [];
  const spent = active.reduce((sum, b) => sum + b.totalPrice, 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-slate-900">My bookings</h1>
        {bookings && bookings.length > 0 && (
          <p className="mt-1 text-slate-600">
            {active.length} active booking{active.length === 1 ? "" : "s"} · {formatPrice(spent)} total
          </p>
        )}
      </div>
      <ErrorAlert message={error} />
      {bookings === null ? (
        !error && <Spinner label="Loading your bookings" />
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 py-16 text-center">
          <p className="text-4xl" aria-hidden>
            🎟️
          </p>
          <p className="mt-2 font-semibold text-slate-700">No bookings yet</p>
          <Link to="/" className="text-sm font-semibold text-indigo-600 hover:text-indigo-500">
            Browse upcoming events →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <BookingTicket key={b.id} booking={b} onCancel={cancel} />
          ))}
        </div>
      )}
    </div>
  );
}
