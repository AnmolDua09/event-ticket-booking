import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { openDatabase } from "./db/database.js";
import { SystemClock } from "./services/clock.js";
import { ensureAdminUser } from "./services/adminSeeder.js";

try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the real environment and defaults.
}

const config = loadConfig();
const db = openDatabase(config.databaseFile);
ensureAdminUser(db, config.admin);

const app = createApp({
  db,
  clock: new SystemClock(),
  jwtSecret: config.jwtSecret,
  jwtExpiresIn: config.jwtExpiresIn,
  corsOrigin: config.corsOrigin,
});

app.listen(config.port, () => {
  console.log(`Event booking API listening on http://localhost:${config.port}`);
  console.log(`Admin login: ${config.admin.email}`);
});
