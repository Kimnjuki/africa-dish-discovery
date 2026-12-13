import { parseIngredientLine } from "../src/lib/ingredient-parser.ts";

type Case = {
  in: unknown;
  out: Record<string, unknown>;
};

const cases: Case[] = [
  {
    in: "1kg firm white fish fillets (snoek or hake)",
    out: {
      quantity_numeric: 1,
      unit_normalized: "kg",
      name: "firm white fish fillets",
      alternatives: ["snoek", "hake"],
    },
  },
  {
    in: "4 large onions, sliced into rings",
    out: {
      quantity_numeric: 4,
      unit_normalized: "piece",
      name: "onion",
      preparation_note: "large; sliced into rings",
    },
  },
  {
    in: "2 cups white vinegar",
    out: {
      quantity_numeric: 2,
      unit_normalized: "cup",
      name: "white vinegar",
    },
  },
  {
    in: "3/4 cup sugar",
    out: {
      quantity_numeric: 0.75,
      unit_normalized: "cup",
      name: "sugar",
    },
  },
  {
    in: "flour for dusting",
    out: {
      quantity_numeric: null,
      name: "flour",
      preparation_note: "for dusting",
    },
  },
  {
    in: { name: "beef/chicken", quantity: "" },
    out: {
      name: "beef",
      alternatives: ["chicken"],
      resolution_status: "needs_review",
    },
  },
];

function approxEqual(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) < 1e-9;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => approxEqual(v, b[i]));
  }
  return a === b;
}

let failed = 0;
for (const c of cases) {
  const got = parseIngredientLine(c.in as never);
  if (!got) {
    console.error("FAIL (null)", c.in);
    failed++;
    continue;
  }
  const mismatches: string[] = [];
  for (const [k, expected] of Object.entries(c.out)) {
    const actual = (got as Record<string, unknown>)[k];
    if (!approxEqual(actual, expected)) {
      mismatches.push(`${k}: expected ${JSON.stringify(expected)} got ${JSON.stringify(actual)}`);
    }
  }
  if (mismatches.length) {
    console.error("FAIL", c.in);
    for (const m of mismatches) console.error("  ", m);
    failed++;
  } else {
    console.log("OK", typeof c.in === "string" ? c.in : JSON.stringify(c.in));
  }
}

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nAll parser test cases passed");
