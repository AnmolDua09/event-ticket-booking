import type { BookingRepository } from "../repositories/bookingRepository.js";
import type { EventRepository } from "../repositories/eventRepository.js";
import type { AuthUser, Booking, BookingRecord } from "../domain/types.js";
import type { Clock } from "./clock.js";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../domain/errors.js";

/** Runs `work` atomically: all of its writes commit together or not at all. */
export type Transaction = <T>(work: () => T) => T;

/** Booking and cancellation use cases. */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly clock: Clock,
    private readonly transaction: Transaction,
  ) {}

  book(user: AuthUser, eventId: number, tickets: number): Booking {
    return this.transaction(() => {
      const event = this.events.findById(eventId);
      if (!event) throw new NotFoundError(`Event ${eventId} not found`);
      if (this.hasStarted(event.startsAt)) {
        throw new ValidationError("This event has already started and can no longer be booked");
      }
      if (event.seatsAvailable === 0) throw new ValidationError("This event is sold out");
      if (!this.events.reserveSeats(event.id, tickets)) {
        // Re-read: another booking may have taken seats since we loaded the event.
        const left = this.events.findById(event.id)?.seatsAvailable ?? 0;
        throw new ValidationError(`Only ${left} seat(s) available for this event`);
      }
      const record = this.bookings.create({
        userId: user.id,
        eventId: event.id,
        tickets,
        unitPrice: event.price,
        bookedAt: this.clock.now().toISOString(),
      });
      return this.present(record);
    });
  }

  listForUser(user: AuthUser): Booking[] {
    return this.bookings.findByUser(user.id).map((b) => this.present(b));
  }

  cancel(user: AuthUser, bookingId: number): Booking {
    return this.transaction(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError(`Booking ${bookingId} not found`);
      if (booking.userId !== user.id) throw new ForbiddenError("You can only cancel your own bookings");
      if (booking.status === "cancelled") throw new ConflictError("This booking is already cancelled");
      if (this.hasStarted(booking.event.startsAt)) {
        throw new ValidationError("This event has already started, so the booking can no longer be cancelled");
      }
      const cancelled = this.bookings.markCancelled(booking.id, this.clock.now().toISOString());
      this.events.addSeats(booking.eventId, booking.tickets);
      return this.present(cancelled);
    });
  }

  private hasStarted(startsAt: string): boolean {
    return new Date(startsAt) <= this.clock.now();
  }

  private present(record: BookingRecord): Booking {
    return {
      ...record,
      cancellable: record.status === "confirmed" && !this.hasStarted(record.event.startsAt),
    };
  }
}
