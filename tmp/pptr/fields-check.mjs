import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
const srv = spawn(process.execPath, ["tmp/pptr/serve.mjs", "4322"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1500));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const paths = ["/recipe/tuwo-shinkafa-niger", "/recipe/bissap-mali", "/recipe/cassava-fries-cd", "/recipe/red-red-ghanaian-bean-stew", "/recipe/kanyanga-democratic-republic-of-the-congo", "/recipe/xalwo-djibouti-djibouti"];
const read = () => {
  const s = [...document.querySelectorAll('script[type="application/ld+json"]')].map((x) => { try { return JSON.parse(x.textContent); } catch { return null; } }).filter((x) => x?.["@type"] === "Recipe");
  const text = document.body.innerText; const shown = s[0]?.recipeInstructions?.every((i) => text.includes(i.text)); const ingShown = s[0]?.recipeIngredient?.filter((i) => !text.includes(i.replace(/^[\d.]+ ?\w* /, "").slice(0, 12))).length;
  return {
    recipes: s.length, allStepsShown: shown, ingredientsNotShown: ingShown, note: /methanol|cyanide/.test(text),
    data: s.map((x) => ({ cat: x.recipeCategory, prep: x.prepTime, cook: x.cookTime, kcal: x.nutrition?.calories, ing: x.recipeIngredient, steps: x.recipeInstructions?.length, first: x.recipeInstructions?.[0]?.text })),
    dietWords: [...new Set(text.match(/\b(gluten[- ]free|nut[- ]free|dairy[- ]free|halal|kosher|vegan)\b/gi) || [])],
    stock: text.match(/[^\n.]{0,30}stock[^\n.]{0,20}/gi)?.slice(0, 4),
  };
};
try {
  for (const path of paths) {
    const p = await b.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(String(e).slice(0, 150)));
    await p.goto(`http://localhost:4322${path}`, { waitUntil: "load" });
    await new Promise((r) => setTimeout(r, 6000));
    console.log(path, "errors", errs.length, errs[0] || "", JSON.stringify(await p.evaluate(read), null, 1));
    if (path.includes("red-red")) await p.screenshot({ path: "tmp/redred.png", fullPage: true });
    await p.close();
  }
} finally {
  await b.close();
  srv.kill();
}
