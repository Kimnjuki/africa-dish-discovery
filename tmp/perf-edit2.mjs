import { readFileSync, writeFileSync } from "node:fs";
const edit = (file, pairs) => {
  let s = readFileSync(file, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r\n/g, "\n");
  for (const [a, b] of pairs) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${file}: ${n} matches for: ${a.slice(0, 80)}`); s = s.replace(a, () => b); }
  writeFileSync(file, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("edited", file);
};
edit("src/App.tsx", [
  [`import { listSeoPillarPaths } from "@/lib/seoPillars";\n`, ``],
  [`{listSeoPillarPaths().map((path) => (`, `{__SEO_PILLAR_PATHS__.map((path) => (`],
]);
edit("src/vite-env.d.ts", [[`interface ImportMetaEnv {`, `/** Paths of the keyword pillar pages, filled in by vite.config.ts. */
declare const __SEO_PILLAR_PATHS__: string[];

interface ImportMetaEnv {`]]);
edit("vite.config.ts", [
  [`import { VitePWA } from "vite-plugin-pwa";\n`, `import { VitePWA } from "vite-plugin-pwa";\nimport { listSeoPillarPaths } from "./src/lib/seoPillars.mjs";\n`],
  [`export default defineConfig({\n`, `export default defineConfig({
  define: {
    // The router only needs the paths; importing the module would put all pillar copy
    // (about 68 KB) into the main bundle of every page.
    __SEO_PILLAR_PATHS__: JSON.stringify(listSeoPillarPaths()),
  },
`],
  [`      output: {\n`, `      output: {
        // Fold tiny shared chunks (single icons, small helpers) into their neighbours:
        // recipe pages were loading about 60 files.
        experimentalMinChunkSize: 20_000,
`],
]);
