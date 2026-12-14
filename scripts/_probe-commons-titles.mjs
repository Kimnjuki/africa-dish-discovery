/** Resolve Commons File: titles and list a few category members. */
const UA = "LadhaQuestCommonsProbe/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const titles = process.argv.slice(2).filter((a) => !a.startsWith("--cat="));
const cats = process.argv
  .slice(2)
  .filter((a) => a.startsWith("--cat="))
  .map((a) => a.slice(6));

async function resolveTitles(list) {
  if (!list.length) return;
  for (let i = 0; i < list.length; i += 20) {
    const batch = list.slice(i, i + 20);
    const api =
      "https://commons.wikimedia.org/w/api.php?" +
      new URLSearchParams({
        action: "query",
        format: "json",
        titles: batch.join("|"),
        prop: "imageinfo",
        iiprop: "url|size|mime|extmetadata",
        iiurlwidth: "400",
      });
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    const data = await res.json();
    for (const p of Object.values(data.query?.pages || {})) {
      if (p.missing != null) {
        console.log(`MISSING\t${p.title}`);
        continue;
      }
      const info = p.imageinfo?.[0];
      const meta = info?.extmetadata || {};
      const desc = String(meta.ImageDescription?.value || "")
        .replace(/<[^>]+>/g, "")
        .slice(0, 120);
      console.log(
        `OK\t${p.title}\t${info?.width}x${info?.height}\t${info?.size}\t${desc}`
      );
    }
    await sleep(400);
  }
}

async function listCat(cat) {
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      list: "categorymembers",
      cmtitle: cat.startsWith("Category:") ? cat : `Category:${cat}`,
      cmtype: "file",
      cmlimit: "30",
    });
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const data = await res.json();
  console.log(`\n== ${cat} ==`);
  for (const m of data.query?.categorymembers || []) console.log(m.title);
  await sleep(400);
}

await resolveTitles(titles);
for (const c of cats) await listCat(c);
