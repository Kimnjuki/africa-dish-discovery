import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const slugs = [
  "date-chutney",
  "harissa-ratatouille",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce",
  "lotoko-drc",
  "hummus-egypt",
  "labne",
  "tahina",
  "ugali-kenya",
  "moul-south-sudan",
  "dumboy-liberia",
  "okpeye-nigeria",
  "kontonmire-cocoyam-fufu-ghana",
  "fruta-pao-assada-sao-tome-and-principe",
  "chapati-with-kidney-bean-stew",
  "swazi-emasi-etinkhobe",
];
for (const slug of slugs) {
  const file = resolve("public/recipe", slug, "index.html");
  if (!existsSync(file)) {
    console.log(slug, "MISSING");
    continue;
  }
  const html = readFileSync(file, "utf8");
  const recipe = html.includes('"@type":"Recipe"');
  const image = (html.match(/"image":\[?"([^"]+)"/) || [])[1] || "";
  const name = (html.match(/"@type":"Recipe","name":"([^"]+)"/) || [])[1] || "";
  const bad = /"text":"[0-9]+"/.test(html);
  const blocked = /wikimedia\.org|supabase\.co/.test(image);
  console.log(slug, { recipe, name, image: image.slice(0, 80), bad, blocked });
}
