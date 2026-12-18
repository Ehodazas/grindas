// Sugeneruoti puslapiai turi atitikti turinys/paslaugos.mjs, index.html antraštę ir config.js.
const test = require("node:test"), assert = require("node:assert"), { spawnSync } = require("node:child_process"), path = require("node:path");
test("puslapiai atnaujinti (npm run pages)", () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, "../scripts/pages.mjs"), "--check"], { encoding: "utf8" });
  assert.strictEqual(r.status, 0, r.stderr);
});
