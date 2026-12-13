# Test Report

Generated 2026-12-13T09:23:39.905Z with `npm run test:report` (Vitest + V8 coverage).

## Backend (Express API, Vitest + Supertest) ✅

- Test Files  8 passed (8)
- Tests  107 passed (107)

### Coverage

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   99.67 |    98.38 |     100 |     100 |                   
 ...ttp/middleware |   95.83 |    93.75 |     100 |     100 |                   
  auth.ts          |    92.3 |       90 |     100 |     100 | 35                
 src/services      |     100 |     97.5 |     100 |     100 |                   
  ...ingService.ts |     100 |       95 |     100 |     100 | 29                
-------------------|---------|----------|---------|---------|-------------------
```

### Test cases

```
 ✓ tests/bookingService.test.ts > BookingService > refuses to oversell when seats were taken between reading and reserving
 ✓ tests/bookingService.test.ts > BookingService > rolls back the seat reservation when saving the booking fails
 ✓ tests/bookingService.test.ts > BookingService > computes the total from integer cents without floating-point drift
 ✓ tests/bookingService.test.ts > SystemClock > returns the current time
 ✓ tests/config.test.ts > loadConfig > uses safe local defaults
 ✓ tests/config.test.ts > loadConfig > reads values from the environment
 ✓ tests/config.test.ts > loadConfig > refuses to start in production without a JWT secret
 ✓ tests/database.test.ts > SQLite database file > creates the file (and its folder), persists data and re-opens without re-running migrations
 ✓ tests/database.test.ts > SQLite database file > seeds the admin only once
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/register > creates a regular user and returns a token without exposing the password
 ✓ tests/app.test.ts > HTTP plumbing > reports health without authentication
 ✓ tests/app.test.ts > HTTP plumbing > returns a JSON 404 for unknown routes
 ✓ tests/events.test.ts > Events API > authentication > rejects requests without a token with 401
 ✓ tests/search.test.ts > GET /api/events/search > requires authentication
 ✓ tests/app.test.ts > HTTP plumbing > returns 400 for malformed JSON
 ✓ tests/app.test.ts > HTTP plumbing > hides internal details of unexpected errors behind a generic 500
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/register > normalises the email to lower case
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > books tickets, records the booking and decreases seats available
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/register > rejects a duplicate email with 409
 ✓ tests/events.test.ts > Events API > authentication > rejects a tampered token with 401
 ✓ tests/search.test.ts > GET /api/events/search > returns all upcoming events, soonest first, when no filter is given
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/register > never lets a client register itself as an admin
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/register > rejects missing name with 400 and a clear message
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > allows booking exactly the remaining seats, leaving the event sold out
 ✓ tests/events.test.ts > Events API > authentication > rejects a non-bearer authorization header with 401
 ✓ tests/search.test.ts > GET /api/events/search > matches the name partially and case-insensitively
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/register > rejects invalid email with 400 and a clear message
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/register > rejects short password with 400 and a clear message
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/register > rejects empty body with 400 and a clear message
 ✓ tests/events.test.ts > Events API > POST /api/events > lets an admin create an event with every required field
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects zero tickets with 400 and leaves seats unchanged
 ✓ tests/search.test.ts > GET /api/events/search > matches the venue partially
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/login > returns a token for valid credentials
 ✓ tests/events.test.ts > Events API > POST /api/events > stores event codes in upper case
 ✓ tests/search.test.ts > GET /api/events/search > filters by category
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects negative tickets with 400 and leaves seats unchanged
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/login > rejects a wrong password with 401
 ✓ tests/events.test.ts > Events API > POST /api/events > forbids regular users with 403
 ✓ tests/search.test.ts > GET /api/events/search > filters by an inclusive date range
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/login > gives the same answer for an unknown email, so accounts cannot be enumerated
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects fractional tickets with 400 and leaves seats unchanged
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects a duplicate event code (case-insensitive) with 409 and a clear error
 ✓ tests/search.test.ts > GET /api/events/search > accepts plain dates and treats `to` as the end of that day
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/login > lets the seeded admin log in with the admin role
 ✓ tests/auth.test.ts > Auth API > POST /api/auth/login > rejects a malformed login body with 400
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects unknown category with 400
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects tickets as a string with 400 and leaves seats unchanged
 ✓ tests/search.test.ts > GET /api/events/search > filters by an inclusive price range
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects negative price with 400
 ✓ tests/search.test.ts > GET /api/events/search > matches free text `q` against name, venue and code
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects missing tickets with 400 and leaves seats unchanged
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects price with more than two decimals with 400
 ✓ tests/search.test.ts > GET /api/events/search > combines filters with AND
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects more tickets than seats available with a clear error and leaves seats unchanged
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects fractional seats with 400
 ✓ tests/search.test.ts > GET /api/events/search > treats LIKE wildcards in the query as literal characters
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects negative seats with 400
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects booking a sold-out event
 ✓ tests/search.test.ts > GET /api/events/search > excludes events that already started unless includePast=true
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects missing name with 400
 ✓ tests/search.test.ts > GET /api/events/search > rejects an unknown category with 400
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects booking an event that has already started
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects missing venue with 400
 ✓ tests/search.test.ts > GET /api/events/search > rejects an invalid date with 400
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > returns 404 for an unknown event
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects invalid date with 400
 ✓ tests/search.test.ts > GET /api/events/search > rejects a non-numeric price with 400
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects date in the past with 400
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > requires authentication
 ✓ tests/search.test.ts > GET /api/events/search > rejects minPrice greater than maxPrice with 400
 ✓ tests/search.test.ts > GET /api/events/search > rejects from after to with 400
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects code with spaces with 400
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > lets an admin add seats
 ✓ tests/events.test.ts > Events API > GET /api/events > lists only upcoming events, soonest first
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > reopens a sold-out event for booking
 ✓ tests/events.test.ts > Events API > GET /api/events/:id > returns a single event
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > forbids regular users with 403
 ✓ tests/events.test.ts > Events API > GET /api/events/:id > returns 404 for an unknown event
 ✓ tests/events.test.ts > Events API > GET /api/events/:id > returns 400 for a non-numeric id
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects {"seats":0} with 400
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > lets an admin update some fields and keeps the rest
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects {"seats":-5} with 400
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > allows an event to keep its own code
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects {"seats":2.5} with 400
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > rejects changing the code to one another event uses with 409
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > forbids regular users with 403
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects {} with 400
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > returns 404 for an unknown event
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > returns 404 for an unknown event
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > rejects an empty update with 400
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > rejects moving an event into the past with 400
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > lists only the caller's bookings, newest first
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > rejects invalid values with 400
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > keeps the price paid even if the event price changes later
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > lets an admin delete an event
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > marks bookings of started events as not cancellable
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > forbids regular users with 403
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > returns 404 for an unknown event
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > returns an empty list for a user without bookings
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > requires authentication
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > cancels the booking and returns its tickets to the event
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > forbids cancelling someone else's booking, even for an admin
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling the same booking twice and does not return seats again
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling once the event has started
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > returns 404 for an unknown booking
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > requires authentication
 ✓ tests/bookings.test.ts > Bookings > deleting an event that has bookings > removes the event together with its bookings
