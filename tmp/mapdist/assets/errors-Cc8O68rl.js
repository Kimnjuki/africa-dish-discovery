function n(t,e="Something went wrong"){if(typeof t=="string"&&t.trim())return t;if(t instanceof Error&&t.message)return t.message;if(typeof t=="object"&&t!==null&&"message"in t){const s=t.message;if(typeof s=="string"&&s.trim())return s}return e}export{n as r};
//# sourceMappingURL=errors-Cc8O68rl.js.map
