/* VD Manager · Sets (Fase 14.0): datos nuevos, migración y adaptador. Necesita js/preguntas.js (window.QM).

   DATOS NUEVOS (teachers/{t}/…)
     sets/{id}         cabecera {motor:"q"|"ex"|"pz", creacion:"manual"|plantilla, titulo, desc, carpeta, portada, cat, n, nw, nq, tipo, tiempo,
                                 fav, share, pub, pubAt, pubAt0, parent, order, com, createdAt, updatedAt, …}
                         motor q  = set manual (antes Actividades: banks + cards)
                         motor ex = set plantilla de las 34 plantillas (antes Ejercicios: ex)
                         motor pz = set plantilla antiguo: parejas, sopa, crucigrama (antes library type "pz")
     setq/{id}/{qid}   preguntas en el modelo único (js/preguntas.js)            (solo motor q)
     setx/{id}         contenido de la plantilla, tal cual estaba                   (motor ex y pz)
     setfolders/{id}   carpetas de sets (antes bankfolders)
     mig14             {ok, at, ver, bak, sync, n, ids, f} · ids/f = ids antiguos ya pasados (sets y carpetas) · tras «Deshacer»: {ok:false, off:true, undoAt, bak2}
     bak/{fecha}       copia de seguridad en texto de lo antiguo (banks, cards, bankfolders, ex, library), sin imágenes

   MIGRACIÓN (automática al abrir la v0.34): copia de seguridad → copia a lo nuevo con los MISMOS ids → comprobación ficha a ficha
   (lo nuevo convertido de vuelta = lo antiguo) → si algo no cuadra, se borra lo nuevo y se sigue con lo antiguo. Lo antiguo no se toca.
   Si un móvil con la v0.33 cambia o crea algo antiguo después, se detecta al abrir (id que no estaba o updatedAt más reciente) y se pasa.
   «↩ Deshacer» devuelve a lo antiguo el estado actual de los sets (en la 14.0 sin pérdida: solo hay tipos «auto» y «elegir»).

   ADAPTADOR: wrap(backend) devuelve el mismo backend, pero con el modo «new» las rutas antiguas (banks, cards, bankfolders, ex y los
   elementos "pz" de library) se leen y se escriben en los datos nuevos con la forma de antes. Así los editores y juegos de hoy siguen
   funcionando sin cambios hasta que la 14C/14D los sustituya. Cualquier operación no prevista sobre esas rutas lanza un error. */
