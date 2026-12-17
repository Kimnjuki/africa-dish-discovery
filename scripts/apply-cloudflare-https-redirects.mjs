/**
 * Apply edge 301s that collapse http→https + trailing-slash in ONE hop.
 *
 *   set CLOUDFLARE_API_TOKEN=...   # Zone → Redirect Rules Edit + Zone Settings Edit
 *   node scripts/apply-cloudflare-https-redirects.mjs
 *
 * Optional: CLOUDFLARE_ZONE_ID (else looks up ladhaquest.com)
 */
const token = process.env.CLOUDFLARE_API_TOKEN || process.env.CF_API_TOKEN;
if (!token) {
  console.error("Missing CLOUDFLARE_API_TOKEN (or CF_API_TOKEN).");
  process.exit(1);
}

const API = "https://api.cloudflare.com/client/v4";
const headers = {
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
};

async function cf(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!json.success) {
    const err = JSON.stringify(json.errors || json, null, 2);
    throw new Error(`${method} ${path} failed: ${err}`);
  }
  return json.result;
}

const dynamicTarget =
  'concat("https://www.ladhaquest.com", regex_replace(http.request.uri.path, "/$", ""), if(http.request.uri.query ne "", concat("?", http.request.uri.query), ""))';

const rules = [
  {
    ref: "lq_apex_to_www_strip_slash",
    description: "LQ apex → www https (strip trailing slash)",
    expression: '(http.host eq "ladhaquest.com")',
    action_parameters: {
      from_value: {
        status_code: 301,
        target_url: { expression: dynamicTarget },
        preserve_query_string: true,
      },
    },
  },
  {
    ref: "lq_www_http_to_https_strip_slash",
    description: "LQ www http → https (strip trailing slash)",
    expression: '(http.host eq "www.ladhaquest.com" and not ssl)',
    action_parameters: {
      from_value: {
        status_code: 301,
        target_url: { expression: dynamicTarget },
        preserve_query_string: true,
      },
    },
  },
];

let zoneId = process.env.CLOUDFLARE_ZONE_ID || process.env.CF_ZONE_ID;
if (!zoneId) {
  const zones = await cf("/zones?name=ladhaquest.com");
  zoneId = zones[0]?.id;
  if (!zoneId) throw new Error("Zone ladhaquest.com not found for this token");
}
console.log(`Zone ${zoneId}`);

// Prefer our dynamic Redirect Rules over Always Use HTTPS (307) for www http.
const setting = await cf(`/zones/${zoneId}/settings/always_use_https`, {
  method: "patch",
  body: { value: "off" },
});
console.log(`always_use_https → ${setting.value}`);

const phase = "http_request_dynamic_redirect";
const existing = await cf(`/zones/${zoneId}/rulesets/phases/${phase}/entrypoint`).catch(
  (e) => {
    if (String(e.message).includes("10003") || String(e.message).includes("could not find")) {
      return null;
    }
    throw e;
  }
);

const entryRules = rules.map((r) => ({
  ref: r.ref,
  description: r.description,
  expression: r.expression,
  action: "redirect",
  action_parameters: r.action_parameters,
  enabled: true,
}));

if (!existing?.id) {
  const created = await cf(`/zones/${zoneId}/rulesets`, {
    method: "POST",
    body: {
      name: "LadhaQuest single-hop HTTPS redirects",
      kind: "zone",
      phase,
      rules: entryRules,
    },
  });
  console.log(`Created ruleset ${created.id} with ${entryRules.length} rules`);
} else {
  // Keep unrelated rules; replace ours by ref/description prefix.
  const kept = (existing.rules || []).filter(
    (r) => !String(r.ref || "").startsWith("lq_") && !String(r.description || "").startsWith("LQ ")
  );
  const updated = await cf(`/zones/${zoneId}/rulesets/${existing.id}`, {
    method: "PUT",
    body: {
      rules: [...entryRules, ...kept],
    },
  });
  console.log(
    `Updated ruleset ${updated.id}: ${entryRules.length} LQ rules + ${kept.length} kept`
  );
}

console.log("Done. Probe: curl -sI http://www.ladhaquest.com/recipe/injera/");
