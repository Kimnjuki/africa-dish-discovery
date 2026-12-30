import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { validate } from "./validate.mjs";
import { toCsv } from "../scripts/lib-seo-worklist.mjs";
const S = "https://www.ladhaquest.com";
const get = (u, o = {}) => fetch(u, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 (compatible; LadhaQuest-owner-check)" }, signal: AbortSignal.timeout(30000), ...o });
const meta = (h) => ({
  canon: h.match(/<link\s+rel="canonical"\s+href="([^"]*)"/)?.[1] || "",
  robots: h.match(/<meta\s+name="robots"\s+content="([^"]*)"/)?.[1] || "",
  desc: h.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1] || "",
  title: h.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "",
});
const lds = (h) => [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return { "@type": "INVALID" }; } });

// T11
const t11 = ["/recipe/ravitoto-sy-henakisoa-madagascar", "/recipe/zambezi-bream-namibia", "/recipe/zobo-drink-nigeria", "/recipe/sambos-madagascar", "/recipe/puff-puff", "/recipe/torbojee-liberia", "/collections/dishes-with-no-chilli"];
const conf = readFileSync("nginx.conf", "utf8");
const red = new Set([...conf.matchAll(/^\s+(\/\S+?)\s+(?:\/|https:)\S*?;/gm)].map((m) => m[1]));
const links = (h) => [...h.matchAll(/<a [^>]*href="([^"#?]+)/g)].map((m) => m[1].replace(S, "")).filter((a) => red.has(a)).length;
const r11 = [];
for (const p of t11) {
  const r = await get(S + p); const h = await r.text();
  const l = existsSync(`public${p}/index.html`) ? readFileSync(`public${p}/index.html`, "utf8") : "";
  r11.push({ url: p, live_status: r.status, live_location: r.headers.get("location") || "", live_description_length: meta(h).desc.length, repo_description_length: meta(l).desc.length, same_description: meta(h).desc === meta(l).desc, live_links_to_redirects: links(h), repo_links_to_redirects: links(l) });
}
writeFileSync("tmp/t11.csv", toCsv(r11)); console.table(r11);

const t12 = "biltong-south-africa cassava-leaves-uganda chapati gomen-ethiopia luwombo-steamed-uganda matoke-uganda slaai-eswatini sweet-potatoes-uganda abula-nigeria boerewors-south-africa ingoho-luhya-chicken-kenya chin-chin-nigeria".split(" ");
const rows = [];
for (const s of t12) {
  const p = `/recipe/${s}`;
  const r = await get(S + p);
  let h = await r.text(), final = p, fstatus = r.status;
  const loc = r.headers.get("location") || "";
  if (loc) { final = loc.replace(S, ""); const f = await get(S + final); fstatus = f.status; h = await f.text(); }
  const m = meta(h);
  const rec = lds(h).find((o) => o["@type"] === "Recipe") || {};
  const img = [rec.image].flat()[0] || "";
  let ist = "", itype = "", ibytes = "";
  if (img) { try { const ir = await get(img, { redirect: "follow" }); ist = ir.status; itype = ir.headers.get("content-type"); ibytes = (await ir.arrayBuffer()).byteLength; } catch (e) { ist = "error"; } }
  let v = {};
  try { v = await validate(h); } catch (e) { v = { errors: e.message, errs: [] }; }
  const missing = ["name", "image", "author", "datePublished", "description", "prepTime", "cookTime", "totalTime", "keywords", "recipeYield", "recipeCategory", "recipeCuisine", "nutrition", "aggregateRating", "recipeIngredient", "recipeInstructions", "video"].filter((k) => rec[k] == null || rec[k] === "");
  rows.push({ url: p, live_status: r.status, redirect_to: loc ? final : "", final_status: fstatus, self_canonical: m.canon === S + final, robots: m.robots.split(",")[0], x_robots: r.headers.get("x-robots-tag") || "", title_length: m.title.length, description_length: m.desc.length, schema_errors: v.errors, schema_warnings: v.warnings ?? "", schema_issues: (v.errs || []).join("; "), image_status: ist, image_type: itype, image_bytes: ibytes, image: img, ingredients: rec.recipeIngredient?.length, steps: rec.recipeInstructions?.length, absent_fields: missing.join(" "), url_inspection: "not checked: needs owner access" });
  await new Promise((r) => setTimeout(r, 1200));
}
writeFileSync("tmp/t12.csv", toCsv(rows));
for (const r of rows) console.log(JSON.stringify(r));
const v = await get(S + "/version.txt"); console.log(await v.text());
writeFileSync("tmp/live-robots.txt", await (await get(S + "/robots.txt")).text());
