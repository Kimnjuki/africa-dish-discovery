import "./pg/db.mjs";
import { writeFileSync } from "node:fs";
const k = process.env.BING_WEBMASTER_API_KEY;
for (const site of ["https://www.ladhaquest.com/", "https://ladhaquest.com/"]) {
  try {
    const r = await fetch(`https://ssl.bing.com/webmaster/api.svc/json/GetPageStats?siteUrl=${encodeURIComponent(site)}&apikey=${k}`);
    const t = await r.text();
    console.log(site, r.status, t.slice(0, 200).replaceAll(k, "***"));
    if (r.ok) { const d = JSON.parse(t).d || []; if (d.length) { writeFileSync("tmp/seo-bing.json", JSON.stringify(d)); console.log(d.length, d.reduce((a, x) => a + x.Clicks, 0)); break; } }
  } catch (e) { console.log("err", e.message); }
}