window.VDSets = (function () {
  "use strict";
  const QM = window.QM;
  const R = { raw: null, mode: "off", T: "", uid: "", st: null };
  const ROOTS = new Set(["banks", "cards", "bankfolders", "ex", "library"]);
  const REN = { q: { name: "titulo", folder: "carpeta", cover: "portada" }, ex: { name: "titulo" }, pz: { name: "titulo" } };
  const NEWH = ["motor", "creacion", "tipo", "tiempo", "grupos", "idioma"];                  // solo en la cabecera nueva (fav sí pasa a lo antiguo)
  /* 14B: campos de la cabecera que el código antiguo no conoce. Al reescribir un set entero (editor de plantillas, parejas, set) se conservan;
     en las plantillas (ex/pz) no pasan a la forma antigua. nx = nº de preguntas de tipos nuevos (no caben en la ficha antigua): n + nx = total. */
  const KEEP = ["fav", "carpeta", "portada", "desc", "vis", "comu", "de", "nx", "tipo", "tiempo", "grupos", "idioma"], NEWONLY = ["carpeta", "portada", "desc", "vis", "comu", "de", "nx"];      // comu y de: 🌍 Comunidad (js/com.js)
  const keepFrom = (h, prev) => { if (h && prev) KEEP.forEach(k => { if (h[k] === undefined && prev[k] !== undefined) h[k] = prev[k]; }); return h; };
  const HEAD_EX = new Set(["name", "createdAt", "updatedAt", "com", "fav", "pub", "pubAt", "pubAt0"]);
  const HEAD_PZ = new Set(["name", "parent", "order", "pub", "pubAt", "pubAt0", "createdAt", "updatedAt", "fav"]);
  const PZK = { pairs: "parejas", ws: "sopa", cw: "crucigrama" };
  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  const ents = o => Object.entries(o || {}), vals = o => Array.isArray(o) ? o.filter(x => x != null) : Object.values(o || {});
  const clone = v => v == null ? null : JSON.parse(JSON.stringify(v));
  const now = () => R.raw && R.raw.now ? R.raw.now() : Date.now();
  const fail = (op, p) => { const e = new Error("VD Sets: operación no prevista " + op + " " + p); console.error(e); throw e; };

  /* ---------- cabeceras: antiguo ↔ nuevo ---------- */
  const renK = (m, k) => m[k] || k, unK = (m, k) => (Object.entries(m).find(([, v]) => v === k) || [k])[0];
  function headQ(b) { const h = {}; ents(b).forEach(([k, v]) => { h[renK(REN.q, k)] = v; }); h.motor = "q"; h.creacion = h.creacion || "manual"; if (!h.tipo) h.tipo = "elegir"; return h; }
  function toBank(h) { if (!h || h.motor !== "q") return null; const b = {}; ents(h).forEach(([k, v]) => { b[unK(REN.q, k)] = v; }); return b; }
  function splitEx(e) { const h = { motor: "ex" }, body = {}; ents(e).forEach(([k, v]) => { if (HEAD_EX.has(k)) h[renK(REN.ex, k)] = v; else body[k] = v; });
    h.creacion = e.tpl || "plantilla"; h.n = vals(e.items).length; return [h, body]; }
  function toEx(h, body) { if (!h || h.motor !== "ex") return null; const e = Object.assign({}, body || {}); ents(h).forEach(([k, v]) => { if (!NEWH.includes(k) && !NEWONLY.includes(k) && k !== "n") e[unK(REN.ex, k)] = v; }); return e; }
  function splitPz(n) { const h = { motor: "pz" }, body = {}; ents(n).forEach(([k, v]) => { if (k === "type") return; if (HEAD_PZ.has(k)) h[renK(REN.pz, k)] = v; else body[k] = v; });
    h.creacion = PZK[(n.cfg || {}).kind] || "parejas"; return [h, body]; }
  function toLib(h, body) { if (!h || h.motor !== "pz") return null; const n = Object.assign({ type: "pz" }, body || {}); ents(h).forEach(([k, v]) => { if (!NEWH.includes(k) && !NEWONLY.includes(k) && k !== "n") n[unK(REN.pz, k)] = v; }); return n; }

  /* ---------- preguntas: antiguo ↔ nuevo ---------- */
  const qOf = (card, prev) => QM.deLegacy(card, prev);
  const cardOf = q => QM.aLegacy(q);
  function cardsMap(qs) { const o = {}; ents(qs).forEach(([cid, q]) => { const c = cardOf(q); if (c) o[cid] = c; }); return Object.keys(o).length ? o : null; }
  function qsMerge(cards, existing) {                                               // escribir fichas antiguas sin perder preguntas de tipos nuevos
    const o = {}; ents(cards).forEach(([cid, c]) => { if (c) o[cid] = qOf(c, (existing || {})[cid]); });
    ents(existing).forEach(([cid, q]) => { if (!(cid in (cards || {})) && !cardOf(q)) o[cid] = q; });
    return Object.keys(o).length ? o : null;
  }

  /* ---------- comparación ---------- */
  function deepClean(v) {
    if (Array.isArray(v)) { const a = v.map(deepClean); return a.some(x => x !== undefined) ? a.map(x => x === undefined ? null : x) : undefined; }
    if (isObj(v)) { const o = {}; ents(v).forEach(([k, x]) => { const c = deepClean(x); if (c !== undefined) o[k] = c; }); return Object.keys(o).length ? o : undefined; }
    return v === null || v === "" || v === undefined ? undefined : v;
  }
  const canon = v => QM.stable(deepClean(clone(v)) ?? null);
  const canonHead = h => { const o = Object.assign({}, h || {}); NEWH.forEach(k => delete o[k]); delete o.n; return canon(o); };

  /* ---------- operaciones del adaptador ---------- */
  const rel = p => (R.mode === "new" && typeof p === "string" && p.startsWith(R.T)) ? p.slice(R.T.length).split("/").filter(Boolean) : null;
  const routed = s => s && ROOTS.has(s[0]);
  const TP = p => R.T + p;
  const g = p => R.raw.get(TP(p));
  async function headOf(id) { return id ? await g("sets/" + id) : null; }

  async function get(p) {
    const s = rel(p); if (!routed(s)) return R.raw.get(p);
    const [root, id, ...rest] = s, f = rest.join("/");
    if (root === "bankfolders") return R.raw.get(TP(["setfolders", ...s.slice(1)].join("/")));
    if (root === "banks") {
      if (!id) { const S = await g("sets"), o = {}; ents(S).forEach(([k, h]) => { const b = toBank(h); if (b) o[k] = b; }); return Object.keys(o).length ? o : null; }
      const b = toBank(await headOf(id)); return !b ? null : f ? (b[f] ?? null) : b;
    }
    if (root === "cards") {
      if (!id) { const [S, Q] = await Promise.all([g("sets"), g("setq")]), o = {}; ents(Q).forEach(([k, qs]) => { if (S && S[k] && S[k].motor === "q") { const m = cardsMap(qs); if (m) o[k] = m; } }); return Object.keys(o).length ? o : null; }
      if (!rest.length) return cardsMap(await g("setq/" + id));
      const q = await g("setq/" + id + "/" + rest[0]); const c = q ? cardOf(q) : null; return !c ? null : rest.length > 1 ? (c[rest.slice(1).join("/")] ?? null) : c;
    }
    if (root === "ex") {
      if (!id) { const [S, X] = await Promise.all([g("sets"), g("setx")]), o = {}; ents(S).forEach(([k, h]) => { const e = toEx(h, (X || {})[k]); if (e) o[k] = e; }); return Object.keys(o).length ? o : null; }
      const [h, x] = await Promise.all([headOf(id), g("setx/" + id)]), e = toEx(h, x); return !e ? null : f ? (e[f] ?? null) : e;
    }
    if (root === "library") {
      if (!id) return libMerge(await g("library"), await g("sets"), await g("setx"));
      const h = await headOf(id);
      if (h && h.motor === "pz") { const n = toLib(h, await g("setx/" + id)); return f ? (n[f] ?? null) : n; }
      const n = await g("library/" + id); if (n && n.type === "pz") return null;          // el elemento antiguo congelado no se ve
      return f ? await g("library/" + id + "/" + f) : n;
    }
  }
  function libMerge(L, S, X) {
    const o = {}; ents(L).forEach(([k, n]) => { if (!(n && n.type === "pz")) o[k] = n; });
    ents(S).forEach(([k, h]) => { const n = toLib(h, (X || {})[k]); if (n) o[k] = n; });
    return Object.keys(o).length ? o : null;
  }

  /* traduce una escritura en el mapa de rutas nuevas (rutas completas) → una sola escritura multiruta */
  async function plan(p, v, merge) {
    const s = rel(p), [root, id, ...rest] = s, out = {};
    const fieldsOf = () => !rest.length ? v : merge ? Object.fromEntries(ents(v).map(([k, x]) => [rest.join("/") + "/" + k, x])) : { [rest.join("/")]: v };
    const put = (k, x) => { out[TP(k)] = x === undefined ? null : x && typeof x === "object" ? clone(x) : x; };      // sin undefined (Firebase no lo admite)
    if (root === "bankfolders") { const base = ["setfolders", ...s.slice(1)].join("/"); if (merge) ents(v).forEach(([k, x]) => put(base + "/" + k, x)); else put(base, v); return out; }
    if (!id) {                                                                       // escritura sobre la colección entera
      if (!merge) fail("set", p);
      for (const [k, x] of ents(v)) { const [kid, ...kr] = k.split("/"); Object.assign(out, await plan(TP([root, kid, ...kr].join("/")), x, false)); }
      return out;
    }
    if (root === "banks") {
      if (!rest.length && !merge) { put("sets/" + id, v == null ? null : keepFrom(headQ(v), await headOf(id))); return out; }
      const fields = fieldsOf();
      for (const [k, x] of ents(fields)) { const [k0, ...kr] = k.split("/"); put("sets/" + id + "/" + [renK(REN.q, k0), ...kr].join("/"), x); }
      return out;
    }
    if (root === "cards") {
      if (!rest.length && !merge) { put("setq/" + id, v == null ? null : qsMerge(v, await g("setq/" + id))); return out; }
      const fields = fieldsOf(), byCard = {};
      for (const [k, x] of ents(fields)) { const [cid, ...kr] = k.split("/"); (byCard[cid] = byCard[cid] || []).push([kr.join("/"), x]); }
      for (const [cid, list] of ents(byCard)) {
        const prev = await g("setq/" + id + "/" + cid);
        if (list.length === 1 && !list[0][0]) { const x = list[0][1]; put("setq/" + id + "/" + cid, x == null ? null : qOf(x, prev)); continue; }
        const c = Object.assign({}, prev ? cardOf(prev) || {} : {}); list.forEach(([f, x]) => { if (x == null) delete c[f]; else c[f] = x; });
        put("setq/" + id + "/" + cid, Object.keys(c).length ? qOf(c, prev) : null);
      }
      return out;
    }
    if (root === "ex") {
      if (!rest.length && !merge) { if (v == null) { put("sets/" + id, null); put("setx/" + id, null); } else { const [h, b] = splitEx(v); keepFrom(h, await headOf(id)); put("sets/" + id, h); put("setx/" + id, b); } return out; }
      const fields = fieldsOf();
      for (const [k, x] of ents(fields)) { const [k0, ...kr] = k.split("/"); if (HEAD_EX.has(k0)) put("sets/" + id + "/" + [renK(REN.ex, k0), ...kr].join("/"), x); else { put("setx/" + id + "/" + k, x); if (k0 === "tpl" && !kr.length) put("sets/" + id + "/creacion", x); if (k0 === "items" && !kr.length) put("sets/" + id + "/n", vals(x).length); } }
      return out;
    }
    if (root === "library") {
      const h = await headOf(id), isPz = h && h.motor === "pz";
      if (!rest.length && !merge) {
        if (v && v.type === "pz") { const [hh, b] = splitPz(v); if (isPz) keepFrom(hh, h); put("sets/" + id, hh); put("setx/" + id, b); }
        else if (v == null && isPz) { put("sets/" + id, null); put("setx/" + id, null); }
        else { put("library/" + id, v); if (isPz) { put("sets/" + id, null); put("setx/" + id, null); } }
        return out;
      }
      const fields = fieldsOf();
      if (!isPz) { for (const [k, x] of ents(fields)) put("library/" + id + "/" + k, x); return out; }
      for (const [k, x] of ents(fields)) { const [k0, ...kr] = k.split("/"); if (k0 === "type") continue; if (HEAD_PZ.has(k0)) put("sets/" + id + "/" + [renK(REN.pz, k0), ...kr].join("/"), x); else { put("setx/" + id + "/" + k, x); if (k0 === "cfg") put("sets/" + id + "/creacion", PZK[((kr.length ? {} : x) || {}).kind] || h.creacion); } }
      return out;
    }
    fail("write", p);
  }
  async function write(p, v, merge) {
    const s = rel(p);
    if (!routed(s)) return merge ? R.raw.update(p, v) : v == null ? R.raw.remove(p) : R.raw.set(p, v);
    const m = await plan(p, v, merge); if (!Object.keys(m).length) return;
    return R.raw.update("", m);
  }
  async function rootUpdate(map) {                                                   // update("", {rutas}) puede tocar rutas antiguas
    const out = {}; let any = false;
    for (const [k, v] of ents(map)) { const s = rel(k); if (routed(s)) { any = true; Object.assign(out, await plan(k, v, false)); } else out[k] = v; }
    return any ? R.raw.update("", out) : R.raw.update("", map);
  }

  /* ---------- suscripciones: una por nodo nuevo, compartida ---------- */
  const BASE = {}, LIS = new Set();
  function ensureBase(name) {
    if (BASE[name]) return; const b = BASE[name] = { val: null, ready: false, off: null };
    b.off = R.raw.on(TP(name), v => { b.val = v; b.ready = true; emit(); });
  }
  function emit() { for (const l of LIS) emitOne(l); }
  function emitOne(l) { if (!l.bases.every(n => BASE[n] && BASE[n].ready)) return; const v = l.compute(); const j = JSON.stringify(v ?? null); if (j === l.last) return; l.last = j; l.cb(JSON.parse(j)); }
  function listen(bases, compute, cb) { bases.forEach(ensureBase); const l = { bases, compute, cb, last: undefined }; LIS.add(l); setTimeout(() => emitOne(l), 0); return () => LIS.delete(l); }
  const V_ = n => (BASE[n] || {}).val;
  function on(p, cb, err) {
    const s = rel(p); if (!routed(s)) return R.raw.on(p, cb, err);
    if (s.length !== 1) fail("on", p);
    if (s[0] === "bankfolders") return R.raw.on(TP("setfolders"), cb, err);
    if (s[0] === "banks") return listen(["sets"], () => { const o = {}; ents(V_("sets")).forEach(([k, h]) => { const b = toBank(h); if (b) o[k] = b; }); return Object.keys(o).length ? o : null; }, cb);
    if (s[0] === "ex") return listen(["sets", "setx"], () => { const o = {}, X = V_("setx") || {}; ents(V_("sets")).forEach(([k, h]) => { const e = toEx(h, X[k]); if (e) o[k] = e; }); return Object.keys(o).length ? o : null; }, cb);
    if (s[0] === "library") return listen(["sets", "setx", "library"], () => libMerge(V_("library"), V_("sets"), V_("setx")), cb);
    fail("on", p);
  }
  function resetSubs() { ents(BASE).forEach(([k, b]) => { try { b.off && b.off(); } catch (e) {} delete BASE[k]; }); LIS.clear(); }

  function wrap(raw) {
    R.raw = raw;
    const W = Object.assign({}, raw);
    W.get = p => get(p);
    W.set = (p, v) => write(p, v, false);
    W.remove = p => write(p, null, false);
    W.update = (p, v) => p === "" ? rootUpdate(v) : write(p, v, true);
    W.on = (p, cb, err) => on(p, cb, err);
    ["push", "create", "query", "onQuery"].forEach(k => { if (raw[k]) W[k] = (p, ...a) => routed(rel(p)) ? fail(k, p) : raw[k](p, ...a); });
    return W;
  }

  /* ---------- migración ---------- */
  async function readOld() {
    const [banks, cards, bankfolders, ex, library] = await Promise.all(["banks", "cards", "bankfolders", "ex", "library"].map(k => g(k)));
    return { banks: banks || null, cards: cards || null, bankfolders: bankfolders || null, ex: ex || null, library: library || null };
  }
  const stampOf = ms => new Date(ms).toISOString().slice(0, 19).replace(/[:T]/g, "-");
  function buildNew(old) {
    const sets = {}, setq = {}, setx = {}, rep = { q: 0, ex: 0, pz: 0, preguntas: 0, huerfanas: 0, choque: [] };
    ents(old.banks).forEach(([id, b]) => { if (!b) return; sets[id] = headQ(b); const qs = {}; ents((old.cards || {})[id]).forEach(([cid, c]) => { if (c) { qs[cid] = qOf(c); rep.preguntas++; } }); if (Object.keys(qs).length) setq[id] = qs; rep.q++; });
    ents(old.cards).forEach(([id]) => { if (!(old.banks || {})[id]) rep.huerfanas++; });
    ents(old.ex).forEach(([id, e]) => { if (!e) return; if (sets[id]) { rep.choque.push(id); return; } const [h, b] = splitEx(e); sets[id] = h; setx[id] = b; rep.ex++; });
    ents(old.library).forEach(([id, n]) => { if (!n || n.type !== "pz") return; if (sets[id]) { rep.choque.push(id); return; } const [h, b] = splitPz(n); sets[id] = h; setx[id] = b; rep.pz++; });
    return { sets, setq, setx, setfolders: clone(old.bankfolders) || {}, rep };
  }
  function verify(old, back) {
    const d = [], S = back.sets || {}, Q = back.setq || {}, X = back.setx || {};
    ents(old.banks).forEach(([id, b]) => { if (!b) return;
      if (canonHead(toBank(S[id])) !== canonHead(b)) d.push("set " + id);
      const oc = (old.cards || {})[id] || {}, nq = Q[id] || {};
      if (Object.keys(oc).length !== Object.keys(nq).length) d.push("nº de fichas " + id);
      ents(oc).forEach(([cid, c]) => { if (!nq[cid] || !QM.igualLegacy(c, cardOf(nq[cid]))) d.push("ficha " + id + "/" + cid); }); });
    ents(old.ex).forEach(([id, e]) => { if (e && canonHead(toEx(S[id], X[id])) !== canonHead(e)) d.push("plantilla " + id); });
    ents(old.library).forEach(([id, n]) => { if (n && n.type === "pz" && canonHead(toLib(S[id], X[id])) !== canonHead(n)) d.push("plantilla antigua " + id); });
    if (canon(old.bankfolders) !== canon(back.setfolders)) d.push("carpetas");
    return d;
  }
  async function writeNew(N) {
    await R.raw.update("", { [TP("sets")]: Object.keys(N.sets).length ? N.sets : null, [TP("setq")]: Object.keys(N.setq).length ? N.setq : null,
      [TP("setx")]: Object.keys(N.setx).length ? N.setx : null, [TP("setfolders")]: Object.keys(N.setfolders || {}).length ? N.setfolders : null });
  }
  const clearNew = () => R.raw.update("", { [TP("sets")]: null, [TP("setq")]: null, [TP("setx")]: null, [TP("setfolders")]: null });
  async function migrate(ver) {
    const old = await readOld(), at = now(), N = buildNew(old), total = N.rep.q + N.rep.ex + N.rep.pz + Object.keys(N.setfolders).length;
    let bak = "";
    if (total) { bak = stampOf(at); await R.raw.set(TP("bak/" + bak), Object.assign({ at, ver: "0.33", motivo: "migracion-14" }, old)); }
    await writeNew(N);
    const back = { sets: await g("sets"), setq: await g("setq"), setx: await g("setx"), setfolders: await g("setfolders") };
    const diffs = verify(old, back);
    if (diffs.length) { console.error("VD Sets: la comprobación no cuadra", diffs); await clearNew(); R.mode = "old"; return { mode: "old", error: diffs, bak }; }
    const ids = {}; Object.keys(N.sets).forEach(k => { ids[k] = 1; }); const f = {}; Object.keys(N.setfolders).forEach(k => { f[k] = 1; });
    const st = { ok: true, at, ver, bak, sync: at, n: { q: N.rep.q, ex: N.rep.ex, pz: N.rep.pz, preguntas: N.rep.preguntas, carpetas: Object.keys(N.setfolders).length } };
    if (Object.keys(ids).length) st.ids = ids; if (Object.keys(f).length) st.f = f;
    if (N.rep.choque.length) st.choque = N.rep.choque;
    await R.raw.set(TP("mig14"), st); R.st = st; R.mode = "new";
    return { mode: "new", fresh: true, total, rep: N.rep, bak };
  }
  /* cambios hechos con la v0.33 (u otra versión antigua) después de migrar: lo que no se conocía (id nuevo) o es más reciente se pasa.
     Lo borrado en el formato nuevo no vuelve: su id ya es conocido y lo antiguo no es más reciente. */
  async function syncLate(st) {
    const since = st.sync || st.at || 0, known = Object.assign({}, st.ids || {}), knownF = Object.assign({}, st.f || {}); let n = 0, max = since;
    const [banks, ex, lib, S, BF, SF] = await Promise.all([g("banks"), g("ex"), g("library"), g("sets"), g("bankfolders"), g("setfolders")]), sets = S || {}, upd = {};
    const newer = (o, id) => (!known[id] && !sets[id]) || ((o.updatedAt || 0) > since && (!sets[id] || (sets[id].updatedAt || 0) < o.updatedAt));
    for (const [id, b] of ents(banks)) { if (!b) continue; max = Math.max(max, b.updatedAt || 0); if (!newer(b, id) || (sets[id] && sets[id].motor !== "q")) continue;
      const h = keepFrom(headQ(b), sets[id]); const cards = await g("cards/" + id), prev = await g("setq/" + id);
      upd[TP("sets/" + id)] = h; upd[TP("setq/" + id)] = qsMerge(cards || {}, prev); known[id] = 1; n++; }
    for (const [id, e] of ents(ex)) { if (!e) continue; max = Math.max(max, e.updatedAt || 0); if (!newer(e, id) || (sets[id] && sets[id].motor !== "ex")) continue;
      const [h, b] = splitEx(e); keepFrom(h, sets[id]); upd[TP("sets/" + id)] = h; upd[TP("setx/" + id)] = b; known[id] = 1; n++; }
    for (const [id, x] of ents(lib)) { if (!x || x.type !== "pz") continue; max = Math.max(max, x.updatedAt || 0); if (!newer(x, id) || (sets[id] && sets[id].motor !== "pz")) continue;
      const [h, b] = splitPz(x); keepFrom(h, sets[id]); upd[TP("sets/" + id)] = h; upd[TP("setx/" + id)] = b; known[id] = 1; n++; }
    let nf = 0; for (const [fid, f] of ents(BF)) if (f && !knownF[fid] && !(SF || {})[fid]) { upd[TP("setfolders/" + fid)] = f; knownF[fid] = 1; nf++; }   // carpetas nuevas
    if (n || nf) { upd[TP("mig14/ids")] = known; upd[TP("mig14/f")] = knownF; await R.raw.update("", upd); }
    if (max > since) await R.raw.update(TP("mig14"), { sync: max });
    return n;
  }
  async function boot(uid, ver) {
    reset(); R.T = `teachers/${uid}/`; R.uid = uid; R.mode = "boot";
    const st = await R.raw.get(TP("mig14")); R.st = st;
    if (st && st.ok) { R.mode = "new"; let late = 0; try { late = await syncLate(st); } catch (e) { console.error(e); } return { mode: "new", late }; }
    if (st && st.off) { R.mode = "old"; return { mode: "old", off: true }; }
    try { return await migrate(ver); } catch (e) { console.error(e); R.mode = "old"; try { await clearNew(); } catch (x) {} return { mode: "old", error: [String(e && e.message || e)] }; }
  }
  /* ↩ Deshacer: lo antiguo pasa a ser el estado actual de los sets; se guarda antes otra copia de lo antiguo */
  async function undo() {
    if (R.mode !== "new") return { ok: false };
    const [S, Q, X, F, L] = await Promise.all(["sets", "setq", "setx", "setfolders", "library"].map(k => g(k)));
    const old = await readOld(), at = now(), bak2 = stampOf(at) + "-antes-de-deshacer", nuevos = newOnly(Q);
    await R.raw.set(TP("bak/" + bak2), Object.assign({ at, ver: "0.37", motivo: "antes-de-deshacer" }, old, Object.keys(nuevos).length ? { setqNuevas: nuevos } : {}));      // 14C: también las preguntas de tipos nuevos
    const banks = {}, cards = {}, ex = {}, libUpd = {}, skipped = [];
    ents(S).forEach(([id, h]) => {
      if (h.motor === "q") { const b = toBank(h); NEWH.forEach(k => delete b[k]); ["vis", "comu", "de", "nx"].forEach(k => delete b[k]); banks[id] = b; const m = {}; ents((Q || {})[id]).forEach(([cid, q]) => { const c = cardOf(q); if (c) m[cid] = c; else skipped.push(h.titulo + " · " + (q.texto || cid)); }); if (Object.keys(m).length) cards[id] = m; }
      else if (h.motor === "ex") ex[id] = toEx(h, (X || {})[id]);
      else if (h.motor === "pz") libUpd[id] = toLib(h, (X || {})[id]);
    });
    ents(L).forEach(([id, n]) => { if (n && n.type === "pz" && !libUpd[id]) libUpd[id] = null; });
    const m = { [TP("banks")]: Object.keys(banks).length ? banks : null, [TP("cards")]: Object.keys(cards).length ? cards : null, [TP("ex")]: Object.keys(ex).length ? ex : null, [TP("bankfolders")]: F || null };
    ents(libUpd).forEach(([id, n]) => { m[TP("library/" + id)] = n; });
    await R.raw.update("", m);
    const st = Object.assign({}, R.st || {}, { ok: false, off: true, undoAt: at, bak2 }); await R.raw.set(TP("mig14"), st); R.st = st;
    resetSubs(); R.mode = "old";
    return { ok: true, skipped, bak2 };
  }
  /* 14C: las preguntas de tipos nuevos no caben en el formato v0.33. «Deshacer» no las borra (siguen en setq) y «Volver al formato nuevo»
     las devuelve a sus sets (mismos ids) después de pasar otra vez lo antiguo; los sets borrados mientras tanto no vuelven. */
  const newOnly = Q => { const o = {}; ents(Q).forEach(([sid, qs]) => ents(qs).forEach(([qid, q]) => { if (q && !cardOf(q)) (o[sid] = o[sid] || {})[qid] = q; })); return o; };
  async function remigrate(ver) {                                                   // tras «Deshacer»: volver al formato nuevo desde lo antiguo
    if (R.mode !== "old") return { mode: R.mode };
    const keep = newOnly(await g("setq"));
    await clearNew(); await R.raw.set(TP("mig14"), null); resetSubs();
    const r = await migrate(ver);
    if (r && r.mode === "new" && Object.keys(keep).length) {
      const S = await g("sets") || {}, Q = await g("setq") || {}, up = {}; let n = 0;
      ents(keep).forEach(([sid, qs]) => { const h = S[sid]; if (!h || h.motor !== "q") return; const have = Q[sid] || {};
        ents(qs).forEach(([qid, q]) => { if (have[qid]) return; up[TP("setq/" + sid + "/" + qid)] = q; n++; });
        const all = Object.assign({}, have); ents(qs).forEach(([qid, q]) => { if (!all[qid]) all[qid] = q; });
        up[TP("sets/" + sid + "/nx")] = vals(all).filter(q => !cardOf(q)).length; });
      if (n) await R.raw.update("", up);
      r.nuevas = n;
    }
    return r;
  }
  async function backups() { const b = await R.raw.get(TP("bak")) || {}; return Object.keys(b).sort().reverse().map(k => ({ k, at: b[k].at, motivo: b[k].motivo })); }
  async function backupData(k) { return R.raw.get(TP("bak/" + k)); }
  function reset() { resetSubs(); R.mode = "off"; R.T = ""; R.uid = ""; R.st = null; }

  return { wrap, boot, undo, remigrate, backups, backupData, reset, mode: () => R.mode, status: () => clone(R.st),
    _raw: () => R.raw, _conv: { headQ, toBank, splitEx, toEx, splitPz, toLib, canonHead, buildNew, verify, keepFrom, KEEP } };
})();
