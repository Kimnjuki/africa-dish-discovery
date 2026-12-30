import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import dns from "node:dns/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const host = new URL(env.SUPABASE_URL || env.VITE_SUPABASE_URL).hostname;
const t = Date.now();
try {
  const addrs = await dns.lookup(host, { all: true });
  console.log(JSON.stringify({ host, addrs, dnsMs: Date.now() - t }));
} catch (e) {
  console.log(JSON.stringify({ host, dnsError: String(e), dnsMs: Date.now() - t }));
}
const t2 = Date.now();
try {
  const res = await fetch(`https://${host}/auth/v1/health`, { signal: AbortSignal.timeout(20000) });
  console.log(JSON.stringify({ health: res.status, ms: Date.now() - t2 }));
} catch (e) {
  console.log(JSON.stringify({ healthError: String(e.cause || e), ms: Date.now() - t2 }));
}
