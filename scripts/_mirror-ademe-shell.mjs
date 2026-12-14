import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const from = join("public", "recipe", "ad-m-soup-togo");
const to = join("public", "recipe", "ademe-soup-togo");
if (!existsSync(join(from, "index.html"))) {
  console.error("missing source shell", from);
  process.exit(1);
}
mkdirSync(to, { recursive: true });
cpSync(from, to, { recursive: true });
let html = readFileSync(join(to, "index.html"), "utf8");
html = html
  .replaceAll("ad-m-soup-togo", "ademe-soup-togo")
  .replaceAll(
    "Jute leaf (molokhia) soup — Togo's draw soup eaten with akpan or rice.",
    "How to make Togolese adémè soup (ademe déssi / crincrin): slimy jute-leaf sauce with smoked fish, crab, and palm oil."
  )
  .replaceAll(
    "Adémè Soup Recipe — Togo | LadhaQuest",
    "Ademe Soup Recipe — Togolese Jute Leaves"
  );
writeFileSync(join(to, "index.html"), html);
console.log("wrote", to);
