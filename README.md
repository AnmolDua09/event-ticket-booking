# 🎟️ TicketTide: Event Ticket Booking System

A full-stack event ticket booking system built test-first for the Incubyte TDD kata.
Users sign up, browse and search upcoming events, book tickets and cancel bookings.
Admins create, edit and delete events and add seats.

| Layer    | Tech |
|----------|------|
| Backend  | Node.js 22, TypeScript, Express 5, **SQLite** (better-sqlite3, file on disk), JWT (jsonwebtoken), bcrypt, zod |
| Frontend | React 19, TypeScript, **Tailwind CSS v4**, React Router 7, Vite |
| Testing  | Vitest, Supertest (API), Testing Library (UI), V8 coverage |

![Events dashboard](docs/screenshots/02-events-dashboard.jpg)

---

## Contents

- [Features](#features)
- [Running locally](#running-locally)
- [API reference](#api-reference)
- [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
- [Architecture](#architecture)
- [Testing and TDD](#testing-and-tdd)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Features

**Users**
- Register and log in (JWT, stored in `localStorage`; an expired token signs the user out automatically)
- Dashboard of upcoming events, soonest first
- Search and filter by free text (name, venue, code), category, date range and price range
- **Book** button on every event that opens a ticket picker (1 up to the seats available, with a live total). The button is disabled and relabelled **Sold out** or **Already started** when booking is not possible
- **My Bookings**: every booking with its status, price paid, and a **Cancel booking** button on bookings that can still be cancelled

**Admins**
- Create, edit and delete events (form validation plus clear server errors, e.g. duplicate event code)
- Add seats to any event (also re-opens sold-out events)
- Option to include past events in the list

**UX**
- Responsive layout (mobile to wide desktop), ticket-style cards with a colour per category, low-stock and sold-out badges, toast notifications, accessible dialogs (Esc to close, labelled controls)

---

## Running locally

### Prerequisites
- **Node.js 22+** (built and tested on 22.23) and npm 10+
- No database server needed: SQLite writes to `backend/data/events.db`

### 1. Install

```bash
git clone <your-repo-url> event-ticket-booking && cd event-ticket-booking
npm run install:all        # installs backend and frontend dependencies
```

### 2. Configure the backend (optional for local use)

```bash
cp backend/.env.example backend/.env
```

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `DATABASE_FILE` | `./data/events.db` | SQLite file (created automatically) |
| `JWT_SECRET` | dev-only value | **Required** when `NODE_ENV=production` |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@example.com` / `Admin@12345` | The admin account created at start-up |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed browser origin |

> Public sign-up only ever creates regular users. The admin is seeded from these variables on every start (idempotent).

### 3. Seed sample events (optional)

```bash
npm run seed
```

### 4. Start both apps (two terminals)

```bash
npm run dev:backend      # http://localhost:4000/api
```

```bash
npm run dev:frontend     # http://localhost:5173
```

Open http://localhost:5173, create an account, or sign in as the admin from the table above.
In development, Vite proxies `/api` to the backend, so no CORS setup is needed. To point the built frontend at a different API, set `VITE_API_URL`.

### 5. Run the tests

```bash
npm test                 # backend + frontend
npm run test:report      # both suites with coverage, written to docs/TEST_REPORT.md
```

---

## API reference

All endpoints except `/api/auth/*` and `/api/health` need `Authorization: Bearer <token>`.
Errors always look like `{ "error": "Human readable message", "details"?: [{ "field", "message" }] }`.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Query: `q`, `name`, `venue`, `category`, `from`, `to` (date or ISO date-time), `minPrice`, `maxPrice`, `includePast` |
| GET | `/api/events/:id` | user | One event |
| POST | `/api/events` | admin | Create: `{ code, name, description?, venue, category, startsAt, price, seatsAvailable }` |
| PUT | `/api/events/:id` | admin | Update any subset of the fields above |
| DELETE | `/api/events/:id` | admin | `204`; also removes the event's bookings |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` → `201` booking |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` → updated event |
| GET | `/api/bookings/me` | user | Caller's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | Cancels and returns the tickets to the event |

Categories: `concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`, `other`.

<details>
<summary>Example booking response</summary>

```json
{
  "id": 7,
  "userId": 3,
  "eventId": 4,
  "tickets": 2,
  "unitPrice": 42.5,
  "totalPrice": 85,
  "status": "confirmed",
  "bookedAt": "2026-12-13T09:21:04.000Z",
  "cancelledAt": null,
  "cancellable": true,
  "event": { "id": 4, "code": "HAMLET-REP", "name": "Hamlet", "venue": "Royal Playhouse", "category": "theatre", "startsAt": "2026-12-16T12:30:00.000Z" }
}
```
</details>

| Status | Meaning |
|---|---|
| 400 | Validation failed or a business rule was broken (bad ticket count, too few seats, event already started) |
| 401 | Missing, invalid or expired token; wrong credentials |
| 403 | Not an admin, or cancelling someone else's booking |
| 404 | Unknown event, booking or route |
| 409 | Duplicate event code, duplicate email, booking already cancelled |

---

## Business rules and how they are enforced

| Rule | Implementation |
|---|---|
| **Unique event code** | `UNIQUE COLLATE NOCASE` column, plus a service check that returns a clear 409 (`An event with code "X" already exists`) on create *and* update. Codes are stored upper-case |
| **Ticket count** is a whole number ≥ 1 and ≤ seats | zod schema (`int`, `min(1)`, strings rejected) followed by an **atomic** `UPDATE … SET seats = seats - n WHERE seats >= n`. If the update changes no row, the request is rejected and seats stay untouched |
| **No past events** | `startsAt <= now` → 400. Time comes from an injected `Clock`, so the rule is unit-testable |
| **Booking record** | `user_id`, `event_id`, `tickets`, `unit_price_cents`, `total_price_cents`, `status`, `booked_at`, `cancelled_at`. The price is **copied at booking time**, so later price changes never alter what was paid |
| **Cancellation** | Owner only (admins included: 403), only before the event starts, only once (409). Marking cancelled and returning seats happen in **one transaction** |
| **Money** | Stored as integer cents to avoid floating-point drift (`0.1 × 3 = 0.3`, not `0.30000000000000004`) |

---

## Architecture

```
backend/src
├── app.ts                  # composition root: wires repositories → services → routes
├── server.ts / config.ts   # process entry and env config
├── db/database.ts          # SQLite connection + versioned migrations (PRAGMA user_version)
├── domain/                 # types, errors (each knows its HTTP status), money helpers
├── repositories/           # SQL only: User/Event/BookingRepository
├── services/               # business rules: Auth/Event/BookingService, TokenService, Clock
└── http/                   # routes, zod validation, auth + error middleware

frontend/src
├── api/                    # typed fetch client + API types
├── context/AuthContext.tsx # session state, persisted, synced with the client
├── components/             # EventCard, BookingDialog, EventFilters, EventForm, …
├── pages/                  # Login, Register, Events (dashboard + admin), My Bookings
└── lib/events.ts           # formatting + the same availability rule as the server
```

Design choices worth calling out:
- **Single responsibility and dependency inversion**: routes only translate HTTP. Services hold the rules and depend on repository classes, a `Clock` and a `Transaction` function, all injected in `createApp`. Tests swap in an in-memory database and a `FixedClock`.
- **One error path**: services throw `ValidationError`, `ConflictError` and so on; a single middleware turns them into JSON. Unknown errors become a generic 500, so internals never leak.
- **Security**: bcrypt password hashes, identical messages for wrong password and unknown email (no account enumeration), role taken only from the signed token, parameterised SQL only (LIKE wildcards escaped), and the server refuses to start in production without `JWT_SECRET`.

---

## Testing and TDD

- **146 tests** in total: **107 backend** and **39 frontend**. Backend line coverage is **100%** and frontend about **84%**. See the full [test report](docs/TEST_REPORT.md).
- Backend tests run the real Express app against a fresh SQLite database per test through Supertest, plus unit tests for hard-to-reach paths (a simulated race between two bookings, rollback when an insert fails, cent-exact totals, on-disk persistence and migrations).
- The commit history follows **red → green → refactor**: each feature starts with a `test(...): … (red)` commit, followed by `feat(...): … (green)`, then `refactor:` commits. Run `git log --oneline` to see it.
- A test written after the features existed still caught a real bug: when a reservation lost a race, the error reported the stale seat count. It was fixed in its own red/green pair.

---

## Screenshots

| | |
|---|---|
| **Login**<br>![Login](docs/screenshots/01-login.jpg) | **Events dashboard**<br>![Dashboard](docs/screenshots/02-events-dashboard.jpg) |
| **Search: concerts ≤ $50**<br>![Search](docs/screenshots/03-search-filters.jpg) | **Booking dialog**<br>![Booking](docs/screenshots/04-booking-dialog.jpg) |
| **My bookings (with a cancelled one)**<br>![My bookings](docs/screenshots/05-my-bookings.jpg) | **Admin dashboard**<br>![Admin](docs/screenshots/06-admin-dashboard.jpg) |
| **Duplicate event code rejected**<br>![Duplicate code](docs/screenshots/07-admin-duplicate-code.jpg) | **Admin: add seats**<br>![Add seats](docs/screenshots/08-admin-add-seats.jpg) |
| **Mobile**<br>![Mobile](docs/screenshots/09-mobile.jpg) | |

---

## My AI Usage

> I used Claude Code (Claude Opus 5.5) as my main AI assistant throughout this project. I gave it the assessment brief and worked with it step by step: it proposed the stack and architecture, wrote failing tests first, then the code to pass them, which is why the commit history shows a red → green → refactor pattern. I reviewed each step, ran the app myself, and asked for changes such as switching the UI to a single-colour theme. AI made me much faster at boilerplate, test cases and styling, but it didn't replace checking its work: the tests caught two bugs in its own code, a stale seat count in an error message and a test-setup mistake. My takeaway is that AI works best when strict tests keep it honest and I stay responsible for understanding and verifying every change.

### Tools used
- **Claude Code** (Anthropic, model Claude Opus 5.5) in the Claude desktop app. This was the only AI tool used on this project.

### How I used it
- **Reading the brief and planning**: I gave Claude the assessment PDF and asked it to build the project from scratch with me, explaining each step. It proposed the stack (Express + SQLite + React/Tailwind) and the layered backend design, and I followed along.
- **Test-first implementation**: for each feature (auth, events CRUD, search, bookings/cancellation, frontend), Claude wrote the failing tests first, ran them to show they failed (red), committed, then wrote the implementation until they passed (green), and refactored afterwards. Every commit made with AI help carries a `Co-authored-by` trailer.
- **Debugging**: two issues came up and were investigated rather than patched over:
  1. A race-condition unit test showed the "only N seats left" message used a stale count. The service now re-reads the event before answering.
  2. A frontend test failed even though the component behaved correctly. The cause was `beforeEach(() => mock.mockReset())`: an arrow with no braces *returns* the mock, and Vitest runs a function returned from `beforeEach` as a teardown hook. The fix was a block body.
- **Manual verification**: Claude ran both servers, used the app in a browser (register, book, cancel, admin create, duplicate-code error, add seats, mobile view) and captured the screenshots in this README. It also called the API directly with `curl` to check each error case against the real database.
- **Documentation**: drafting this README and the test-report script.

### Reflection
*(Replace with your own view. Some prompts:)*
- Where did AI speed you up most (boilerplate, test cases, Tailwind styling)? Where did you need to slow it down and check its work?
- The two bugs above came from the AI's own code and tests. What does that say about reviewing AI output instead of trusting it?
- Which design decisions do you agree with, and which would you change (cascade delete, PUT accepting partial updates, `window.confirm` for cancellations)?

### Chat history
The complete, unedited AI session is in the [`prompts/`](prompts/) folder, exported directly from the tool.
