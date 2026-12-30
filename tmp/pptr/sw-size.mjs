import { readFileSync, statSync } from "node:fs";
const report = (name, s) => {
  const u = [...s.matchAll(/url:\s*"([^"]+)"/g)].map((m) => m[1]);
  let t = 0; const g = {};
  for (const x of u) {
    let b = 0; try { b = statSync("dist/" + x).size; } catch { /* not local */ }
    t += b;
    const k = /^recipe\//.test(x) ? "recipe html" : /\.html$/.test(x) ? "other html" : x.split(".").pop();
    (g[k] ??= [0, 0])[0]++; g[k][1] += b;
  }
  console.log(name, "precache entries", u.length, "MB", (t / 1e6).toFixed(1), Object.fromEntries(Object.entries(g).map(([k, v]) => [k, `${v[0]} files ${(v[1] / 1e6).toFixed(1)}MB`])));
  console.log("  nav:", s.match(/NavigationRoute[^;]{0,220}/)?.[0]);
};
report("local", readFileSync("dist/sw.js", "utf8"));
report("live", await (await fetch("https://www.ladhaquest.com/sw.js")).text());
