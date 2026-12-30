import { writeFileSync } from "node:fs"; import { api, J, list } from "./db.mjs";
const refs = await api("rest/v1/recipes?select=slug&image_url=like.*cookbooks/*"); const media = await api("rest/v1/media_assets?select=file_path&file_path=like.*cookbooks*"); console.log("refs", refs.length, media.length); if (refs.length || media.length) throw new Error("still referenced");
const files = []; for (const d of ["b0dc", "soup"]) for (const x of await list(`cookbooks/${d}`)) { if (!x.id) throw new Error("subfolder " + x.name); files.push(`cookbooks/${d}/${x.name}`); }
console.log("files", files.length); writeFileSync("output/other-cookbook-photos-deleted-2026-12-30.json", JSON.stringify(files, null, 2));
for (let i = 0; i < files.length; i += 50) await api("storage/v1/object/recipe-uploads", { method: "DELETE", headers: J, body: JSON.stringify({ prefixes: files.slice(i, i + 50) }) });
console.log("left", (await list("cookbooks/b0dc")).length + (await list("cookbooks/soup")).length);
