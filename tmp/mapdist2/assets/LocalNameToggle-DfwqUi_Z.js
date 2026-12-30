import{c as l,B as u,L as i}from"./index-Chzo4Thn.js";import{r,j as c}from"./vendor-query-CGQQqbNQ.js";/**
 * @license lucide-react v0.462.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p=l("Users",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["path",{d:"M16 3.13a4 4 0 0 1 0 7.75",key:"1da9ce"}]]),o="lq-local-names";function m(){try{return localStorage.getItem(o)==="1"}catch{return!1}}function f(e){try{localStorage.setItem(o,e?"1":"0")}catch{}}function y(){const[e,a]=r.useState(!1);return r.useEffect(()=>{a(m())},[]),{preferLocal:e,toggle:()=>{a(n=>{const s=!n;return f(s),s})}}}function d({preferLocal:e,onToggle:a,disabled:t=!1}){return c.jsxs(u,{type:"button",variant:"outline",size:"sm",className:"h-11",onClick:a,disabled:t,"aria-pressed":e,children:[c.jsx(i,{className:"mr-2 h-4 w-4"}),e?"Showing local names":"Show local names"]})}export{d as L,p as U,y as u};
//# sourceMappingURL=LocalNameToggle-DfwqUi_Z.js.map
