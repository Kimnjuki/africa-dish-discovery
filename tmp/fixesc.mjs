import f from "node:fs";
const [file, marker] = process.argv.slice(2);
const s = f.readFileSync(file, "utf8");
const i = s.indexOf(marker);
f.writeFileSync(file, s.slice(0, i) + s.slice(i).replace(/(?<!\\)\$\{/g, "\\${"));
