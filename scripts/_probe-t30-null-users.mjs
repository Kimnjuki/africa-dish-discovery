import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
const env = Object.fromEntries(readFileSync(resolve(".env"),"utf8").split(/\r?\n/).filter(l=>l&&!l.startsWith("#")&&l.includes("=")).map(l=>{const i=l.indexOf("=");return[l.slice(0,i).trim(),l.slice(i+1).trim().replace(/^["']|["']$/g,"")]}));
const c=new pg.Client({connectionString:env.DIRECT_URL,ssl:{rejectUnauthorized:false}});
await c.connect();
const r=await c.query(`select count(*)::int as null_users from pantry_items where user_id is null`);
console.log(r.rows[0]);
await c.end();
