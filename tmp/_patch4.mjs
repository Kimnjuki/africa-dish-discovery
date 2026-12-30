import { readFileSync, writeFileSync } from "node:fs";
let s = readFileSync("tmp/pg/resync.mjs", "utf8");
s = s.replace("jsonb_agg(i->>'display') d, jsonb_agg(i->>'name') n,", "jsonb_agg(coalesce(nullif(i->>'display',''), nullif(i->>'display_text',''), nullif(i->>'text',''), case when jsonb_typeof(i)='string' then i#>>'{}' end, concat_ws(' ', nullif(coalesce(i->>'quantity',i->>'amount',i->>'qty'),''), nullif(i->>'unit',''), coalesce(i->>'name',i->>'item')))) d, jsonb_agg(coalesce(case when jsonb_typeof(i)='string' then i#>>'{}' end, i->>'name', i->>'item')) n,");
s = s.replace("[x.quantity ?? x.amount ?? null, x.unit ?? null]", "[String(x.quantity ?? x.amount ?? x.qty ?? \"\").trim(), String(x.unit ?? \"\").trim()]");
s = s.replace("pub.slice(0, 120)", "pub").replace("(120 recipes)", "(${pub.length} recipes)").replace('ok("editing one row keeps every line and its wording (${pub.length} recipes)"', "ok(`editing one row keeps every line and its wording (${pub.length} recipes)`");
writeFileSync("tmp/pg/resync.mjs", s);
