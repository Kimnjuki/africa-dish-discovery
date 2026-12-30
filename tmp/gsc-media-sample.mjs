import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync("tmp/gsc-validate-audit.json", "utf8"));
const ok = data.rows.filter((r) => !r.issues?.length);
const media = ok.filter((r) => String(r.image).includes("/media/"));
const sb = media.find((r) => r.image.includes("/media/sb/"));
const wm = media.find((r) => r.image.includes("/media/wm/"));
const og = media.find((r) => r.image.includes("/og-image.jpg"));
console.log(JSON.stringify({
  mediaCount: media.length,
  sb: sb && { url: sb.url, image: sb.image },
  wm: wm && { url: wm.url, image: wm.image },
  og: og && { url: og.url, image: og.image },
}, null, 2));

const ua = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
for (const row of [sb, wm, og].filter(Boolean)) {
  const res = await fetch(row.image, { headers: { "User-Agent": ua }, redirect: "follow" });
  console.log(JSON.stringify({
    image: row.image,
    status: res.status,
    type: res.headers.get("content-type"),
    robots: res.headers.get("x-robots-tag"),
    cache: res.headers.get("cache-control"),
  }));
}
