/**
 * Runs both test suites with coverage and writes docs/TEST_REPORT.md.
 * Usage: npm run test:report
 */
import { execSync } from "node:child_process";
import fs from "node:fs";

const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");

function run(dir) {
  try {
    return { ok: true, out: strip(execSync("npx vitest run --coverage --reporter=verbose", { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })) };
  } catch (err) {
    return { ok: false, out: strip(`${err.stdout ?? ""}${err.stderr ?? ""}`) };
  }
}

const section = (title, { ok, out }) => {
  const summary = out.split("\n").filter((l) => /^\s*(Test Files|Tests)\s/.test(l)).map((l) => l.trim());
  const coverage = out.split("\n").filter((l) => /\|/.test(l)).join("\n");
  const cases = out.split("\n").filter((l) => /^\s*[✓×↓]/.test(l)).map((l) => l.replace(/\s+\d+ms$/, "").trimEnd()).join("\n");
  return `## ${title} ${ok ? "✅" : "❌"}

${summary.map((s) => `- ${s}`).join("\n")}

### Coverage

\`\`\`
${coverage}
\`\`\`

### Test cases

\`\`\`
${cases}
\`\`\`
`;
};

const backend = run("backend");
const frontend = run("frontend");
const report = `# Test Report

Generated ${new Date().toISOString()} with \`npm run test:report\` (Vitest + V8 coverage).

${section("Backend (Express API, Vitest + Supertest)", backend)}
${section("Frontend (React, Vitest + Testing Library)", frontend)}`;

fs.writeFileSync("docs/TEST_REPORT.md", report);
console.log(report.split("\n").filter((l) => /^- (Test Files|Tests)/.test(l) || /^## /.test(l)).join("\n"));
process.exit(backend.ok && frontend.ok ? 0 : 1);
