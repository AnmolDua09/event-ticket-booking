import { useState } from "react";
import { EVENT_CATEGORIES, type EventCategory, type EventInput, type EventItem } from "../api/types";
import { toLocalInput } from "../lib/events";
import { Button, ErrorAlert, Field, Modal, inputClass } from "./ui";

interface Props {
  /** The event being edited; omit to create a new one. */
  event?: EventItem;
  onSubmit: (input: EventInput) => Promise<void>;
  onClose: () => void;
}

/** Admin form to create or edit an event. */
export function EventForm({ event, onSubmit, onClose }: Props) {
  const [form, setForm] = useState({
    code: event?.code ?? "",
    name: event?.name ?? "",
    description: event?.description ?? "",
    venue: event?.venue ?? "",
    category: (event?.category ?? "concert") as EventCategory,
    startsAt: event ? toLocalInput(event.startsAt) : "",
    price: event ? String(event.price) : "",
    seatsAvailable: event ? String(event.seatsAvailable) : "",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        price: Number(form.price),
        seatsAvailable: Number(form.seatsAvailable),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the event");
      setSaving(false);
    }
  };

  return (
    <Modal title={event ? `Edit ${event.name}` : "Create a new event"} onClose={onClose}>
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field label="Event code" hint="Unique, e.g. ROCK-2026">
          {(id) => <input id={id} required className={`${inputClass} uppercase`} value={form.code} onChange={set("code")} />}
        </Field>
        <Field label="Category">
          {(id) => (
            <select id={id} className={`${inputClass} capitalize`} value={form.category} onChange={set("category")}>
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="sm:col-span-2">
          <Field label="Name">{(id) => <input id={id} required className={inputClass} value={form.name} onChange={set("name")} />}</Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Description">
            {(id) => <textarea id={id} rows={2} className={inputClass} value={form.description} onChange={set("description")} />}
          </Field>
        </div>
        <Field label="Venue">{(id) => <input id={id} required className={inputClass} value={form.venue} onChange={set("venue")} />}</Field>
        <Field label="Date & time">
          {(id) => (
            <input id={id} type="datetime-local" required className={inputClass} value={form.startsAt} onChange={set("startsAt")} />
          )}
        </Field>
        <Field label="Ticket price ($)">
          {(id) => (
            <input id={id} type="number" min={0} step="0.01" required className={inputClass} value={form.price} onChange={set("price")} />
          )}
        </Field>
        <Field label="Seats available">
          {(id) => (
            <input
              id={id}
              type="number"
              min={0}
              step={1}
              required
              className={inputClass}
              value={form.seatsAvailable}
              onChange={set("seatsAvailable")}
            />
          )}
        </Field>
        <div className="sm:col-span-2">
          <ErrorAlert message={error} />
        </div>
        <div className="flex justify-end gap-3 sm:col-span-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : event ? "Save changes" : "Create event"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
