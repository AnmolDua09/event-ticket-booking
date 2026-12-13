import { useState } from "react";
import type { EventItem } from "../api/types";
import { formatDateTime, formatPrice } from "../lib/events";
import { Button, ErrorAlert, Modal } from "./ui";

interface Props {
  event: EventItem;
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
}

/** Lets the user pick how many tickets to book (1..seats available) and confirm. */
export function BookingDialog({ event, onConfirm, onClose }: Props) {
  const [raw, setRaw] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const max = event.seatsAvailable;
  const tickets = Number(raw);
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= max;
  const step = (delta: number) => setRaw(String(Math.min(max, Math.max(1, (valid ? tickets : 1) + delta))));

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
      setSubmitting(false);
    }
  };

  return (
    <Modal title={`Book tickets · ${event.name}`} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) void submit();
        }}
      >
        <p className="text-sm text-slate-600">
          {event.venue} · {formatDateTime(event.startsAt)}
        </p>

        <div>
          <label htmlFor="ticket-count" className="mb-2 block text-sm font-semibold text-slate-700">
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <Button variant="secondary" aria-label="Decrease tickets" disabled={!valid || tickets <= 1} onClick={() => step(-1)}>
              −
            </Button>
            <input
              id="ticket-count"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              step={1}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              className="w-20 rounded-lg border-0 py-2 text-center text-lg font-bold ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600"
            />
            <Button variant="secondary" aria-label="Increase tickets" disabled={valid && tickets >= max} onClick={() => step(1)}>
              +
            </Button>
            <span className="text-sm text-slate-500">of {max} available</span>
          </div>
          {!valid && raw !== "" && (
            <p className="mt-2 text-sm text-rose-600">Choose a whole number between 1 and {max}.</p>
          )}
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
          <span className="text-sm text-slate-600">
            {valid ? tickets : 0} × {formatPrice(event.price)}
          </span>
          <span data-testid="booking-total" className="text-xl font-extrabold text-slate-900">
            {formatPrice(valid ? Math.round(event.price * 100 * tickets) / 100 : 0)}
          </span>
        </div>

        <ErrorAlert message={error} />

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid || submitting}>
            {submitting ? "Booking…" : "Confirm booking"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
