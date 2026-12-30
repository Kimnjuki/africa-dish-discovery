import { readFileSync } from "node:fs";
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const api = String(env.SUPABASE_URL).replace(/\/$/, "");
const key = String(env.SUPABASE_SECRET_KEY);
const headers = { apikey: key, Authorization: `Bearer ${key}` };
for (const q of ["chutney", "ratatouille", "harissa", "date", "algeria", "kissar", "lotoko", "palm wine", "amazi", "eembe", "malamba"]) {
  const res = await fetch(
    `${api}/rest/v1/recipes?select=slug,name,country,status,noindex&status=eq.published&noindex=eq.false&or=(name.ilike.*${encodeURIComponent(q)}*,slug.ilike.*${encodeURIComponent(q)}*)&limit=15`,
    { headers }
  );
  console.log(q, await res.text());
}
