import { readFileSync } from "node:fs";
export async function validate(html) {
  const r = await fetch("https://validator.schema.org/validate", { method: "POST", body: new URLSearchParams({ html }) });
  const t = await r.text();
  if (!r.ok) throw new Error("validator " + r.status);
  const j = JSON.parse(t.replace(/^\)\]\}'/, ""));
  const errs = [];
  const walk = (o) => { if (!o || typeof o !== "object") return; if (Array.isArray(o)) return o.forEach(walk); for (const e of o.errors || []) errs.push(`${o.pred || o.type || ""} ${e.ownerSet?.[0]?.pred || ""} ${e.errorType} ${(e.args || []).join(" ")}`.trim()); Object.values(o).forEach((v) => v !== o.errors && walk(v)); };
  walk(j);
  return { errors: j.totalNumErrors, warnings: j.totalNumWarnings, types: (j.tripleGroups || []).map((g) => `${g.type}x${g.nodes?.length}`), errs: [...new Set(errs)] };
}
if (process.argv[1].endsWith("validate.mjs")) for (const p of process.argv.slice(2)) {
  console.log(p, JSON.stringify(await validate(readFileSync(`public${p}/index.html`, "utf8"))));
  await new Promise((r) => setTimeout(r, 1500));
}
