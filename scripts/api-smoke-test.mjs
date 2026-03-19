const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";

function url(path) {
  return new URL(path, baseUrl).toString();
}

async function request(name, init) {
  const started = Date.now();
  try {
    const res = await fetch(init.url, init);
    const ms = Date.now() - started;
    const text = await res.text();
    let body = text;
    try {
      body = JSON.parse(text);
    } catch {
      // keep text
    }
    return { name, ok: true, status: res.status, ms, body };
  } catch (err) {
    const ms = Date.now() - started;
    return { name, ok: false, status: 0, ms, error: String(err) };
  }
}

function isServerError(r) {
  // We treat 503 as "dependency (DB) down" rather than app logic exploding.
  // The goal is to catch true 500-class bugs (uncaught errors).
  return r.ok && r.status >= 500 && r.status !== 503;
}

function summarize(r) {
  if (!r.ok) return `${r.name}: NETWORK_ERROR (${r.ms}ms) ${r.error}`;
  return `${r.name}: ${r.status} (${r.ms}ms)`;
}

const json = (obj) => ({
  headers: { "content-type": "application/json" },
  body: JSON.stringify(obj),
});

const xUser1 = { headers: { "x-user-id": "1" } };

const tests = [
  // Auth
  { name: "POST /api/auth/login invalid body", method: "POST", url: url("/api/auth/login"), ...json({}) },
  { name: "POST /api/auth/login wrong creds", method: "POST", url: url("/api/auth/login"), ...json({ email: "nope@example.com", password: "bad" }) },
  { name: "POST /api/auth/signup invalid body", method: "POST", url: url("/api/auth/signup"), ...json({}) },
  { name: "GET /api/auth/me no token", method: "GET", url: url("/api/auth/me") },

  // Categories
  { name: "GET /api/categories", method: "GET", url: url("/api/categories") },
  { name: "GET /api/categories invalid id", method: "GET", url: url("/api/categories/abc") },

  // Expenses
  { name: "GET /api/expenses", method: "GET", url: url("/api/expenses") },
  { name: "GET /api/expenses invalid id", method: "GET", url: url("/api/expenses/abc") },

  // Incomes
  { name: "GET /api/incomes", method: "GET", url: url("/api/incomes") },
  { name: "GET /api/incomes invalid id", method: "GET", url: url("/api/incomes/abc") },

  // Peoples (requires user id)
  { name: "GET /api/peoples missing user", method: "GET", url: url("/api/peoples") },
  { name: "GET /api/peoples x-user-id=1", method: "GET", url: url("/api/peoples"), ...xUser1 },
  { name: "GET /api/peoples invalid id", method: "GET", url: url("/api/peoples/abc") },

  // Projects
  { name: "GET /api/projects", method: "GET", url: url("/api/projects") },
  { name: "GET /api/projects invalid id", method: "GET", url: url("/api/projects/abc") },

  // Users
  { name: "GET /api/users", method: "GET", url: url("/api/users") },
];

const results = [];
for (const t of tests) {
  results.push(await request(t.name, t));
}

const serverErrors = results.filter(isServerError);
const networkErrors = results.filter((r) => !r.ok);

for (const r of results) {
  console.log(summarize(r));
  if (isServerError(r)) {
    console.log("  body:", typeof r.body === "string" ? r.body.slice(0, 500) : JSON.stringify(r.body).slice(0, 500));
  }
}

if (networkErrors.length) {
  console.error(`\nNetwork errors: ${networkErrors.length}`);
  process.exit(2);
}

if (serverErrors.length) {
  console.error(`\n500s: ${serverErrors.length}`);
  process.exit(1);
}

console.log("\nOK: no 500 responses in smoke tests");

