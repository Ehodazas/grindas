/*
 * Skaičiuoklės testai. Paleidimas (reikia Node 18+):
 *   node --test tests/
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

globalThis.window = {};
require(path.join(__dirname, "..", "assets", "js", "config.js"));
const cfg = globalThis.window.GRINDAS_CONFIG;
const C = require(path.join(__dirname, "..", "assets", "js", "calc.js")).create(cfg);

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const base = { shape: "rect", a: 12, b: 7, ca: 5, cb: 3, use: "kiemas", material: "betonines", pattern: "eglute", color: "pilka", prep: true, curbs: true, waste: 10 };

test("skaičių įvestis: kablelis, tarpai, netinkamos reikšmės", () => {
  assert.equal(C.parseNum("7,5"), 7.5);
  assert.equal(C.parseNum(" 12 "), 12);
  assert.equal(C.parseNum("12.25"), 12.25);
  assert.equal(C.parseNum("1 200"), 1200);
  for (const bad of ["", "abc", "12m", "-3", "1e3", "7,5,2", "12.", ",5", null, undefined, NaN, Infinity]) {
    assert.ok(Number.isNaN(C.parseNum(bad)), `turėjo būti NaN: ${bad}`);
  }
});

test("stačiakampio plotas ir perimetras", () => {
  assert.deepEqual(C.geometry("rect", 12, 7), { area: 84, perimeter: 38 });
  const g = C.geometry("rect", 7.5, 3.2);
  close(g.area, 24); close(g.perimeter, 21.4);
});

test("L formos plotas: A × B − a × b", () => {
  assert.equal(C.geometry("l", 12, 7, 5, 3).area, 69);
  close(C.geometry("l", 10, 6, 9.5, 5.5).area, 7.75);
  close(C.geometry("l", 8.4, 6.2, 2.1, 1.7).area, 8.4 * 6.2 - 2.1 * 1.7);
});

test("L formos perimetras lygus apgaubiančio stačiakampio perimetrui", () => {
  // Kraštinės einant aplink: (A−a) + b + a + (B−b) + A + B = 2(A+B)
  const A = 12, B = 7, a = 5, b = 3;
  const walked = (A - a) + b + a + (B - b) + A + B;
  assert.equal(C.geometry("l", A, B, a, b).perimeter, walked);
  assert.equal(walked, 38);
});

test("validacija: kraštinių ribos", () => {
  assert.ok(C.validate({ ...base, a: NaN }).errors.a);
  assert.ok(C.validate({ ...base, a: 0.9 }).errors.a);
  assert.ok(C.validate({ ...base, a: 60.1 }).errors.a);
  assert.deepEqual(C.validate({ ...base, a: 1, b: 4 }).errors, {});
  assert.deepEqual(C.validate({ ...base, a: 60, b: 30 }).errors, {});
});

test("validacija: stačiakampiui išpjovos laukai nesvarbūs", () => {
  const v = C.validate({ ...base, shape: "rect", ca: NaN, cb: 99 });
  assert.deepEqual(v.errors, {});
  assert.equal(v.form, "");
});

test("validacija: L formos išpjova turi būti bent 0,5 m mažesnė", () => {
  assert.ok(C.validate({ ...base, shape: "l", a: 10, b: 6, ca: 10, cb: 2 }).errors.ca);
  assert.ok(C.validate({ ...base, shape: "l", a: 10, b: 6, ca: 9.6, cb: 2 }).errors.ca);
  assert.equal(C.validate({ ...base, shape: "l", a: 10, b: 6, ca: 9.5, cb: 2 }).errors.ca, undefined);
  assert.ok(C.validate({ ...base, shape: "l", a: 10, b: 6, ca: 3, cb: 6 }).errors.cb);
  assert.ok(C.validate({ ...base, shape: "l", a: 10, b: 6, ca: 0.4, cb: 2 }).errors.ca);
});

test("validacija: per mažas ir per didelis plotas", () => {
  assert.match(C.validate({ ...base, a: 1.5, b: 2 }).form, /Mažesnius nei 4/);
  assert.equal(C.validate({ ...base, a: 2, b: 2 }).form, "");          // lygiai 4 m²
  assert.match(C.validate({ ...base, a: 60, b: 40 }).form, /individualiai/);
  assert.equal(C.validate({ ...base, a: 50, b: 40 }).form, "");        // lygiai 2000 m²
  assert.equal(C.validate({ ...base, shape: "l", a: 3, b: 3, ca: 2, cb: 2.5 }).form, "");          // 9 − 5 = 4 m², riba leidžiama
  assert.match(C.validate({ ...base, shape: "l", a: 3, b: 3, ca: 2.5, cb: 2.2 }).form, /Mažesnius nei 4/); // 9 − 5,5 = 3,5 m²
});

test("medžiagų kiekis su atsarga ir vienetai", () => {
  const e = C.estimate(base);
  close(e.qtyM2, 84 * 1.1);
  assert.equal(e.pieces, 4620);                 // 92,4 m² / 0,02 m²
  const slabs = C.estimate({ ...base, material: "ploksciu", pattern: "tiesi", color: "sviesi", waste: 5 });
  close(slabs.qtyM2, 88.2);
  assert.equal(slabs.pieces, Math.ceil(88.2 / 0.24)); // 368
  assert.equal(slabs.pieces, 368);
});

test("atsarga ribojama 3–15 %", () => {
  assert.equal(C.estimate({ ...base, waste: 40 }).waste, 15);
  assert.equal(C.estimate({ ...base, waste: 0 }).waste, 3);
  assert.equal(C.estimate({ ...base, waste: NaN }).waste, 3);
});

test("ranka patikrintas pavyzdys: kiemas 12 × 7 m, pilkos trinkelės, eglutė", () => {
  // medžiaga: 11 × 92,4 = 1016,4 → 1020;  17 × 92,4 = 1570,8 → 1570
  // klojimas: 15 × 1,15 × 84 = 1449 → 1450;  22 × 1,15 × 84 = 2125,2 → 2130
  // pagrindas: 16 × 84 = 1344 → 1340;  24 × 84 = 2016 → 2020
  // borteliai: 14 × 38 = 532 → 530;  22 × 38 = 836 → 840
  // organizavimas: 150–300
  const e = C.estimate(base);
  assert.deepEqual(e.items.map(i => [i.key, i.low, i.high]), [
    ["material", 1020, 1570], ["labor", 1450, 2130], ["prep", 1340, 2020], ["curbs", 530, 840], ["mob", 150, 300]
  ]);
  assert.equal(e.low, 4490);
  assert.equal(e.high, 6860);
});

test("L forma skaičiuoja pagal 69 m², borteliai pagal 38 m", () => {
  const e = C.estimate({ ...base, shape: "l" });
  assert.equal(e.area, 69);
  const labor = e.items.find(i => i.key === "labor");
  assert.equal(labor.low, Math.round(15 * 1.15 * 69 / 10) * 10);
  const curbs = e.items.find(i => i.key === "curbs");
  assert.equal(curbs.low, 530);
});

test("be pagrindo ir be bortelių šių eilučių nėra", () => {
  const e = C.estimate({ ...base, prep: false, curbs: false });
  assert.deepEqual(e.items.map(i => i.key), ["material", "labor", "mob"]);
});

test("visos kombinacijos: suma lygi eilučių sumai, nuo ≤ iki, apvalinta iki 10 €", () => {
  let n = 0;
  for (const use of Object.keys(cfg.uses))
    for (const material of Object.keys(cfg.materials))
      for (const pattern of cfg.materials[material].patterns)
        for (const color of Object.keys(cfg.materials[material].colors))
          for (const prep of [true, false])
            for (const curbs of [true, false])
              for (const shape of ["rect", "l"]) {
                const s = { ...base, use, material, pattern, color, prep, curbs, shape };
                const e = C.estimate(s);
                const sumL = e.items.reduce((t, i) => t + i.low, 0);
                const sumH = e.items.reduce((t, i) => t + i.high, 0);
                assert.equal(e.low, sumL); assert.equal(e.high, sumH);
                assert.ok(e.low > 0 && e.low <= e.high);
                e.items.forEach(i => { assert.ok(i.low <= i.high, i.key); assert.equal(i.low % 10, 0); assert.equal(i.high % 10, 0); });
                // medžiaga skaičiuojama nuo kiekio su atsarga, klojimas — nuo ploto
                const m = cfg.materials[material], u = cfg.uses[use];
                const matLow = Math.round(m.price[0] * u.materialFactor * m.colors[color].factor * e.qtyM2 / 10) * 10;
                assert.equal(e.items[0].low, matLow);
                const labLow = Math.round(u.labor[0] * m.laborFactor * cfg.patterns[pattern].laborFactor * e.area / 10) * 10;
                assert.equal(e.items[1].low, labLow);
                n++;
              }
  assert.ok(n > 300, `patikrinta kombinacijų: ${n}`);
});

test("pastaba apie minimalų užsakymą mažiems darbams", () => {
  assert.equal(C.estimate({ ...base, a: 2, b: 2, prep: false, curbs: false }).belowMinimum, true);
  assert.equal(C.estimate(base).belowMinimum, false);
});

test("sluoksniai: kasimo gylis lygus sluoksnių sumai", () => {
  const t = C.layerStack("takas", "smelis");
  assert.deepEqual(t.layers.map(l => l.key), ["pavers", "bedding", "aggregate"]);
  assert.deepEqual(t.depth, [6 + 3 + 15, 6 + 5 + 20]);   // 24–31 cm
  assert.equal(t.geotextile, false);
  const d = C.layerStack("ivaziavimas", "molis");
  assert.deepEqual(d.layers.map(l => l.key), ["pavers", "bedding", "aggregate", "sand"]);
  assert.deepEqual(d.depth, [8 + 3 + 25 + 10, 8 + 5 + 35 + 15]); // 46–63 cm
  assert.equal(d.geotextile, true);
});

test("sluoksniai: sunkesnė apkrova ir prastesnis gruntas niekada nesumažina gylio", () => {
  const loads = ["takas", "kiemas", "ivaziavimas"], soils = ["smelis", "priemolis", "molis"];
  for (const s of soils) for (let i = 1; i < loads.length; i++) {
    const a = C.layerStack(loads[i - 1], s).depth, b = C.layerStack(loads[i], s).depth;
    assert.ok(b[0] >= a[0] && b[1] >= a[1], `${loads[i]} ${s}`);
  }
  for (const l of loads) for (let i = 1; i < soils.length; i++) {
    const a = C.layerStack(l, soils[i - 1]).depth, b = C.layerStack(l, soils[i]).depth;
    assert.ok(b[0] >= a[0] && b[1] >= a[1], `${l} ${soils[i]}`);
  }
});

test("nuoroda: užkoduoti pasirinkimai atkuriami tokie pat", () => {
  const plans = [
    { ...base, mode: "dims", a: 10, b: 8, prep: "nezinau", materials: true, waste: undefined },
    { ...base, mode: "dims", shape: "l", a: 12.5, b: 7, ca: 5, cb: 3, use: "ivaziavimas", material: "klinkeris", pattern: "pintine", color: "ruda", prep: false, curbs: false, materials: false, waste: undefined },
    { ...base, mode: "m2", area: 62.5, material: "nezinau", prep: true, materials: true, waste: undefined }
  ];
  for (const p of plans) {
    const d = C.decodePlan(Object.fromEntries(new URLSearchParams(C.encodePlan(p))));
    for (const k of ["mode", "use", "material", "prep", "curbs", "materials"]) assert.equal(d[k], p[k], k);
    if (p.mode === "m2") assert.equal(d.area, p.area); else for (const k of ["shape", "a", "b"]) assert.equal(d[k], p[k], k);
    assert.deepEqual([C.quote(d).low, C.quote(d).high], [C.quote(p).low, C.quote(p).high]);
  }
});

test("nuoroda: senos planuoklio nuorodos veikia, sugadintos atmetamos", () => {
  const ok = { planas: "1", f: "r", a: "10", b: "8", u: "kiemas", m: "betonines", r: "eglute", c: "grafitas", p: "1", k: "1", w: "10" };
  assert.equal(C.quote(C.decodePlan(ok)).status, "ok");
  assert.equal(C.decodePlan({}), null);
  for (const bad of [{ planas: "0" }, { m: "auksas" }, { u: "kosmodromas" }, { a: "abc" }, { a: "999" }, { pl: "-5" }, { pl: "99999" }]) assert.equal(C.decodePlan({ ...ok, ...bad }), null, JSON.stringify(bad));
  assert.equal(C.decodePlan({ ...ok, m: "ploksciu", r: "eglute", c: "raudona" }).pattern, "tiesi");
});

const q = { ...base, mode: "m2", area: 60, prep: "nezinau", materials: true, waste: undefined, curbs: false };

test("skaičiuoklė: būsenos tuščia, klaidinga, individuali, tinkama", () => {
  assert.equal(C.quote({ ...q, area: NaN, areaEmpty: true }).status, "empty");
  for (const a of [NaN, 0, -4]) assert.equal(C.quote({ ...q, area: a }).status, "invalid");
  for (const a of [3, 2001]) { const r = C.quote({ ...q, area: a }); assert.equal(r.status, "individual"); assert.equal(r.low, undefined); }
  assert.equal(C.quote({ ...q, use: "ivaziavimas", material: "ploksciu", pattern: "tiesi", color: "sviesi" }).status, "individual");
  assert.equal(C.quote(q).status, "ok");
});

test("skaičiuoklė: kaina už m² ir tas pats rezultatas įvedus matmenis", () => {
  const r = C.quote(q);
  assert.deepEqual(r.perM2, [Math.round(r.low / 60), Math.round(r.high / 60)]);
  const d = C.quote({ ...q, mode: "dims", shape: "rect", a: 10, b: 6 });
  assert.deepEqual([d.low, d.high], [r.low, r.high]);
});

test("skaičiuoklė: be medžiagų nėra dangos eilutės, borteliams imamas darbo įkainis", () => {
  const w = C.quote({ ...q, curbs: true }), n = C.quote({ ...q, curbs: true, materials: false });
  assert.ok(!n.items.some(i => i.key === "material"));
  const m = w.items.find(i => i.key === "material"), c = (x) => x.items.find(i => i.key === "curbs");
  assert.equal(w.low - n.low, m.low + c(w).low - c(n).low);
  assert.ok(n.high < w.high);
});

test("skaičiuoklė: danga „nezinau“ apima kiekvieną tinkamą dangą, pagrindas „nezinau“ = reikia ruošti", () => {
  for (const use of Object.keys(cfg.uses)) {
    const u = C.quote({ ...q, use, material: "nezinau", curbs: true });
    assert.equal(u.low, u.items.reduce((t, i) => t + i.low, 0));
    for (const [m, mat] of Object.entries(cfg.materials)) {
      if ((mat.notFor || []).includes(use)) continue;
      for (const pattern of mat.patterns) {
        const r = C.quote({ ...q, use, material: m, pattern, color: Object.keys(mat.colors)[0], curbs: true });
        assert.ok(u.low <= r.low && u.high >= r.high, use + " " + m + " " + pattern);
      }
    }
  }
  assert.equal(C.quote(q).low, C.quote({ ...q, prep: true }).low);
  assert.ok(C.quote({ ...q, prep: false }).high < C.quote(q).high);
});

test("perimetras iš ploto: takas pagal tipinį plotį, kita pagal 3 : 2", () => {
  close(C.measure({ ...q, area: 24, use: "takas" }).perimeter, 2 * (20 + 1.2));
  close(C.measure({ ...q, area: 54 }).perimeter, 30);
});

test("skaičių formatas sutampa su lt-LT", () => {
  for (const [v, d] of [[0, 0], [999, 0], [3140, 0], [1234567, 0], [62.5, 1], [1234.56, 2], [84, 2]]) {
    assert.equal(C.fmtNum(v, d), v.toLocaleString("lt-LT", { minimumFractionDigits: d, maximumFractionDigits: d }), String(v));
  }
});