```

## Frontend (React, Vitest + Testing Library) ✅

- Test Files  9 passed (9)
- Tests  39 passed (39)

### Coverage

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   82.59 |    76.16 |   77.39 |   83.91 |                   
 src               |       0 |        0 |       0 |       0 |                   
  App.tsx          |       0 |        0 |       0 |       0 | 13-18             
 src/api           |    85.1 |       96 |   58.82 |   85.36 |                   
  client.ts        |   84.78 |       96 |   58.82 |      85 | 69-70,74-76,78    
 src/components    |   89.47 |    70.78 |   88.23 |   92.17 |                   
  ...atsDialog.tsx |   83.33 |       50 |      75 |    90.9 | 30                
  ...ingDialog.tsx |     100 |    83.33 |     100 |     100 | 21-40,71          
  EventCard.tsx    |     100 |    81.81 |     100 |     100 | 24-26             
  EventForm.tsx    |     100 |       75 |     100 |     100 | 21-110            
  Navbar.tsx       |       0 |        0 |       0 |       0 | 5-11              
  ...ctedRoute.tsx |       0 |        0 |       0 |       0 | 7-10              
  Toast.tsx        |   78.57 |    66.66 |   55.55 |     100 | 28                
  ui.tsx           |     100 |    81.81 |     100 |     100 | 67-75             
 src/context       |   97.05 |      100 |   91.66 |   96.42 |                   
  AuthContext.tsx  |   97.05 |      100 |   91.66 |   96.42 | 58                
 src/lib           |   78.94 |      100 |   71.42 |   78.57 |                   
  events.ts        |   78.94 |      100 |   71.42 |   78.57 | 30-32             
 src/pages         |   73.01 |    72.83 |    67.5 |      75 |                   
  EventsPage.tsx   |   82.14 |    68.42 |   69.23 |   83.63 | ...,79,99,134-138 
  LoginPage.tsx    |     100 |    83.33 |     100 |     100 | 30                
  ...kingsPage.tsx |   88.88 |    84.84 |   91.66 |    90.9 | 69,79             
  RegisterPage.tsx |       0 |        0 |       0 |       0 | 8-40              
-------------------|---------|----------|---------|---------|-------------------
```

