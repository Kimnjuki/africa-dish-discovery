import fs from "node:fs";
import path from "node:path";
import https from "node:https";
import http from "node:http";
import { tmpdir } from "node:os";

const appJs = path.join(tmpdir(), "app.js");
const js = fs.readFileSync(appJs, "utf8");

const chunks = [...js.matchAll(/assets\/[A-Za-z0-9_.-]+\.js/g)].map((m) => m[0]);
const uniq = [...new Set(chunks)];
console.log("total chunks", uniq.length);
console.log(
  "pantry-ish:\n" +
    uniq.filter((x) => /pantry|dashboard|offline|auth|require/i.test(x)).join("\n"),
);

const named = [...js.matchAll(/([A-Za-z0-9_-]*[Pp]antry[A-Za-z0-9_-]*-[A-Za-z0-9_-]+\.js)/g)].map(
  (m) => m[1],
);
console.log("named pantry:\n" + [...new Set(named)].join("\n"));

function get(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith("https") ? https : http;
    lib
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return get(new URL(res.headers.location, url).href).then(resolve, reject);
        }
        const chunks = [];
        res.on("data", (d) => chunks.push(d));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      })
      .on("error", reject);
  });
}

const candidates = [...new Set([...uniq.filter((x) => /pantry/i.test(x)), ...named.map((n) => (n.startsWith("assets/") ? n : `assets/${n}`))])];

// Also pull vite preload map style: "Pantry-XXXX.js"
const more = [...js.matchAll(/"([^"]*[Pp]antry[^"]*\.js)"/g)].map((m) => m[1]);
for (const m of more) {
  candidates.push(m.startsWith("assets/") || m.startsWith("/") ? m.replace(/^\//, "") : `assets/${m}`);
}

const uniqueCandidates = [...new Set(candidates)];
console.log("candidates", uniqueCandidates);

for (const c of uniqueCandidates) {
  const url = `https://www.ladhaquest.com/${c.replace(/^\//, "")}`;
  try {
    const body = await get(url);
    const markers = [
      "guest-local",
      "Trying pantry as a guest",
      "guest pantry",
      "Sign in free",
      "Sign in to sync",
    ];
    const hits = markers.filter((m) => body.includes(m));
    console.log(c, "size", body.length, "hits", hits.join("|") || "(none)");
  } catch (e) {
    console.log(c, "ERR", e.message);
  }
}

// Also scan main for route protection leftovers
console.log(
  "main has RequireAuth near pantry?",
  /pantry[\s\S]{0,80}RequireAuth|RequireAuth[\s\S]{0,80}pantry/i.test(js),
);
console.log("main path /pantry element:", /path:"\/pantry"/.test(js) || /"\/pantry"/.test(js));
