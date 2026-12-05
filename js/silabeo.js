/* VD Manager · Silabeo automático del español.
   Formato de la ruleta: sílabas separadas por "-" y la tónica entre corchetes: "ca-[mión]".
   Silabeo.split("camión") -> { syl: "ca-[mión]", doubt: false, reasons: [] }
   Se marcan como dudosos: iu/ui (ciudad), h entre vocales (prohibir), k/w (extranjerismos), caracteres raros.
   Las palabras de una expresión ("cuarto de baño") se silabean por separado. */
(function (root) {
  "use strict";
  const ACC = "áéíóú";
  const STRONG = "aeoáéó";
  const isV = c => "aeiouáéíóúü".includes(c);
  const lower = s => s.toLowerCase();
  const INSEP = ["pr","br","tr","dr","cr","kr","gr","fr","pl","bl","cl","kl","gl","fl"];

  // Divide la palabra en unidades: letras sueltas o dígrafos (ch, ll, rr, qu/gu + e/i).
  function units(w) {
    const l = lower(w), out = [];
    for (let i = 0; i < l.length; ) {
      const two = l.slice(i, i + 2), nx = l[i + 2] || "";
      let n = 1, kind;
      if (two === "ch" || two === "ll" || two === "rr") { n = 2; kind = "C"; }
      else if ((two === "qu" || two === "gu") && "eiéí".includes(nx)) { n = 2; kind = "C"; }
      else if (l[i] === "y") { kind = (i + 1 < l.length && isV(l[i + 1])) || (i > 0 && !isV(l[i - 1]) && i + 1 < l.length) ? "C" : (i === l.length - 1 ? "V" : "C"); }
      else kind = isV(l[i]) ? "V" : "C";
      out.push({ t: w.slice(i, i + n), l: l.slice(i, i + n), k: kind });
      i += n;
    }
    return out;
  }
  const strong = u => STRONG.includes(u.l) || "íú".includes(u.l);   // í/ú acentuadas forman hiato
  const weak = u => !strong(u);

  function splitWord(w) {
    const reasons = [];
    if (!w) return { syl: "", doubt: false, reasons };
    if (!/^[a-záéíóúüñ]+$/i.test(w)) reasons.push("caracteres");
    if (/[kw]/i.test(w)) reasons.push("extranjerismo");
    const us = units(w);
    // 1) núcleos vocálicos
    const groups = []; // {type:"V"|"C", us:[]}
    for (const u of us) {
      const last = groups[groups.length - 1];
      if (u.k === "V" && last && last.type === "V") {
        const prev = last.us[last.us.length - 1];
        const hiato = strong(prev) && strong(u);
        if (hiato) groups.push({ type: "V", us: [u] });   // hiato seguro (tilde en í/ú o dos vocales fuertes): no se marca
        else {
          last.us.push(u);
          if (weak(prev) && weak(u) && last.us.length === 2 && prev.l !== "ü" && prev.l !== "y" && u.l !== "y") reasons.push("iu-ui");
        }
      } else if (u.k === "C" && last && last.type === "C") last.us.push(u);
      else groups.push({ type: u.k, us: [u] });
    }
    // h intercalada entre vocales: dudoso (prohibir, ahumar…)
    for (let i = 1; i < groups.length - 1; i++)
      if (groups[i].type === "C" && groups[i].us.length === 1 && groups[i].us[0].l === "h" && groups[i - 1].type === "V" && groups[i + 1].type === "V") reasons.push("h");
    return finish(w, rebuild(groups), reasons);
  }

  // 2) Reparto de consonantes entre núcleos y formación de sílabas.
  function rebuild(groups) {
    const syls = [];
    let pending = ""; // consonantes iniciales de la sílaba en curso
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi];
      if (g.type === "V") {
        syls.push(pending + g.us.map(u => u.t).join(""));
        pending = "";
        continue;
      }
      const cs = g.us;
      if (!syls.length) { pending += cs.map(u => u.t).join(""); continue; }        // consonantes iniciales
      if (gi === groups.length - 1) { syls[syls.length - 1] += cs.map(u => u.t).join(""); continue; } // finales
      const pair = (a, b) => INSEP.includes(a.l + b.l);
      let keep;
      if (cs.length === 1) keep = 0;
      else if (cs.length === 2) keep = pair(cs[0], cs[1]) ? 0 : 1;
      else if (cs.length === 3) keep = pair(cs[1], cs[2]) ? 1 : 2;
      else keep = 2;
      syls[syls.length - 1] += cs.slice(0, keep).map(u => u.t).join("");
      pending = cs.slice(keep).map(u => u.t).join("");
    }
    if (pending) { if (syls.length) syls[syls.length - 1] += pending; else syls.push(pending); }
    return syls;
  }

  function stressIndex(syls, w) {
    const n = syls.length;
    for (let i = 0; i < n; i++) if ([...lower(syls[i])].some(c => ACC.includes(c))) return i;
    if (n === 1) return 0;
    const lastCh = lower(w).slice(-1);
    return ("aeiouns".includes(lastCh)) ? n - 2 : n - 1;
  }

  function finish(w, syls, reasons) {
    if (!syls.length || !syls.some(s => [...lower(s)].some(isV))) { reasons.push("sin-vocal"); return { syl: w, doubt: true, reasons }; }
    const st = stressIndex(syls, w);
    const syl = syls.map((s, i) => i === st ? "[" + s + "]" : s).join("-");
    const uniq = [...new Set(reasons)];
    return { syl, doubt: uniq.length > 0, reasons: uniq };
  }

  function split(text) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    const parts = words.map(splitWord);
    return {
      syl: parts.map(p => p.syl).join(" "),
      doubt: parts.some(p => p.doubt),
      reasons: [...new Set(parts.flatMap(p => p.reasons))]
    };
  }
  // "ca-[mión]" -> "ca-mión"  (para mostrar sin corchetes)
  const plain = s => String(s || "").replace(/[\[\]]/g, "");

  const api = { split, plain };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Silabeo = api;
})(typeof window !== "undefined" ? window : globalThis);
