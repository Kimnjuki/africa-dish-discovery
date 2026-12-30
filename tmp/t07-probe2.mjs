import { api } from "./pg/db.mjs";
const [r] = await api("rest/v1/recipes?slug=eq.taameya&select=*");
for (const [k, v] of Object.entries(r)) if (v != null && !/created_by|verified_by/.test(k)) console.log(k, JSON.stringify(v).slice(0, 700));
const [m] = await api("rest/v1/recipes?slug=eq.taameya-egypt-mina&select=ingredients,steps,summary");
console.log("MINA", JSON.stringify(m).slice(0, 1500));
