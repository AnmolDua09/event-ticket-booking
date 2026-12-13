import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import type { EventInput, EventItem, SearchCriteria } from "../api/types";
import { useAuth } from "../context/AuthContext";
import { EventCard } from "../components/EventCard";
import { EventFilters } from "../components/EventFilters";
import { BookingDialog } from "../components/BookingDialog";
import { EventForm } from "../components/EventForm";
import { AddSeatsDialog } from "../components/AddSeatsDialog";
import { useToast } from "../components/Toast";
import { Button, ErrorAlert, Spinner } from "../components/ui";

/** Dashboard: upcoming events, search and filters, booking, and admin management. */
export function EventsPage() {
  const { isAdmin } = useAuth();
  const notify = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [criteria, setCriteria] = useState<SearchCriteria>({});
  const [includePast, setIncludePast] = useState(false);

  const [booking, setBooking] = useState<EventItem | null>(null);
  const [editing, setEditing] = useState<EventItem | "new" | null>(null);
  const [addingSeats, setAddingSeats] = useState<EventItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filtered = Object.keys(criteria).length > 0 || includePast;
      setEvents(filtered ? await api.searchEvents({ ...criteria, includePast }) : await api.listEvents());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events");
    } finally {
      setLoading(false);
    }
  }, [criteria, includePast]);

  useEffect(() => {
    void load();
  }, [load]);

  const book = async (tickets: number) => {
    const event = booking!;
    await api.bookTickets(event.id, tickets);
    setBooking(null);
    notify(`Booked ${tickets} ticket${tickets === 1 ? "" : "s"} for ${event.name} 🎉`);
    void load();
  };

  const saveEvent = async (input: EventInput) => {
    if (editing === "new") {
      await api.createEvent(input);
      notify(`Created ${input.name}`);
    } else if (editing) {
      await api.updateEvent(editing.id, input);
      notify(`Saved ${input.name}`);
    }
    setEditing(null);
    void load();
  };

  const addSeats = async (seats: number) => {
    const event = addingSeats!;
    await api.addSeats(event.id, seats);
    setAddingSeats(null);
    notify(`Added ${seats} seats to ${event.name}`);
    void load();
  };

  const deleteEvent = async (event: EventItem) => {
    if (!window.confirm(`Delete "${event.name}"? Its bookings will be removed too. This cannot be undone.`)) return;
    try {
      await api.deleteEvent(event.id);
      notify(`Deleted ${event.name}`);
      void load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not delete the event", "error");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Find your next live moment</h1>
          <p className="mt-1 text-slate-600">
            {loading ? "Loading events…" : `${events.length} event${events.length === 1 ? "" : "s"} ${includePast ? "found" : "coming up"}`}
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                checked={includePast}
                onChange={(e) => setIncludePast(e.target.checked)}
              />
              Include past events
            </label>
            <Button onClick={() => setEditing("new")}>＋ New event</Button>
          </div>
        )}
      </section>

      <EventFilters onSearch={setCriteria} />
      <ErrorAlert message={error} />

      {loading ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 py-16 text-center">
          <p className="text-4xl" aria-hidden>
            🔍
          </p>
          <p className="mt-2 font-semibold text-slate-700">No events match your search</p>
          <p className="text-sm text-slate-500">Try widening the dates or price range.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={setBooking}
              admin={isAdmin ? { onEdit: setEditing, onAddSeats: setAddingSeats, onDelete: deleteEvent } : undefined}
            />
          ))}
        </div>
      )}

      {booking && <BookingDialog event={booking} onConfirm={book} onClose={() => setBooking(null)} />}
      {editing && (
        <EventForm event={editing === "new" ? undefined : editing} onSubmit={saveEvent} onClose={() => setEditing(null)} />
      )}
      {addingSeats && <AddSeatsDialog event={addingSeats} onSubmit={addSeats} onClose={() => setAddingSeats(null)} />}
    </div>
  );
}