### Test cases

```
 ✓ src/context/AuthContext.test.tsx > AuthContext > restores the session from localStorage
 ✓ src/context/AuthContext.test.tsx > AuthContext > ignores corrupted storage
 ✓ src/context/AuthContext.test.tsx > AuthContext > clears the session on logout
 ✓ src/context/AuthContext.test.tsx > AuthContext > throws a helpful error when used outside the provider
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > shows an empty state when there are no bookings
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > starts at one ticket and shows the total
 ✓ src/components/EventCard.test.tsx > EventCard > shows the event details
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > offers Cancel only on bookings that can still be cancelled
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > cancels a booking after confirmation and updates it in place
 ✓ src/components/EventCard.test.tsx > EventCard > calls onBook when the Book button is clicked
 ✓ src/components/EventCard.test.tsx > EventCard > disables the Book button when the event is sold out
 ✓ src/components/EventCard.test.tsx > EventCard > disables the Book button when the event has already started
 ✓ src/components/EventCard.test.tsx > EventCard > hides admin actions from regular users
 ✓ src/components/EventFilters.test.tsx > EventFilters > submits the entered criteria
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > updates the total as the quantity changes and never goes below 1
 ✓ src/pages/EventsPage.test.tsx > EventsPage > lists upcoming events with Book disabled for sold-out ones
 ✓ src/components/EventCard.test.tsx > EventCard > shows edit, add seats and delete actions to admins
 ✓ src/components/EventFilters.test.tsx > EventFilters > clears all criteria on reset
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > does not allow more tickets than seats available
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > confirms with the chosen number of tickets
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > shows the server's error message when booking fails
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > closes on cancel
 ✓ src/pages/LoginPage.test.tsx > LoginPage > logs in and goes to the events page
 ✓ src/pages/EventsPage.test.tsx > EventsPage > books tickets and refreshes the list
 ✓ src/pages/LoginPage.test.tsx > LoginPage > shows the error when credentials are wrong
 ✓ src/pages/EventsPage.test.tsx > EventsPage > searches with the chosen filters
 ✓ src/pages/EventsPage.test.tsx > EventsPage > lets an admin create an event
 ✓ src/api/client.test.ts > api client > builds query strings from non-empty values only
 ✓ src/api/client.test.ts > api client > sends the bearer token and JSON body
 ✓ src/api/client.test.ts > api client > turns error responses into ApiError with the server message
 ✓ src/api/client.test.ts > api client > calls the unauthorized handler when a signed-in request gets 401
 ✓ src/api/client.test.ts > api client > returns undefined for 204 responses
 ✓ src/api/client.test.ts > api client > reports a friendly error when the server is unreachable
 ✓ src/pages/EventsPage.test.tsx > EventsPage > lets an admin add seats and delete events
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows server-side form errors in the dialog
 ✓ src/lib/events.test.ts > bookingAvailability > allows booking an upcoming event with seats
 ✓ src/lib/events.test.ts > bookingAvailability > blocks a sold-out event
 ✓ src/lib/events.test.ts > bookingAvailability > blocks an event that has started, even if seats remain
 ✓ src/lib/events.test.ts > formatPrice > formats amounts as currency with two decimals
```
