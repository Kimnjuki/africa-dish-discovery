import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
const all = JSON.parse(readFileSync("tmp/commons.json", "utf8"));
const PICK = {
  baklawa: /./, "berkoukes-m-hammer": /^(Berkoukes|عيش|Barkoukech)/, bourek: /./, bsissa: /^(Bsissa 0[2345678]|Bsissa 1[012]|Bssissa|بسيسة|Tunisian wheat|Bsissa ب)/,
  "casse-croute-tunisien": /Thon|thon/, "chebakia-algerienne": /^(Griwech|Griouech)/, doubara: /^Dobara/, ghribia: /^Ghribia/,
  harissa: /^(Harissa 053|Harissa Sauce|Harissa, Tun|هريسة|Home made|Harissa in a jar\.)/, harqma: /^Hargma/, kamounia: /./, karantika: /karantika|Krantika/i, mafrum: /./,
  "makroud-el-assel": /^(Makroud\.|Makroud alg|Makroudh - )/, "makroud-el-louse": /./, makroudh: /tunisienne 0[127]|tunisienne 1[01]/, malsouka: /malsou|brick|warka|brik/i,
  marqa: /marqa|marka|algeri|goumghar|annaba/i, "mechoui-mraoued": /^(Mechoui\.|Mechoui-01|Marieye|Mechwi|لحم|Mechoui,|Méchoui de m)/, mhadjeb: /./, mloukhia: /^(Mloukhia|ملوخية( تون|\.))/,
  msemmen: /^(Msemmen|Messemen|Smen)/, osbane: /عصبان|Osban/, "shorba-baida": /^Chorba(\.| in T| zaara| cooked| tun)/, "t-fina": /^(Chamin|Cholent with|فتة|Chol 001)/,
  "tajine-lham": /^(Tajine|Tadjine)/, "tajine-mtewem": /./, zrir: /^Zrir B/,
};
mkdirSync("tmp/cand", { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0; const rows = [];
for (const [slug, re] of Object.entries(PICK)) {
  const list = (all[slug] || []).filter((x) => re.test(x.title)).slice(0, 12);
  for (const x of list) {
    x.id = ++n; const f = `tmp/cand/${n}.jpg`;
    const src = x.thumb.replace(/\/1280px-/, "/330px-");
    for (let i = 0; i < 4; i++) {
      const r = await fetch(src, { headers: { "User-Agent": "LadhaQuestImageCheck/1.0 (https://www.ladhaquest.com)" } });
      if (r.ok) { writeFileSync(f, Buffer.from(await r.arrayBuffer())); break; }
      if (r.status !== 429 && i) { console.log("fail", r.status, x.title); break; }
      await sleep(4000 * (i + 1));
    }
    await sleep(250);
    rows.push({ slug, ...x });
  }
}
writeFileSync("tmp/cand.json", JSON.stringify(rows, null, 1));
writeFileSync("tmp/cand/index.html", `<body style="margin:0;font:12px sans-serif;display:grid;grid-template-columns:repeat(11,1fr);gap:3px">${rows.map((x) => `<div style="overflow:hidden"><img style="width:100%;height:105px;object-fit:cover" src="${x.id}.jpg"><b>${x.id}</b> ${x.slug.slice(0, 13)}</div>`).join("")}`);
console.log(rows.length, "candidates;", rows.filter((x) => !existsSync(`tmp/cand/${x.id}.jpg`)).length, "missing");
for (const x of rows) console.log(x.id, x.slug, "|", x.title, "|", x.w + "x" + x.h, x.license, "|", x.artist.slice(0, 40));
