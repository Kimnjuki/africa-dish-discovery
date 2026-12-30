import{c as o,s as t}from"./index-Chzo4Thn.js";import{i,u as s}from"./uniqueConstraint-BxqGc6iD.js";/**
 * @license lucide-react v0.462.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u=o("Eye",[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]);async function c(e){const a=e.collectionName??"",{error:r}=await t.from("favorites").insert({user_id:e.userId,recipe_id:e.recipeId,collection_name:a});return r?i(r)?{ok:!0,already:!0}:{ok:!1,message:s(r,"Failed to add to favorites")}:{ok:!0,already:!1}}const d=Object.freeze(Object.defineProperty({__proto__:null,addFavorite:c},Symbol.toStringTag,{value:"Module"}));export{u as E,d as f};
//# sourceMappingURL=favorites-CEEaef8A.js.map
