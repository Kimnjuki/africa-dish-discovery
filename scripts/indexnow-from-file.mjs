/**
 * Submit a newline URL list to IndexNow.
 *   node scripts/indexnow-from-file.mjs tmp/gsc-dup-african-winners-indexnow.txt
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const listPath = resolve(root, process.argv[2] || "tmp/gsc-dup-african-winners-indexnow.txt");
const publicDir = resolve(root, "public");
const site = "https://www.ladhaquest.com";

const match = readdirSync(publicDir).find((name) => /^[a-f0-9]{32}\.txt$/i.test(name));
if (!match) throw new Error("No IndexNow key in public/");
const key = match.slice(0, -4);
const keyLocation = `${site}/${key}.txt`;
const keyRes = await fetch(keyLocation);
const keyBody = (await keyRes.text()).trim();
if (!keyRes.ok || keyBody !== key) {
  throw new Error(`IndexNow key not live at ${keyLocation}`);
}

const urls = [
  ...new Set(
    readFileSync(listPath, "utf8")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
  ),
];
console.log(`Submitting ${urls.length} URLs`);
for (let i = 0; i < urls.length; i += 100) {
  const batch = urls.slice(i, i + 100);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: "www.ladhaquest.com",
      key,
      keyLocation,
      urlList: batch,
    }),
  });
  const text = await res.text();
  console.log(`batch ${i / 100 + 1}: HTTP ${res.status} ${text.slice(0, 120)}`);
}
