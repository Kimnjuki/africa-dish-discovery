import { readFileSync } from "node:fs";
import { recipeAliasRedirectTarget } from "../src/lib/recipeSlugAliases.mjs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const get = async (p) => (await fetch(`${url}/rest/v1/${p}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json();
const all = [];
for (let o = 0; ; o += 1000) { const r = await get(`recipes?select=slug,name,country,status,noindex,summary&limit=1000&offset=${o}&order=slug`); if (!Array.isArray(r)) { console.log(r); break; } all.push(...r); if (r.length < 1000) break; }
const re = /baklawa|baklava|berkouk|boulou|bourek|chebakia|griw|frik|frick|freekeh|dolma|doubara|gh?riba|ghribia|harqma|hargma|karantika|garantita|calentica|mafr[ou]u?m|m.?hadjeb|mahjouba|makr(ou|oo|u)|marqa|mechoui|ms+em|chorba|shorba|sorba|t.?fina|dafina|tajine|tagine|mtewem|zitoun|assid|zgougou|bambal|bsissa|zammita|casse|fricass|harissa|kam+ou?nia|ma+[aâ]?kouda|malsouka|warqa|brik|m[ou]?l[ou]+k?h|osban|usban|zrir|sellou/i;
for (const r of all.filter((r) => re.test(`${r.slug} ${r.name} ${r.name_local || ""}`))) console.log(`${r.status === "published" ? (r.noindex ? "HIDDEN" : "LIVE  ") : r.status} ${r.slug} | ${r.name} | ${r.country} | ${recipeAliasRedirectTarget(r.slug) || ""} | ${(r.summary || "").slice(0, 110)}`);
const one = (await get("recipes?select=*&slug=eq.harissa"))[0];
console.log(Object.entries(one).filter(([k]) => !["ingredients", "steps"].includes(k)).map(([k, v]) => `${k}=${JSON.stringify(v)?.slice(0, 90)}`).join("\n"));

