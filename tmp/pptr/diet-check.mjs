import puppeteer from "puppeteer-core"; import { readFileSync, writeFileSync } from "node:fs"; import { spawn } from "node:child_process";
import { dietLabelConflict } from "../../src/lib/dietTagCheck.mjs";
const srv = spawn(process.execPath, ["tmp/pptr/serve.mjs", "4321"], { stdio: "ignore" }); await new Promise(r=>setTimeout(r,1500));
const R = new Map(JSON.parse(readFileSync("tmp/diet-recipes.json","utf8")).map(r=>[r.slug,r])); const log=JSON.parse(readFileSync("output/diet-tags-2026-12-29.json","utf8")); const rm=new Map(log.map(c=>[c.slug,c.removed]));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try { for (const path of ["/vegetarian-african-recipes","/recipe/mafe-senegal","/recipe/sambusa","/recipe/shiro-wat-ethiopia","/recipe-index","/ethiopian-recipes"]) {
 const p = await b.newPage(), errs=[]; p.on("pageerror",e=>errs.push(String(e).slice(0,120))); await p.goto("http://localhost:4321"+path,{waitUntil:"load"}); await new Promise(r=>setTimeout(r,5000));
 const d = await p.evaluate(()=>({h1:document.querySelector("h1")?.innerText, links:[...new Set([...document.querySelectorAll('main a[href^="/recipe/"]')].map(a=>a.getAttribute("href").slice(8)))], kw:[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>(s.textContent.match(/"keywords":\s*"([^"]*)"/)||[])[1]).filter(Boolean)}));
 console.log(path,"|",d.h1,"| errors",errs.length,errs[0]||"","| diet words in keywords:",d.kw.map(k=>k.split(", ").filter(x=>/^(vegan|vegetarian|gluten-free|dairy-free|nut-free|halal)$/.test(x)).join("+")||"none").join(" / "));
 if(path.startsWith("/vegetarian")){ const bad=d.links.filter(s=>{const r=R.get(s); return !r||dietLabelConflict("vegetarian",r)||rm.get(s)?.vegetarian;}); console.log(d.links.length,"recipes listed; meat/fish or unknown:",bad.join(", ")||"none"); console.log(d.links.join(", ")); }
 await p.close(); } } finally { await b.close(); srv.kill(); }
const lines = [...new Set(log.filter(c=>!c.noindex).map(c=>`https://www.ladhaquest.com/recipe/${c.slug.normalize("NFD").replace(/[\u0300-\u036f]/g,"")}`)),"https://www.ladhaquest.com/vegetarian-african-recipes"]; writeFileSync("output/indexnow-diet-labels-2026-12-29.txt", lines.join("\n")+"\n"); console.log("indexnow list", lines.length);
