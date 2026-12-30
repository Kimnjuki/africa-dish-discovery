/**
 * Supabase access shared by the build scripts. Builds without any Supabase variables
 * skip the data steps and ship the committed shells; every other failure stops the build.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const URL_VARS = ["SUPABASE_URL", "VITE_SUPABASE_URL"];
const KEY_VARS = ["SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PUBLISHABLE_KEY"];

function loadEnv() {
  const file = resolve(root, ".env");
  const env = {};
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const i = line.indexOf("=");
      if (i > 0 && !line.startsWith("#")) env[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  // Docker and Coolify build args win over the local file.
  for (const name of [...URL_VARS, ...KEY_VARS]) if (process.env[name]) env[name] = process.env[name];
  return env;
}

function isHttpUrl(value) {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}

function committedClient() {
  const file = resolve(root, "src/integrations/supabase/client.ts");
  const src = existsSync(file) ? readFileSync(file, "utf8") : "";
  return {
    url: src.match(/SUPABASE_URL = "([^"]+)"/)?.[1] || "",
    key: src.match(/SUPABASE_PUBLISHABLE_KEY = "([^"]+)"/)?.[1] || "",
  };
}

export function failBuild(script, message, err) {
  console.error(`${script}: ${message}`);
  if (err) console.error(err?.cause?.message ? `${err.message}: ${err.cause.message}` : err?.stack || err);
  process.exit(1);
}

/** @returns {{ url: string, key: string } | null} null when no Supabase variable is set. */
export function buildSupabase(script, env = loadEnv()) {
  const values = (names) => names.map((n) => String(env[n] || "").trim()).filter(Boolean);
  const urls = values(URL_VARS), keys = values(KEY_VARS);
  if (!urls.length && !keys.length) {
    console.warn(`${script}: SKIPPED, no Supabase variables set. Keeping the committed files. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to refresh them.`);
    return null;
  }
  // Coolify sometimes puts a key in SUPABASE_URL or a URL in a *_KEY slot.
  const url = urls.find(isHttpUrl) || "";
  const key = keys.find((k) => k.startsWith("eyJ")) || keys.find((k) => !isHttpUrl(k) && k.length > 20) || "";
  if (!url && !key) failBuild(script, "Supabase variables are set but none is a usable URL or API key");
  const fallback = url && key ? {} : committedClient();
  const config = { url: (url || fallback.url || "").replace(/\/+$/, ""), key: key || fallback.key || "" };
  if (!config.url || !config.key) failBuild(script, "incomplete Supabase configuration");
  return config;
}

/** fetch that retries network errors, rate limits and server errors. */
export async function fetchRetry(url, init) {
  for (let attempt = 1; ; attempt++) {
    let res, error;
    try {
      res = await fetch(url, init);
    } catch (err) {
      error = err;
    }
    if (res && res.status !== 429 && res.status < 500) return res;
    if (attempt >= 3) {
      if (res) return res;
      throw error;
    }
    await new Promise((r) => setTimeout(r, 1500 * attempt));
  }
}
