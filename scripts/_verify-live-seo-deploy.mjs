const checks = [
  ["abacha-ng", "https://www.ladhaquest.com/recipe/abacha-ng"],
  ["abacha-winner", "https://www.ladhaquest.com/recipe/abacha-african-salad-nigeria"],
  ["mbatata", "https://www.ladhaquest.com/recipe/mbatata-sweet-potato-cookies-malawi"],
  ["pantry", "https://www.ladhaquest.com/pantry"],
  ["daraba", "https://www.ladhaquest.com/recipe/daraba-car"],
  ["home", "https://www.ladhaquest.com/"],
  ["version", "https://www.ladhaquest.com/version.txt"],
];

for (const [name, u] of checks) {
  const r = await fetch(u, { redirect: "manual" });
  const loc = r.headers.get("location") || "";
  let meta = "";
  if (r.status === 200) {
    const html = await r.text();
    if (name === "version") {
      meta = html.trim();
    } else {
      const title = (html.match(/<title>([^<]*)/) || [])[1];
      const desc = (html.match(/name="description"\s+content="([^"]*)/) || [])[1];
      const js = (html.match(/src="(\/assets\/index-[^"]+)"/) || [])[1];
      const robots = (html.match(/name="robots"\s+content="([^"]+)"/) || [])[1];
      let jsStatus = "";
      if (js) {
        jsStatus = String((await fetch(`https://www.ladhaquest.com${js}`, { method: "HEAD" })).status);
      }
      meta = JSON.stringify({
        title,
        desc: (desc || "").slice(0, 80),
        js,
        jsStatus,
        robots,
      });
    }
  }
  console.log(name, r.status, loc, meta);
}
