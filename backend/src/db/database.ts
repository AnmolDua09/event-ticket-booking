import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export type DB = Database.Database;

/**
 * Ordered list of schema migrations. Each runs once; the applied version
 * is tracked with SQLite's built-in `user_version` pragma.
 */
const migrations: string[] = [
  `CREATE TABLE users (
     id            INTEGER PRIMARY KEY AUTOINCREMENT,
     name          TEXT    NOT NULL,
     email         TEXT    NOT NULL UNIQUE,
     password_hash TEXT    NOT NULL,
     role          TEXT    NOT NULL CHECK (role IN ('user', 'admin')) DEFAULT 'user',
     created_at    TEXT    NOT NULL
   );`,
  `CREATE TABLE events (
     id              INTEGER PRIMARY KEY AUTOINCREMENT,
     code            TEXT    NOT NULL UNIQUE COLLATE NOCASE,
     name            TEXT    NOT NULL,
     description     TEXT    NOT NULL DEFAULT '',
     venue           TEXT    NOT NULL,
     category        TEXT    NOT NULL,
     starts_at       TEXT    NOT NULL,
     price_cents     INTEGER NOT NULL CHECK (price_cents >= 0),
     seats_available INTEGER NOT NULL CHECK (seats_available >= 0)
   );
   CREATE INDEX idx_events_starts_at ON events (starts_at);`,
  `CREATE TABLE bookings (
     id                INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id           INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     event_id          INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
     tickets           INTEGER NOT NULL CHECK (tickets >= 1),
     unit_price_cents  INTEGER NOT NULL CHECK (unit_price_cents >= 0),
     total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
     status            TEXT    NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
     booked_at         TEXT    NOT NULL,
     cancelled_at      TEXT
   );
   CREATE INDEX idx_bookings_user ON bookings (user_id, booked_at);`,
];

function migrate(db: DB): void {
  const current = db.pragma("user_version", { simple: true }) as number;
  for (let version = current; version < migrations.length; version++) {
    db.transaction(() => {
      db.exec(migrations[version]);
      db.pragma(`user_version = ${version + 1}`);
    })();
  }
}

/**
 * Opens (creating if needed) the SQLite database file and brings its
 * schema up to date. Pass ":memory:" for isolated test databases.
 */
export function openDatabase(file: string): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}
