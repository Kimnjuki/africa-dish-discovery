const headers = { Host: "www.ladhaquest.com" };
const urls = [
  "/recipes/index.html",
  "/recipes",
  "/recipes/",
  "/recipes/garri-nigeria",
  "/blog/index.html",
];

for (const path of urls) {
  const res = await fetch(`http://127.0.0.1:18080${path}`, { headers, redirect: "manual" });
  const text = await res.text();
  const h1 = (text.match(/<h1[^>]*>([^<]*)<\/h1>/i) || [])[1] || "";
  console.log(
    JSON.stringify({
      path,
      status: res.status,
      loc: res.headers.get("location") || "",
      h1,
    })
  );
}
