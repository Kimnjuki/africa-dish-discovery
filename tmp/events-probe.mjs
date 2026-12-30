// Read-only, aggregate only: does the events table hold recipe page views? Prints key names and counts, no user data.
import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" };
const r = await fetch(`${url}/rest/v1/events?select=*&limit=1000`, { headers });
console.log("events", r.status, r.headers.get("content-range"));
if (r.ok) {
  const rows = await r.json();
  if (rows[0]) console.log("columns", Object.keys(rows[0]).join(", "));
  const typeCol = rows[0] && ["event_name", "name", "event_type", "type", "event"].find((c) => c in rows[0]);
  const counts = {};
  for (const row of rows) counts[row[typeCol]] = (counts[row[typeCol]] || 0) + 1;
  console.log("types", counts);
  const jsonCol = rows[0] && Object.keys(rows[0]).find((c) => rows[0][c] && typeof rows[0][c] === "object");
  if (jsonCol) console.log("payload keys", [...new Set(rows.flatMap((x) => Object.keys(x[jsonCol] || {})))].join(", "));
} else console.log((await r.text()).slice(0, 300));
