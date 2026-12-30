import { readFileSync } from "node:fs";
const src = readFileSync("tmp/pg/state.mjs", "utf8"); console.log(src.slice(0, 900));
