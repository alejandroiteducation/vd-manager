// 16A · lo que la app escribe y lee DE VERDAD (grabado por test-16a-demo.py en el modo demo) pasado por las reglas de Firebase (targaryen).
// node test-16a-reglas.js ../vdmanager/database.rules.json operaciones.json      (lo llama test-16a-demo.py)
const T = require("targaryen"), fs = require("fs"), rules = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), ops = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
let ok = 0, bad = 0; const kinds = {};
for (const o of ops) {
  const u = o.u, prov = u.prov || (u.anon && !u.cand ? (u.stu ? "password" : "anonymous") : "google.com"), au = { uid: u.uid, provider: prov, token: { email: u.mail, email_verified: !!u.verified, firebase: { sign_in_provider: prov } } };
  // la base demo guarda objetos vacíos y null; Firebase no
  const lim = v => { if (v === null || typeof v !== "object") return v; const r = Array.isArray(v) ? v.map(lim) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, lim(x)]).filter(([, x]) => x !== null && x !== undefined)); return Array.isArray(r) || Object.keys(r).length ? r : null; };
  const db = T.database(rules, lim(o.db) || {}).with({ debug: false }).as(au);
  let r; try { r = o.op === "read" ? db.read(o.p, { now: Date.now() }) : o.op === "update" ? db.update(o.p || "", o.v) : db.write(o.p, o.v ?? null); } catch (e) { r = { allowed: false, info: String(e) }; }
  const k = o.op + " " + (o.p || Object.keys(o.v || {})[0]).split("/")[0]; kinds[k] = (kinds[k] || 0) + 1;
  if (r.allowed === !o.denied) ok++; else { bad++; console.log("FAIL " + o.op + " " + (o.p || Object.keys(o.v).join(" + ").slice(0, 200)) + " como " + u.uid + " → " + r.allowed + ", la app esperaba " + !o.denied); }
}
console.log(JSON.stringify(kinds)); console.log(`\n${ok}/${ok + bad} correctas`); process.exit(bad ? 1 : 0);
