/**
 * Fills the database with sample upcoming events so the UI has
 * something to show. Safe to run repeatedly: existing codes are skipped.
 */
import { loadConfig } from "./config.js";
import { openDatabase } from "./db/database.js";
import { EventRepository } from "./repositories/eventRepository.js";
import { ensureAdminUser } from "./services/adminSeeder.js";
import type { EventInput } from "./domain/types.js";

try {
  process.loadEnvFile();
} catch {
  // optional
}

const config = loadConfig();
const db = openDatabase(config.databaseFile);
ensureAdminUser(db, config.admin);
const events = new EventRepository(db);

const inDays = (days: number, hour = 19) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0); // local time, so events show at sensible hours
  return d.toISOString();
};

const samples: EventInput[] = [
  { code: "NEON-NIGHTS", name: "Neon Nights Live", description: "Synth-pop under the city lights with a full laser show.", venue: "Skyline Arena", category: "concert", startsAt: inDays(5, 19), price: 59.99, seatsAvailable: 250 },
  { code: "DEVSUMMIT-26", name: "DevSummit 2026", description: "Two tracks of talks on testing, architecture and AI-assisted development.", venue: "Harbour Convention Centre", category: "conference", startsAt: inDays(12, 9), price: 199, seatsAvailable: 400 },
  { code: "DERBY-FINAL", name: "City Derby Final", description: "The season decider between the two city rivals.", venue: "Riverside Stadium", category: "sports", startsAt: inDays(8, 15), price: 75, seatsAvailable: 1200 },
  { code: "HAMLET-REP", name: "Hamlet", description: "A bold modern staging of the classic tragedy.", venue: "Royal Playhouse", category: "theatre", startsAt: inDays(3, 18), price: 42.5, seatsAvailable: 6 },
  { code: "LAUGH-LAB", name: "The Laugh Lab", description: "Five rising stand-up comedians, one unforgettable night.", venue: "Basement Club", category: "comedy", startsAt: inDays(2, 20), price: 25, seatsAvailable: 0 },
  { code: "SUMMER-FEST", name: "Summer Sound Festival", description: "Three stages, thirty artists, one weekend.", venue: "Lakeside Park", category: "festival", startsAt: inDays(30, 12), price: 120, seatsAvailable: 5000 },
  { code: "JAZZ-CELLAR", name: "Jazz in the Cellar", description: "An intimate evening of standards and improvisation.", venue: "Blue Note Cellar", category: "concert", startsAt: inDays(14, 21), price: 35, seatsAvailable: 60 },
  { code: "AI-FORUM", name: "Applied AI Forum", description: "Practitioners share what works with AI in production.", venue: "Tech Hub Auditorium", category: "conference", startsAt: inDays(20, 10), price: 149.99, seatsAvailable: 180 },
];

let created = 0;
for (const sample of samples) {
  if (!events.findByCode(sample.code)) {
    events.create(sample);
    created += 1;
  }
}
console.log(`Seeded ${created} new event(s) into ${config.databaseFile}`);
db.close();
