import { readFileSync } from "node:fs";
const data = JSON.parse(readFileSync("tmp/gsc-validate-audit.json", "utf8"));
const aliases = data.rows.filter((r) => {
  if (r.issues?.length) return false;
  if (!(r.firstStatus >= 300 && r.firstStatus < 400)) return false;
  const src = r.url.replace("https://www.ladhaquest.com", "");
  const dest = (r.finalUrl || "").replace("https://www.ladhaquest.com", "");
  if (src.startsWith("/dish/") && dest === src.replace("/dish/", "/recipe/")) return false;
  return true;
});
console.log("alias-like redirects", aliases.length);
for (const row of aliases) {
  console.log(`${row.url} -> ${row.finalUrl} (${row.name})`);
}
