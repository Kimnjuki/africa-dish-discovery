import { readFileSync } from "node:fs";
import { recipeAliasRedirectTarget } from "../src/lib/recipeSlugAliases.mjs";
const site = "https://www.ladhaquest.com";
const log = JSON.parse(readFileSync("output/placeholder-recipe-fixes-2026-12-29.json", "utf8"));
const by = (f) => log.changes.filter((c) => f(c.after)).map((c) => c.slug);
const rewrites = by((a) => a.steps), losers = by((a) => a.status === "draft"), hidden = by((a) => a.noindex && !a.status);
const get = async (p, redirect = "manual") => { for (let i = 0; i < 3; i++) try { const r = await fetch(site + p, { redirect, headers: { "Cache-Control": "no-cache" } }); return { s: r.status, loc: r.headers.get("location"), h: await r.text() }; } catch (e) { if (i === 2) return { s: String(e.message), h: "" }; } };
const pool = async (xs, fn, n = 8) => { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) { const k = i++; out[k] = await fn(xs[k]); } })); return out; };
const page = async (slug) => { let r = await get(`/recipe/${slug}`); let hops = 0; while ([301, 308].includes(r.s) && hops++ < 3) r = await get(new URL(r.loc, site).pathname); return { slug, hops, ...r }; };
const robots = (h) => (h.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || "";
const rw = await pool(rewrites, page);
for (const r of rw) { const c = log.changes.find((x) => x.slug === r.slug).after; console.log(r.slug, r.s, "index:", robots(r.h).startsWith("index"), "new method:", r.h.includes(c.steps[0].instruction.slice(0, 40).replace(/'/g, "&#39;")) || r.h.includes(c.steps[0].instruction.slice(0, 40)), "placeholder:", /building flavours slowly|clean pot, bowl/.test(r.h), "time", (r.h.match(/"totalTime":"([^"]+)"/) || [])[1]); }
for (const l of losers) for (const k of ["recipe", "dish"]) { const r = await get(`/${k}/${l}`); const t = r.loc && new URL(r.loc, site).pathname; const f = t ? await get(t) : {}; const want = `/recipe/${recipeAliasRedirectTarget(l)}`; console.log(`/${k}/${l}`, r.s, t, t?.replace(/\/$/, "") === want ? "ok" : "WRONG", "then", f.s); }
const hd = await pool(hidden, page);
console.log("hidden pages:", hd.length, "loading:", hd.filter((r) => r.s === 200).length, "noindex:", hd.filter((r) => /^noindex/.test(robots(r.h))).length, "bad:", hd.filter((r) => r.s !== 200 || !/^noindex/.test(robots(r.h))).map((r) => `${r.slug} ${r.s}`));
const sm = await get("/sitemap-recipes.xml"); const locs = new Set([...sm.h.matchAll(/<loc>[^<]*\/recipe\/([^<]+)<\/loc>/g)].map((m) => m[1])); console.log("sitemap", sm.s, "recipes", locs.size, "hidden/retired in it:", [...hidden, ...losers].filter((s) => locs.has(s)).length);
const urls = readFileSync("output/indexnow-placeholder-2026-12-29.txt", "utf8").trim().split("\n").map((u) => u.trim().split("/recipe/")[1]).filter((s) => !log.changes.some((c) => c.slug === s));
const o = await pool(urls, page); console.log("other changed pages:", o.length, "loading:", o.filter((r) => r.s === 200).length, "indexable:", o.filter((r) => robots(r.h).startsWith("index")).length, "bad:", o.filter((r) => r.s !== 200 || !robots(r.h).startsWith("index")).map((r) => `${r.slug} ${r.s}`));
