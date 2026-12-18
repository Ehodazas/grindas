/*
 * GRINDAS — skaičiuoklės skaičiavimai (be DOM).
 * Veikia naršyklėje (window.GrindasCalc) ir Node (require(...).create(config)) — testai: tests/calc.test.js
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = { create: factory };
  } else {
    root.GrindasCalc = factory(root.GRINDAS_CONFIG);
  }
})(typeof self !== "undefined" ? self : this, function (cfg) {
  "use strict";

  /* "7,5" → 7.5; neigiami, tušti, su raidėmis ar 1e3 → NaN */
  function parseNum(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    var s = String(v == null ? "" : v).trim().replace(/\s/g, "").replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
    return parseFloat(s);
  }

  /*
   * Stačiakampis: A × B.
   * L forma: A × B stačiakampis be kampo a × b.
   * L formos perimetras lygus apgaubiančio stačiakampio perimetrui 2(A + B),
   * nes išpjovos dvi kraštinės (a ir b) pakeičia dvi pašalintas atkarpas.
   */
  function geometry(shape, a, b, ca, cb) {
    var area = shape === "l" ? a * b - ca * cb : a * b;
    return { area: area, perimeter: 2 * (a + b) };
  }

  /*
   * Plotas ir perimetras. mode "m2": žinomas tik plotas, perimetras įvertinamas pagal sąlyginį
   * stačiakampį 3 : 2 (takui – pagal tipinį plotį), nes nuo jo priklauso bortelių ilgis.
   */
  function measure(s) {
    if (s.mode !== "m2") return geometry(s.shape, s.a, s.b, s.ca, s.cb);
    var b = s.use === "takas" ? Math.min(cfg.limits.pathWidth, Math.sqrt(s.area)) : Math.sqrt(s.area / 1.5);
    return { area: s.area, perimeter: 2 * (s.area / b + b), a: s.area / b, b: b };
  }

  /* Grąžina { errors: { laukas: tekstas }, form: "bendra klaida" } */
  function validate(s) {
    var L = cfg.limits, e = {};
    if (s.mode === "m2") {
      if (isNaN(s.area) || s.area <= 0) return { errors: { area: "Įveskite plotą skaičiumi, pvz., 60" }, form: "" };
      return { errors: {}, form: sizeNote(s.area) };
    }
    function side(key, label) {
      var v = s[key];
      if (isNaN(v)) e[key] = "Įveskite skaičių, pvz. 7,5";
      else if (v < L.minSide) e[key] = label + " turi būti bent " + L.minSide + " m";
      else if (v > L.maxSide) e[key] = label + " negali viršyti " + L.maxSide + " m";
    }
    side("a", "Ilgis");
    side("b", "Plotis");
    if (s.shape === "l") {
      ["ca", "cb"].forEach(function (k) {
        var v = s[k];
        if (isNaN(v)) e[k] = "Įveskite skaičių, pvz. 3";
        else if (v < 0.5) e[k] = "Išpjova turi būti bent 0,5 m";
      });
      if (!e.ca && !e.a && s.ca > s.a - 0.5) e.ca = "Turi būti bent 0,5 m mažesnė už ilgį A";
      if (!e.cb && !e.b && s.cb > s.b - 0.5) e.cb = "Turi būti bent 0,5 m mažesnė už plotį B";
    }
    var form = "";
    if (!Object.keys(e).length) {
      var g = geometry(s.shape, s.a, s.b, s.ca, s.cb);
      form = sizeNote(g.area);
    }
    return { errors: e, form: form };
  }

  function sizeNote(area) {
    var L = cfg.limits;
    if (area < L.minArea) return "Mažesnius nei " + L.minArea + " m² darbus įvertiname individualiai.";
    if (area > L.maxArea) return "Didesnius nei " + fmtNum(L.maxArea) + " m² plotus įvertiname individualiai.";
    return "";
  }

  function roundTo(v) { var r = cfg.roundTo || 1; return Math.round(v / r) * r; }
  function clampWaste(w) {
    w = Number(w);
    if (!isFinite(w)) w = cfg.limits.minWaste;
    return Math.min(cfg.limits.maxWaste, Math.max(cfg.limits.minWaste, w));
  }

  /* 1234.5 → "1 234,5" (lt-LT). Be Intl: pirmas jo iškvietimas telefone stabdo įvedimą apie 0,2 s. */
  function fmtNum(v, d) {
    var p = v.toFixed(d || 0).split(".");
    return p[0].replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (p[1] ? "," + p[1] : "");
  }

  /*
   * Kainos logika:
   *  medžiaga  = kaina €/m² × paskirties koef. × spalvos koef. × kiekis su atsarga (m²)
   *  klojimas  = kaina €/m² × medžiagos koef. × rašto koef. × plotas (be atsargos)
   *  pagrindas = kaina €/m² × plotas (jei pasirinkta)
   *  borteliai = kaina €/m × perimetras (jei pasirinkta)
   *  + fiksuotos organizavimo išlaidos
   * Kiekviena eilutė apvalinama iki cfg.roundTo, suma — apvalintų eilučių suma.
   */
  function estimate(s) {
    var use = cfg.uses[s.use];
    var mat = cfg.materials[s.material];
    var pat = cfg.patterns[s.pattern];
    var col = mat.colors[s.color];
    if (!use || !mat || !pat || !col) throw new Error("Nežinomas pasirinkimas");
    var g = measure(s);
    var waste = clampWaste(s.waste == null ? pat.waste : s.waste);
    var qtyM2 = g.area * (1 + waste / 100);
    var unitArea = mat.unit.l * mat.unit.w;
    var pieces = Math.ceil(qtyM2 / unitArea - 1e-9);

    var items = [];
    var mf = use.materialFactor * col.factor;
    if (s.materials !== false) items.push({
      key: "material",
      label: mat.label + ", " + col.label.toLowerCase() + " (" + fmtNum(qtyM2, 1) + " m²)",
      low: roundTo(mat.price[0] * mf * qtyM2),
      high: roundTo(mat.price[1] * mf * qtyM2)
    });
    var lf = mat.laborFactor * pat.laborFactor;
    items.push({
      key: "labor",
      label: "Klojimas: " + pat.label.toLowerCase() + ", pjovimas, siūlės",
      low: roundTo(use.labor[0] * lf * g.area),
      high: roundTo(use.labor[1] * lf * g.area)
    });
    if (s.prep) {
      items.push({
        key: "prep",
        label: "Pagrindo paruošimas: kasimas, išvežimas, skalda",
        low: roundTo(use.groundPrep[0] * g.area),
        high: roundTo(use.groundPrep[1] * g.area)
      });
    }
    if (s.curbs) {
      var curb = s.materials === false ? cfg.curbs.laborPrice : cfg.curbs.price;
      items.push({
        key: "curbs",
        label: cfg.curbs.label + " (" + fmtNum(g.perimeter, 1) + " m)",
        low: roundTo(curb[0] * g.perimeter),
        high: roundTo(curb[1] * g.perimeter)
      });
    }
    items.push({ key: "mob", label: cfg.mobilization.label, low: cfg.mobilization.price[0], high: cfg.mobilization.price[1] });

    var low = 0, high = 0;
    items.forEach(function (it) { low += it.low; high += it.high; });
    return {
      area: g.area, perimeter: g.perimeter, waste: waste,
      qtyM2: qtyM2, pieces: pieces, items: items, low: low, high: high,
      belowMinimum: high < cfg.minimumOrder
    };
  }

  /*
   * Skaičiuoklės rezultatas.
   * status: "empty" (plotas neįvestas) | "invalid" (klaida lauke) | "individual" (nepatikima skaičiuoti) | "ok".
   * Danga "nezinau": intervalas apima visas šiam darbui tinkamas dangas (pirmoji spalva, visi raštai).
   * Pagrindas "nezinau": skaičiuojama, kad jį reikia ruošti.
   */
  function quote(s) {
    if (s.mode === "m2" && s.areaEmpty) return { status: "empty" };
    var v = validate(s);
    if (Object.keys(v.errors).length) return { status: "invalid", errors: v.errors };
    if (v.form) return { status: "individual", reason: v.form, area: measure(s).area };
    var full = {}; Object.keys(s).forEach(function (k) { full[k] = s[k]; });
    full.prep = s.prep !== false && s.prep !== "no";
    var est;
    if (s.material === "nezinau") {
      Object.keys(cfg.materials).forEach(function (m) {
        var mat = cfg.materials[m];
        if (mat.notFor && mat.notFor.indexOf(s.use) >= 0) return;
        mat.patterns.forEach(function (p) {
          full.material = m; full.pattern = p; full.color = Object.keys(mat.colors)[0]; full.waste = null;
          var e = estimate(full);
          if (!est) { est = e; return; }
          e.items.forEach(function (it, i) {
            est.items[i].low = Math.min(est.items[i].low, it.low);
            est.items[i].high = Math.max(est.items[i].high, it.high);
          });
        });
      });
      est.items.forEach(function (it) {
        if (it.key === "material") it.label = "Danga: nuo betoninių iki klinkerio trinkelių";
        if (it.key === "labor") it.label = "Klojimas, pjovimas, siūlės";
      });
      est.low = est.items.reduce(function (t, i) { return t + i.low; }, 0);
      est.high = est.items.reduce(function (t, i) { return t + i.high; }, 0);
      est.belowMinimum = est.high < cfg.minimumOrder;
    } else {
      var chosen = cfg.materials[s.material];
      if (chosen.notFor && chosen.notFor.indexOf(s.use) >= 0) return { status: "individual", reason: chosen.notForNote, area: measure(s).area };
      est = estimate(full);
    }
    est.status = "ok";
    est.perM2 = [Math.round(est.low / est.area), Math.round(est.high / est.area)];
    return est;
  }

  /*
   * Sluoksnių rinkinys pagal apkrovą ir gruntą (cm, nuo–iki).
   * Iš viršaus: trinkelės, išlyginamasis sluoksnis, skalda, [smėlis, jei gruntas prastas]. Kasimo gylis = jų suma.
   */
  function layerStack(loadKey, soilKey) {
    var L = cfg.layers.loads[loadKey], S = cfg.layers.soils[soilKey];
    if (!L || !S) throw new Error("Nežinoma apkrova ar gruntas");
    var stack = [
      { key: "pavers", cm: L.pavers.slice() },
      { key: "bedding", cm: L.bedding.slice() },
      { key: "aggregate", cm: L.base.slice() }
    ];
    if (S.sand) stack.push({ key: "sand", cm: S.sand.slice() });
    var depth = stack.reduce(function (t, l) { return [t[0] + l.cm[0], t[1] + l.cm[1]]; }, [0, 0]);
    return { layers: stack, depth: depth, geotextile: S.geotextile };
  }

  /*
   * Nuoroda su skaičiuoklės pasirinkimais, kad įmonė atidariusi matytų tą patį variantą.
   * Asmens duomenų čia nėra. Senos planuoklio nuorodos (be "pl", "d") veikia toliau.
   */
  function encodePlan(s) {
    var num = function (v) { return String(Math.round(v * 100) / 100); };
    var q = [["planas", "1"]];
    if (s.mode === "m2") q.push(["pl", num(s.area)]);
    else {
      q.push(["f", s.shape === "l" ? "l" : "r"], ["a", num(s.a)], ["b", num(s.b)]);
      if (s.shape === "l") q.push(["ca", num(s.ca)], ["cb", num(s.cb)]);
    }
    q.push(["u", s.use], ["m", s.material], ["r", s.pattern], ["c", s.color],
           ["p", s.prep === "nezinau" ? "x" : s.prep && s.prep !== "no" ? "1" : "0"], ["k", s.curbs ? "1" : "0"], ["d", s.materials === false ? "0" : "1"]);
    return q.map(function (kv) { return kv[0] + "=" + encodeURIComponent(kv[1]); }).join("&");
  }

  /* Priima objektą { raktas: reikšmė }. Grąžina būseną arba null, jei nuoroda netinkama. */
  function decodePlan(o) {
    if (!o || o.planas !== "1" || !cfg.uses[o.u]) return null;
    var unknown = o.m === "nezinau", mat = cfg.materials[unknown ? Object.keys(cfg.materials)[0] : o.m];
    if (!mat) return null;
    var s = {
      mode: o.pl != null ? "m2" : "dims", area: parseNum(o.pl),
      shape: o.f === "l" ? "l" : "rect",
      a: parseNum(o.a), b: parseNum(o.b),
      ca: o.f === "l" ? parseNum(o.ca) : 4, cb: o.f === "l" ? parseNum(o.cb) : 3,
      use: o.u, material: unknown ? "nezinau" : o.m,
      pattern: mat.patterns.indexOf(o.r) >= 0 ? o.r : mat.patterns[0],
      color: mat.colors[o.c] ? o.c : Object.keys(mat.colors)[0],
      prep: o.p === "x" ? "nezinau" : o.p !== "0", curbs: o.k !== "0", materials: o.d !== "0"
    };
    var v = validate(s);
    if (Object.keys(v.errors).length || v.form) return null;
    return s;
  }

  return { measure: measure, quote: quote, parseNum: parseNum, geometry: geometry, validate: validate, estimate: estimate, fmtNum: fmtNum, clampWaste: clampWaste, layerStack: layerStack, encodePlan: encodePlan, decodePlan: decodePlan };
});
