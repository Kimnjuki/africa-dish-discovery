const fs = require("fs");
const { syncBuiltinESMExports } = require("module");
const orig = fs.writeFileSync;
fs.writeFileSync = function (...a) {
  for (let i = 0; ; i++) {
    try { return orig.apply(this, a); } catch (e) {
      if (i > 150 || !["UNKNOWN", "EBUSY", "EPERM"].includes(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    }
  }
};
syncBuiltinESMExports();

