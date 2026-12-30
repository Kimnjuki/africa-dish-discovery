const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const qs = new URLSearchParams({
  action: "query",
  format: "json",
  formatversion: "2",
  generator: "search",
  gsrnamespace: "6",
  gsrlimit: "5",
  gsrsearch: "kuku paka filetype:bitmap",
  prop: "imageinfo",
  iiprop: "url|mime",
  origin: "*",
});
const res = await fetch(`https://commons.wikimedia.org/w/api.php?${qs}`, {
  headers: { "User-Agent": UA, "Api-User-Agent": UA },
});
const text = await res.text();
console.log(JSON.stringify({ status: res.status, body: text.slice(0, 1500) }, null, 2));
