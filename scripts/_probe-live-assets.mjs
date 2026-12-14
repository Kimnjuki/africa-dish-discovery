const urls = [
  "https://www.ladhaquest.com/recipe/daraba-car",
  "https://www.ladhaquest.com/",
  "https://www.ladhaquest.com/assets/index-DH_VAsXm.js",
];
for (const u of urls) {
  const r = await fetch(u, { redirect: "manual" });
  const ct = r.headers.get("content-type") || "";
  let extra = "";
  if (ct.includes("html")) {
    const html = await r.text();
    const js = [...html.matchAll(/src="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
    const css = [...html.matchAll(/href="(\/assets\/[^"]+\.css)"/g)].map((m) => m[1]);
    const og = (html.match(/property="og:image"\s+content="([^"]+)"/) || [])[1];
    extra = JSON.stringify({ js, css, og });
  }
  console.log(r.status, u, extra);
}
