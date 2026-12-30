import fs from "node:fs";
import path from "node:path";
import { redirects } from "../scripts/lib-seo-worklist.mjs";
const R = redirects();
const app = fs.readFileSync("src/App.tsx", "utf8");
const routes = [...app.matchAll(/path="(\/[^"]*)"/g)].map((m) => m[1]);
const shell = (p) => { try { p = decodeURIComponent(p); } catch {} return fs.existsSync("public" + p + "/index.html") || (fs.existsSync("public" + p) && fs.statSync("public" + p).isFile()); };
const served = (p) => p === "/" || R.has(p) || shell(p) || routes.includes(p) || /^\/(creators|shared-meal-plan)\/[^/]+$/.test(p);
const skip = (p) => /^\/(recipe|dish|story|blog|academy|collections)\//.test(p);
const bad = {};
for (const [f, t] of R) { const p = t.replace("https://www.ladhaquest.com", "").replace(/[?#].*/, ""); if (!skip(p) && !served(p)) (bad[p] ||= []).push(f); }
console.log("redirect targets", Object.entries(bad).map(([k, v]) => `${k} <- ${v.length} ${v[0]}`));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const links = {};
for (const f of walk("public").filter((f) => f.endsWith(".html"))) for (const m of fs.readFileSync(f, "utf8").matchAll(/href="(?:https:\/\/www\.ladhaquest\.com)?(\/[^"#?]*)/g)) { const p = m[1]; if (!p.startsWith("/assets") && !skip(p) && !served(p)) (links[p] ||= []).push(f); }
console.log("shell links", Object.entries(links).map(([k, v]) => `${k} <- ${v.length} ${v[0]}`));
const src = {};
for (const f of walk("src").filter((f) => /\.(tsx?|mjs)$/.test(f) && !/Redirect|Aliases/.test(f))) for (const m of fs.readFileSync(f, "utf8").matchAll(/(?:to|href|path|navigate\()\s*[=:(]?\s*\{?["'`](\/[a-z][^"'`?#]*)/g)) { const p = m[1]; if (!skip(p) && !served(p)) (src[p] ||= []).push(f); }
console.log("src links", Object.entries(src).map(([k, v]) => `${k} <- ${v[0]}`));
