import { readFileSync, writeFileSync } from "node:fs";

const site = "https://www.ladhaquest.com";
const src = readFileSync("src/lib/recipeSeoOverrides.mjs", "utf8");
const section = src.slice(src.indexOf("// --- Bing Webmaster Dec 27"));
const overrideSlugs = [...section.matchAll(/^\s{2}"?([a-z0-9-]+)"?\s*:\s*\{/gm)].map((m) => m[1]);

const extra = [
  // earlier overrides touched this session
  "kaak-warka", "kajaik-sudani-sudan", "ingoho-luhya-chicken-kenya", "fufu-drc", "pilau", "sukuma-wiki-kenya", "koshari",
  "sambos-madagascar", "ifisashi-zambia", "firfir-ethiopia", "chakery-senegal",
  // DB content fixes + enrichment
  "boo-stew-uganda", "shiro-wat-ethiopia", "areesh-cheese-with-nigella", "tsebhi-derho-eritrea", "chakchouka-algeria",
  "sambusa", "sayadeya-rice", "lumanda-zambia", "alicha-eritrea", "feseekh-egypt", "katapa-zambia",
  "to-burkina-faso", "zaalouk-morocco", "nyembwe-chicken-gabon", "emahewu-eswatini", "mahshi-cromb-cairo-egypt",
  // retired / 404 URLs → now 301
  "t-burkina-faso", "moroccan-roasted-chickpea-and-eggplant-salad", "sambusa-so", "dorho-tsebhi-eritrea",
  "nyembwe-gabonais-palm-chicken", "ifisashi-zambian-greens-peanut", "emahewu-emaswati-eswatini",
  "shiro-wot-ethiopia", "sukuma-wiki-ke", "mahshi-kromb",
];
const urls = [
  ...new Set([
    ...[...overrideSlugs, ...extra].map((s) => `${site}/recipe/${s}`),
    `${site}/country/sudan`,
    `${site}/country/ethiopia`,
    `${site}/llms.txt`,
    `${site}/sitemap.xml`,
  ]),
];
writeFileSync("output/bing-dec27-indexnow.txt", `${urls.join("\n")}\n`);
console.log(`${urls.length} URLs (${overrideSlugs.length} from Dec 27 override section)`);
