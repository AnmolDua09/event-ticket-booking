import { useState } from "react";
import type { EventItem } from "../api/types";
import { Button, ErrorAlert, Field, Modal, inputClass } from "./ui";

/** Admin dialog to add seats to an event. */
export function AddSeatsDialog({
  event,
  onSubmit,
  onClose,
}: {
  event: EventItem;
  onSubmit: (seats: number) => Promise<void>;
  onClose: () => void;
}) {
  const [seats, setSeats] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const count = Number(seats);
  const valid = Number.isInteger(count) && count >= 1;

  return (
    <Modal title={`Add seats · ${event.name}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            await onSubmit(count);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not add seats");
          }
        }}
      >
        <p className="text-sm text-slate-600">
          Currently <strong>{event.seatsAvailable}</strong> seat(s) available.
        </p>
        <Field label="Seats to add">
          {(id) => (
            <input id={id} type="number" min={1} step={1} className={inputClass} value={seats} onChange={(e) => setSeats(e.target.value)} />
          )}
        </Field>
        <ErrorAlert message={error} />
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid}>
            Add {valid ? count : ""} seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
