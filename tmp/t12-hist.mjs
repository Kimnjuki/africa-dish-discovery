import { readFileSync } from "node:fs";
const d = "C:/Users/Administrator/.cursor/projects/c-Users-Administrator-Downloads-africa-dish-discovery-main/agent-transcripts/";
for (const id of ["14135430-15dd-4484-929c-2e962de6bd6e", "27aad461-f8c5-42e5-a549-83af7d1c296c"]) {
  console.log("=====", id);
  for (const l of readFileSync(`${d}${id}/${id}.jsonl`, "utf8").split("\n")) {
    if (!l) continue;
    const o = JSON.parse(l);
    const t = (o.message?.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    if (o.role === "user" && /FailingUrls|bing|description/i.test(t)) console.log("USER:", (t.match(/<user_query>([\s\S]*?)<\/user_query>/)?.[1] || t).slice(0, 1200));
    else if (o.role === "assistant" && /FailingUrls/i.test(t)) console.log("ASSISTANT:", t.slice(0, 700));
  }
}
