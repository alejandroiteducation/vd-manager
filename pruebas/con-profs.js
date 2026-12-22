// Pasa una prueba de reglas ANTIGUA con las reglas nuevas: añade a sus datos la lista de profesores (T1, T2… = "ok"), que antes no hacía falta.
// node con-profs.js test-rules-14.js database.rules.json
const path = require("path"), Module = require("module"), T = require("targaryen");
const orig = T.database; let ids = new Set();
const src = require("fs").readFileSync(process.argv[2], "utf8");
for (const m of src.matchAll(/\bG\(\s*["'`]([^"'`]+)["'`]/g)) ids.add(m[1]);
for (const m of src.matchAll(/\bconst (\w+) = G\(["'`]([^"'`]+)/g)) ids.add(m[2]);
for (const m of src.matchAll(/["'`]?uid["'`]?\s*:\s*["'`]([^"'`]+)["'`][^}]*google/g)) ids.add(m[1]);
for (const m of (process.env.PROFS || "").split(",")) if (m) ids.add(m);
T.database = (r, d, ...x) => orig(r, Object.assign({}, d, { profs: Object.fromEntries([...ids].map(i => [i, { st: "ok" }])) }), ...x);
const f = path.resolve(process.argv[2]), r = path.resolve(process.argv[3]);
process.argv = [process.argv[0], f, r]; require(f);
