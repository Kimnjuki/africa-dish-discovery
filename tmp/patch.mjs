import { readFileSync, writeFileSync } from "node:fs";
/** patch(file, [[from, to], ...]) preserving line endings; throws if `from` is missing. */
export function patch(file, pairs) {
  let s = readFileSync(file, "utf8");
  const crlf = s.includes("\r\n");
  if (crlf) s = s.replace(/\r\n/g, "\n");
  for (const [a, b] of pairs) {
    if (typeof a === "string" ? !s.includes(a) : !a.test(s)) throw new Error(`${file}: missing ${a}`);
    s = s.replace(a, typeof a === "string" ? () => b : b);
  }
  writeFileSync(file, crlf ? s.replace(/\n/g, "\r\n") : s);
}
