/**
 * Rewrite HowToStep.name in public/recipe shells: replace empty / "Step N"
 * labels with a short summary of the step text (GSC Missing field "name").
 *
 *   node scripts/patch-recipe-schema-step-names.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  howToStepName,
  recipeSchemaName,
} from "../src/lib/recipeSchemaPolicy.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const recipeRoot = resolve(root, "public/recipe");

let patched = 0;
let skipped = 0;

for (const d of readdirSync(recipeRoot, { withFileTypes: true }).filter((x) =>
  x.isDirectory()
)) {
  const path = resolve(recipeRoot, d.name, "index.html");
  let html = readFileSync(path, "utf8");
  const before = html;

  html = html.replace(
    /<script type="application\/ld\+json"([^>]*)>([\s\S]*?)<\/script>/gi,
    (full, attrs, body) => {
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        return full;
      }
      const nodes = Array.isArray(data) ? data : [data];
      let changed = false;
      for (const node of nodes) {
        if (!node || typeof node !== "object") continue;
        const t = node["@type"];
        const isRecipe =
          t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"));
        if (!isRecipe) continue;

        const nextName = recipeSchemaName(node.name, d.name);
        if (node.name !== nextName) {
          node.name = nextName;
          changed = true;
        }

        if (Array.isArray(node.recipeInstructions)) {
          node.recipeInstructions.forEach((step, i) => {
            if (!step || typeof step !== "object") return;
            if (step["@type"] && step["@type"] !== "HowToStep") return;
            const text = String(step.text || "").trim();
            const next = howToStepName(text, i);
            const prev = String(step.name || "").trim();
            if (
              !prev ||
              /^step\s*\d+$/i.test(prev) ||
              /^step\s*\d+\s*:/i.test(prev)
            ) {
              if (step.name !== next) {
                step.name = next;
                changed = true;
              }
            } else if (!prev) {
              step.name = next;
              changed = true;
            }
            if (!step["@type"]) {
              step["@type"] = "HowToStep";
              changed = true;
            }
          });
        }
      }
      if (!changed) return full;
      return `<script type="application/ld+json"${attrs}>${JSON.stringify(
        Array.isArray(data) ? nodes : nodes[0]
      )}</script>`;
    }
  );

  if (html !== before) {
    writeFileSync(path, html);
    patched++;
  } else {
    skipped++;
  }
}

console.log(`patch-recipe-schema-step-names: patched=${patched} skipped=${skipped}`);
