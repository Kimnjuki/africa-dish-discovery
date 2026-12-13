/**
 * test-step-parser.ts
 * Quick smoke-test for src/lib/step-parser.ts.
 * Run with:  npx tsx scripts/test-step-parser.ts
 */

import { parseDurationSeconds } from "../src/lib/step-parser.ts";

interface Case {
  input: string;
  expected: number | null;
  note?: string;
}

const cases: Case[] = [
  // ── Singular minutes ────────────────────────────────────────────────
  { input: "Cook for 15 minutes",             expected: 900  },
  { input: "Simmer for 5 min",                expected: 300  },
  // ── Ranged minutes ──────────────────────────────────────────────────
  { input: "Heat for 2-3 minutes",            expected: 150,  note: "midpoint 2.5 min" },
  { input: "Stir-fry 3 to 4 minutes",         expected: 210,  note: "midpoint 3.5 min" },
  // ── Hours ───────────────────────────────────────────────────────────
  { input: "Marinate for 2 hours",            expected: 7200 },
  { input: "Bake for 1-2 hours",              expected: 5400, note: "midpoint 1.5 h" },
  // ── Combined hours + minutes ────────────────────────────────────────
  { input: "Bake for 1 hour 30 minutes",      expected: 5400 },
  { input: "Cook for 2 hours 15 minutes",     expected: 8100 },
  // ── Seconds ─────────────────────────────────────────────────────────
  { input: "Blanch for 30 seconds",           expected: 30   },
  { input: "Fry for 20-40 seconds",           expected: 30,   note: "midpoint 30 s" },
  // ── Open-ended → null ───────────────────────────────────────────────
  { input: "Leave overnight",                 expected: null },
  { input: "Marinate overnight",              expected: null },
  { input: "Soak overnight",                  expected: null },
  { input: "Fry until golden",                expected: null },
  { input: "Cook until done",                 expected: null },
  { input: "",                                expected: null },
  // ── Over 7 days → null ──────────────────────────────────────────────
  { input: "Ferment for 10 days",             expected: null, note: ">7 days clamped" },
];

let pass = 0;
let fail = 0;

for (const c of cases) {
  const got = parseDurationSeconds(c.input);
  const ok  = got === c.expected;
  const tag = ok ? "✓" : "✗";
  const extra = c.note ? ` (${c.note})` : "";

  if (ok) {
    console.log(`${tag} "${c.input}" → ${got}${extra}`);
    pass++;
  } else {
    console.error(`${tag} "${c.input}" → got ${got}, expected ${c.expected}${extra}`);
    fail++;
  }
}

console.log(`\n${pass}/${pass + fail} tests passed`);
if (fail > 0) process.exit(1);
