/*
 * Kainos skaičiuoklė: formos būsena, rezultatas ir pagalbinis dangos vaizdas.
 * Skaičiavimai – calc.js. Rezultatą kitoms dalims (užklausai, apatinei juostai) praneša įvykis "grindas:quote".
 */
(function () {
  "use strict";
  var cfg = window.GRINDAS_CONFIG;
  var P = window.Paving;
  var Calc = window.GrindasCalc;
  var parseNum = Calc.parseNum, fmtNum = Calc.fmtNum;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(id) { return document.getElementById(id); }
  function fmtEur(v) { return fmtNum(v, 0) + " €"; }

  var form = $("plannerForm");
  if (!form) return;
  var svg = $("plannerSvg");

  var state = {
    mode: "m2", area: NaN, areaEmpty: true, shape: "rect", a: NaN, b: NaN, ca: NaN, cb: NaN,
    use: "kiemas", material: "betonines", materials: true, pattern: "perrisimas", color: "pilka", prep: "nezinau", curbs: true
  };
  var shown = { a: 9, b: 6, ca: 3, cb: 2, shape: "rect" }; // geometrija, kuri šiuo metu nupiešta
  var patSeq = 0, visualReady = false;
  var touched = {}; // laukai, kuriuos lankytojas pats pildė ar pasirinko

  function chip(container, name, value, label, checked, extraHtml) {
    var l = document.createElement("label");
    l.className = "chip";
    l.innerHTML = '<input type="radio" name="' + name + '" value="' + value + '"' + (checked ? " checked" : "") + '>' +
      (extraHtml || "") + "<span>" + label + "</span>";
    container.appendChild(l);
  }
  function buildUse() {
    Object.keys(cfg.uses).forEach(function (k) { chip($("useChips"), "use", k, cfg.uses[k].label, k === state.use); });
  }
  function buildMaterials() {
    var c = $("materialChips");
    Object.keys(cfg.materials).forEach(function (k) { chip(c, "material", k, cfg.materials[k].label, k === state.material); });
    chip(c, "material", "nezinau", "Nežinau", state.material === "nezinau");
  }
  function buildPatterns() {
    var c = document.getElementById("patternChips");
    c.innerHTML = "";
    var m = cfg.materials[state.material];
    if (!m) return;
    m.patterns.forEach(function (k) {
      var id = "pp-" + k + "-" + state.material;
      var mini = '<svg class="chip-pat" viewBox="0 0 1.2 0.6" aria-hidden="true"><defs></defs><rect width="1.2" height="0.6" fill="url(#' + id + ')"/></svg>';
      chip(c, "pattern", k, cfg.patterns[k].label, k === state.pattern, mini);
      var defs = c.lastChild.querySelector("defs");
      defs.appendChild(P.createPattern({ id: id, pattern: k, unit: { l: m.unit.l * 0.9, w: m.unit.w * 0.9 }, colors: ["#b9b7b0", "#aeaca5"], joint: "#6d6f6c" }));
    });
  }
  function buildColors() {
    var c = document.getElementById("colorChips");
    c.innerHTML = "";
    var m = cfg.materials[state.material];
    if (!m) return;
    Object.keys(m.colors).forEach(function (k) {
      var col = m.colors[k];
      var stops = col.hex.map(function (h, i) {
        var a = (i / col.hex.length) * 100, b = ((i + 1) / col.hex.length) * 100;
        return h + " " + a + "% " + b + "%";
      }).join(", ");
      var l = document.createElement("label");
      l.className = "swatch";
      l.innerHTML = '<input type="radio" name="color" value="' + k + '"' + (k === state.color ? " checked" : "") + '>' +
        '<span class="sw" style="background:linear-gradient(90deg,' + stops + ')"></span><span class="sw-label">' + col.label + "</span>";
      c.appendChild(l);
    });
  }

  /* Raštai ir spalvos priklauso nuo dangos; miniatiūros braižomos tik atvėrus „Tikslinti“ */
  function syncLook() {
    var m = cfg.materials[state.material];
    if (!m) return;
    if (m.patterns.indexOf(state.pattern) < 0) state.pattern = m.patterns[0];
    if (!m.colors[state.color]) state.color = Object.keys(m.colors)[0];
    if ($("calcMore").open) { buildPatterns(); buildColors(); }
  }

  function readForm() {
    var fd = new FormData(form);
    state.use = fd.get("use") || state.use;
    state.material = fd.get("material") || state.material;
    state.materials = fd.get("materials") !== "no";
    state.prep = fd.get("prep") === "nezinau" ? "nezinau" : fd.get("prep") === "yes";
    state.curbs = !!fd.get("curbs");
    state.shape = fd.get("shape");
    state.area = parseNum(fd.get("area"));
    state.areaEmpty = !String(fd.get("area")).trim();
    ["a", "b", "ca", "cb"].forEach(function (k) { state[k] = parseNum(fd.get(k)); });
  }

  /* ---------- Vaizdas: braižomas tik atvėrus „Tikslinti“ ---------- */

  var gGrid, gFill, gCut, gEdge, gDims, defs, clipPath;

  function initSvg() {
    svg.innerHTML = "";
    defs = P.el("defs", {}, svg);
    var grid = P.el("pattern", { id: "pv-grid", patternUnits: "userSpaceOnUse", width: 1, height: 1 }, defs);
    P.el("path", { d: "M1 0H0V1", fill: "none", "class": "pv-gridline" }, grid);
    var cp = P.el("clipPath", { id: "pv-clip" }, defs);
    clipPath = P.el("path", {}, cp);
    P.el("rect", { x: -50, y: -50, width: 200, height: 200, fill: "url(#pv-grid)", "class": "pv-bg" }, svg);
    gCut = P.el("g", { "class": "pv-cut" }, svg);
    gFill = P.el("g", { "clip-path": "url(#pv-clip)" }, svg);
    gEdge = P.el("path", { "class": "pv-edge", fill: "none" }, svg);
    gDims = P.el("g", { "class": "pv-dims" }, svg);
  }

  function shapePath(d) {
    if (d.shape === "l") {
      return "M0 0H" + (d.a - d.ca) + "V" + d.cb + "H" + d.a + "V" + d.b + "H0Z";
    }
    return "M0 0H" + d.a + "V" + d.b + "H0Z";
  }

  function drawGeometry(d) {
    var big = Math.max(d.a, d.b);
    var pad = Math.max(1.4, big * 0.13);
    var fs = Math.max(0.28, big * 0.034);
    svg.setAttribute("viewBox", [-pad, -pad, d.a + pad * 2, d.b + pad * 2].map(function (v) { return v.toFixed(3); }).join(" "));
    var path = shapePath(d);
    clipPath.setAttribute("d", path);
    gEdge.setAttribute("d", path);
    gEdge.setAttribute("stroke-width", state.curbs ? Math.max(0.1, big * 0.009) : Math.max(0.03, big * 0.003));
    gEdge.classList.toggle("has-curbs", state.curbs);

    gCut.innerHTML = "";
    if (d.shape === "l") {
      P.el("rect", { x: d.a - d.ca, y: 0, width: d.ca, height: d.cb, "class": "pv-house" }, gCut);
      var t = P.el("text", { x: d.a - d.ca / 2, y: d.cb / 2, "class": "pv-house-label", "font-size": fs, "text-anchor": "middle", "dominant-baseline": "middle" }, gCut);
      t.textContent = d.ca > 2.2 && d.cb > 1 ? "Namas" : "";
    }

    gDims.innerHTML = "";
    var off = pad * 0.5;
    var opt = { fontSize: fs, tick: fs * 0.6 };
    P.dimension(gDims, 0, d.b + off, d.a, d.b + off, "A " + P.fmtM(d.a), opt);
    P.dimension(gDims, -off, 0, -off, d.b, "B " + P.fmtM(d.b), opt);
    if (d.shape === "l") {
      P.dimension(gDims, d.a - d.ca, -off, d.a, -off, "a " + P.fmtM(d.ca), opt);
      P.dimension(gDims, d.a + off, 0, d.a + off, d.cb, "b " + P.fmtM(d.cb), opt);
    }
    // mastelio juosta 1 m
    var sb = P.el("g", { "class": "pv-scale" }, gDims);
    var sx = d.a + pad * 0.2 - 1, sy = d.b + pad * 0.85;
    if (big > 25) {
      P.el("rect", { x: d.a - 5, y: sy - fs * 0.25, width: 5, height: fs * 0.25 }, sb);
      var st = P.el("text", { x: d.a - 2.5, y: sy - fs * 0.5, "font-size": fs * 0.8, "text-anchor": "middle" }, sb);
      st.textContent = "5 m";
    } else {
      P.el("rect", { x: sx, y: sy - fs * 0.25, width: 1, height: fs * 0.25 }, sb);
      var st2 = P.el("text", { x: sx + 0.5, y: sy - fs * 0.5, "font-size": fs * 0.8, "text-anchor": "middle" }, sb);
      st2.textContent = "1 m";
    }
  }

  var tweenId = 0;
  function animateGeometry(target) {
    var from = { a: shown.a, b: shown.b, ca: shown.ca, cb: shown.cb };
    var shapeChanged = target.shape !== shown.shape;
    if (shapeChanged && target.shape === "l" && shown.shape !== "l") { from.ca = 0.001; from.cb = 0.001; }
    shown.shape = target.shape;
    var id = ++tweenId;
    if (reduceMotion) { assign(target); drawGeometry(shownWithShape()); return; }
    var t0 = performance.now(), dur = 240;
    function step(now) {
      if (id !== tweenId) return;
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      shown.a = from.a + (target.a - from.a) * e;
      shown.b = from.b + (target.b - from.b) * e;
      shown.ca = from.ca + (target.ca - from.ca) * e;
      shown.cb = from.cb + (target.cb - from.cb) * e;
      drawGeometry(shownWithShape());
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function assign(t) { shown.a = t.a; shown.b = t.b; shown.ca = t.ca; shown.cb = t.cb; }
  function shownWithShape() { return { shape: shown.shape, a: shown.a, b: shown.b, ca: shown.ca, cb: shown.cb }; }

  var currentFillKey = "";
  function drawFill() {
    var v = visualChoice(), key = v.material + v.color + v.pattern;
    if (key === currentFillKey) return;
    currentFillKey = key;
    var id = "pv-pat-" + (++patSeq);
    var pat = P.fromConfig(id, v.material, v.color, v.pattern);
    defs.appendChild(pat);
    var r = P.el("rect", { x: -1, y: -1, width: 70, height: 70, fill: "url(#" + id + ")", "class": "pv-fill" }, gFill);
    var olds = Array.prototype.slice.call(gFill.querySelectorAll(".pv-fill")).filter(function (n) { return n !== r; });
    if (reduceMotion || !olds.length) {
      cleanup();
    } else {
      r.classList.add("is-entering");
      // eslint-disable-next-line no-unused-expressions
      r.getBoundingClientRect();
      r.classList.remove("is-entering");
      setTimeout(cleanup, 240);
    }
    function cleanup() {
      olds.forEach(function (o) {
        var pid = (o.getAttribute("fill").match(/#([^)]+)/) || [])[1];
        o.remove();
        var pe = pid && document.getElementById(pid);
        if (pe) pe.remove();
      });
    }
  }

  /* Kol danga nepasirinkta, vaizde rodoma sąlyginė pilka danga */
  function visualChoice() {
    if (cfg.materials[state.material]) return { material: state.material, color: state.color, pattern: state.pattern };
    return { material: "betonines", color: "pilka", pattern: "perrisimas" };
  }
  function visualGeometry() {
    if (state.mode === "dims") return { shape: state.shape, a: state.a, b: state.b, ca: state.ca, cb: state.cb };
    var m = Calc.measure(state);
    return { shape: "rect", a: m.a, b: m.b, ca: 1, cb: 1 };
  }
  function drawVisual() {
    if (!$("calcMore").open) return;
    if (!visualReady) { visualReady = true; initSvg(); drawGeometry(shownWithShape()); }
    drawFill();
    if (quote.status === "ok") animateGeometry(visualGeometry());
    var known = cfg.materials[state.material];
    $("plannerSvgDesc").textContent = (known ? known.label + ", raštas: " + cfg.patterns[state.pattern].label.toLowerCase() + "." : "Danga dar nepasirinkta, rodoma sąlyginė.") +
      (state.mode === "m2" ? " Forma sąlyginė, pagal įvestą plotą." : "") + " Vaizdas padeda išsirinkti, tai ne techninis projektas.";
  }

  /* ---------- Rezultatas ---------- */

  var quote = { status: "empty" };
  var dimKeys = function () { return ["a", "b"].concat(state.shape === "l" ? ["ca", "cb"] : []); };

  function getQuote() {
    if (state.mode === "dims") {
      var vals = dimKeys().map(function (k) { return form.elements[k].value.trim(); });
      var bad = vals.some(function (v) { return v && isNaN(parseNum(v)); });
      if (!bad && vals.some(function (v) { return !v; })) return { status: "empty" };
    }
    return Calc.quote(state);
  }

  function showErrors(errors) {
    ["area", "a", "b", "ca", "cb"].forEach(function (k) {
      var msg = (touched[k] && form.elements[k].value.trim() && errors[k]) || "";
      $("err-" + k).textContent = msg;
      form.elements[k].setAttribute("aria-invalid", msg ? "true" : "false");
    });
  }

  var priceAnim;
  function setPrice(text) {
    var el = $("priceBig");
    if (el.textContent === text) return;
    el.textContent = text;
    if (reduceMotion || !el.animate) return;
    if (priceAnim) priceAnim.cancel(); // greitai keičiant pasirinkimus ankstesnis perėjimas nutraukiamas
    priceAnim = el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
  }

  function upper(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function inText() {
    var names = {
      material: "danga su atsarga pjovimui", labor: "klojimas ir siūlės", prep: "kasimas, grunto išvežimas, skaldos pagrindas",
      curbs: (state.materials ? "borteliai" : "bortelių montavimas") + " (apie " + fmtNum(quote.perimeter) + " m)", mob: "technikos atvežimas"
    };
    return upper(quote.items.map(function (it) { return names[it.key]; }).join(", ")) + ".";
  }
  function outText() {
    var o = [];
    if (!state.materials) o.push(state.curbs ? "trinkelės ir borteliai" : "trinkelės");
    if (state.prep === false) o.push("pagrindo paruošimas");
    if (!state.curbs) o.push("borteliai");
    return upper(o.concat(["latakai ir šulinėliai", "senos dangos ardymas", "laiptai", "atraminės sienelės", "vejos atkūrimas"]).join(", ")) + ".";
  }
  function assumeText() {
    var a = [];
    if (state.prep === "nezinau") a.push("Laikome, kad pagrindą reikia ruošti.");
    if (state.material === "nezinau") a.push("Danga nepasirinkta, todėl intervalas apima nuo betoninių iki klinkerio trinkelių. Pasirinkus dangą jis susiaurės.");
    if (known() && !(touched.pattern && touched.color)) {
      a.push("Spalva: " + cfg.materials[state.material].colors[state.color].label.toLowerCase() + ", raštas: " + cfg.patterns[state.pattern].label.toLowerCase() + ". Kiti gali kainuoti daugiau.");
    }
    if (state.mode === "m2" && state.curbs) a.push("Bortelių ilgis įvertintas pagal plotą. Įvedus ilgį ir plotį, jis bus tikslesnis.");
    if (cfg.uses[state.use].note) a.push(cfg.uses[state.use].note);
    if (quote.belowMinimum) a.push("Mažiems darbams kaina dažnai tariama individualiai, nes technikos atvežimas sudaro didelę dalį.");
    a.push("Skaičiuojama įprastam gruntui ir patogiam privažiavimui.");
    return a.join(" ");
  }
  function known() { return !!cfg.materials[state.material]; }
  function fmtArea(v) { return fmtNum(v, v % 1 ? 1 : 0) + " m²"; }

  function fillBreakdown() {
    if (quote.status !== "ok") return;
    var tb = $("estimateBody");
    tb.innerHTML = "";
    quote.items.forEach(function (it) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<th scope="row"></th><td>' + fmtEur(it.low) + "</td><td>" + fmtEur(it.high) + "</td>";
      tr.firstChild.textContent = it.label;
      tb.appendChild(tr);
    });
    $("tLow").textContent = fmtEur(quote.low);
    $("tHigh").textContent = fmtEur(quote.high);
  }

  function render() {
    readForm();
    var lForm = state.shape === "l";
    if (lForm && state.mode !== "dims") setMode("dims");
    form.querySelector(".l-only").hidden = !lForm;
    $("patternRow").hidden = $("colorRow").hidden = !known();

    quote = getQuote();
    showErrors(quote.errors || {});
    var ok = quote.status === "ok";
    $("quoteBox").setAttribute("data-status", quote.status);
    $("quoteScope").hidden = $("breakdown").hidden = !ok;
    if (ok) {
      setPrice(fmtNum(quote.low) + " – " + fmtEur(quote.high));
      $("priceM2").textContent = quote.perM2[0] + "–" + quote.perM2[1] + " € už m², plotas " + fmtArea(quote.area);
      $("quoteMsg").textContent = "";
      $("qIn").textContent = inText();
      $("qOut").textContent = outText();
      $("qAssume").textContent = assumeText();
      if ($("breakdown").open) fillBreakdown();
    } else {
      setPrice({ empty: "Įveskite plotą", invalid: "Kaina neapskaičiuota", individual: "Tik individualiai" }[quote.status]);
      $("priceM2").textContent = "";
      $("quoteMsg").textContent = {
        empty: state.mode === "dims" ? "Kaina atsiras įvedus visus matmenis." : "Užtenka apytikslio skaičiaus.",
        invalid: "Ankstesnė suma nebegalioja. Pataisykite pažymėtą lauką arba palikite užklausą be skaičiuoklės.",
        individual: quote.reason + " Palikite užklausą, pasirinkimus perkelsime."
      }[quote.status];
    }
    drawVisual();
    markQuick();
    remember();
    publish();
  }

  /* ---------- Ryšys su užklausa ---------- */

  function describe() {
    // spalva ir raštas rašomi tik tada, kai lankytojas juos pats pasirinko
    var m = cfg.materials[state.material], dims = "", look = "";
    if (m && touched.color) look += ", " + m.colors[state.color].label.toLowerCase();
    if (m && touched.pattern) look += ", raštas: " + cfg.patterns[state.pattern].label.toLowerCase();
    if (state.mode === "dims") {
      dims = " (" + (state.shape === "l" ? "L forma " : "") + P.fmtM(state.a) + " × " + P.fmtM(state.b) +
        (state.shape === "l" ? ", be kampo " + P.fmtM(state.ca) + " × " + P.fmtM(state.cb) : "") + ")";
    }
    var rows = [
      ["Darbai", cfg.uses[state.use].label],
      ["Plotas", fmtArea(quote.area) + (dims || ", apytiksliai")],
      ["Danga", m ? m.label + look : "dar nežinau"],
      ["Medžiagos", state.materials ? "perka įmonė" : "perku pats"],
      ["Pagrindas", state.prep === "nezinau" ? "nežinau" : state.prep ? "reikia ruošti" : "jau paruoštas"],
      ["Borteliai", state.curbs ? "taip" : "ne"]
    ];
    if (quote.status === "ok") {
      rows.push(["Preliminari kaina su PVM", fmtNum(quote.low) + " – " + fmtEur(quote.high) + (cfg.demo ? " (demonstraciniai įkainiai)" : "")]);
      rows.push(["Pasirinkimai skaičiuoklėje", location.origin + location.pathname + "?" + Calc.encodePlan(state) + "#skaiciuokle"]);
    }
    return rows;
  }
  function publish() {
    var ok = quote.status === "ok", usable = ok || quote.status === "individual";
    window.GrindasQuote = {
      status: quote.status, use: state.use, area: usable ? quote.area : null,
      price: ok ? fmtNum(quote.low) + " – " + fmtEur(quote.high) : "", rows: usable ? describe() : null
    };
    // Pranešama iškart: laukiant kadro, sustabdytoje kortelėje užklausoje ir juostoje liktų nebegaliojanti kaina.
    document.dispatchEvent(new CustomEvent("grindas:quote"));
  }

  /* ---------- Įvykiai ---------- */

  function setMode(mode) {
    state.mode = mode;
    form.querySelector('[data-mode="m2"]').hidden = mode !== "m2";
    form.querySelector('[data-mode="dims"]').hidden = mode !== "dims";
    $("modeToggle").textContent = mode === "dims" ? "Įvesti tik plotą m²" : "Įvesti ilgį ir plotį";
  }
  $("modeToggle").addEventListener("click", function () {
    var dims = state.mode !== "dims";
    if (!dims) { // L forma turi prasmę tik su matmenimis; jau žinomas plotas perkeliamas
      if (quote.area) form.elements.area.value = String(Math.round(quote.area * 10) / 10).replace(".", ",");
      form.querySelector('input[name="shape"][value="rect"]').checked = true;
    }
    setMode(dims ? "dims" : "m2");
    render();
    form.elements[dims ? "a" : "area"].focus();
  });
  form.addEventListener("input", function (ev) {
    var n = ev.target.name;
    if (n === "material") { state.material = ev.target.value; syncLook(); }
    if (n === "pattern") state.pattern = ev.target.value;
    if (n === "color") state.color = ev.target.value;
    touched[n] = true;
    render();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  $("breakdown").addEventListener("toggle", fillBreakdown);
  $("calcMore").addEventListener("toggle", function () { syncLook(); drawVisual(); });

  var pvFigure = document.querySelector(".pv-figure");
  document.querySelectorAll(".pv-view").forEach(function (btn) {
    btn.addEventListener("click", function () {
      pvFigure.classList.toggle("is-iso", btn.getAttribute("data-view") === "iso");
      document.querySelectorAll(".pv-view").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
    });
  });

  /* Dažni plotai: vienas paspaudimas vietoj rašymo */
  var quick = Array.prototype.slice.call(form.querySelectorAll("[data-area]"));
  function markQuick() { quick.forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.dataset.area) === state.area)); }); }
  quick.forEach(function (b) {
    b.addEventListener("click", function () { form.elements.area.value = b.dataset.area; touched.area = true; render(); });
  });

  /* Pasirinkimai išlieka pereinant į paslaugų puslapius ir atgal (tik šiame naršyklės skirtuke).
     Saugomi tik pasirinkimai, o kaina visada suskaičiuojama iš naujo. */
  var KEY = "grindas-calc", ready = false;
  function remember() {
    if (!ready) return;
    var v = {};
    new FormData(form).forEach(function (x, k) { v[k] = x; });
    try { sessionStorage.setItem(KEY, JSON.stringify({ v: v, mode: state.mode, touched: touched })); } catch (e) { /* saugykla išjungta */ }
  }
  function saved() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }

  /* Paslaugų mygtukai perkelia darbų tipą į skaičiuoklę */
  document.querySelectorAll("[data-calc]").forEach(function (a) {
    a.addEventListener("click", function () {
      var use = a.getAttribute("data-calc");
      if (!use) return;
      form.querySelector('input[name="use"][value="' + use + '"]').checked = true;
      render();
    });
  });

  /* Nuoroda su pasirinkimais užpildo skaičiuoklę */
  var shared = null;
  try {
    var o = {};
    new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; });
    shared = Calc.decodePlan(o);
  } catch (e) { shared = null; }
  var past = shared ? null : saved();
  if (shared) ["use", "material", "pattern", "color"].forEach(function (k) { state[k] = shared[k]; });
  else if (past && past.v) {
    if (cfg.uses[past.v.use]) state.use = past.v.use;
    if (cfg.materials[past.v.material] || past.v.material === "nezinau") state.material = past.v.material;
    if (cfg.patterns[past.v.pattern]) state.pattern = past.v.pattern;
    if (past.v.color) state.color = past.v.color; // netinkamą dangai spalvą pakeis syncLook
  }
  // mygtukas iš paslaugos puslapio: ./?darbai=takas#skaiciuokle
  var wanted = new URLSearchParams(location.search).get("darbai");
  if (wanted && cfg.uses[wanted]) state.use = wanted;

  buildUse(); buildMaterials(); syncLook();

  if (shared) {
    var pick = function (n, v) { form.querySelector('input[name="' + n + '"][value="' + v + '"]').checked = true; };
    setMode(shared.mode);
    pick("shape", shared.shape);
    pick("materials", shared.materials ? "yes" : "no");
    pick("prep", shared.prep === "nezinau" ? "nezinau" : shared.prep ? "yes" : "no");
    (shared.mode === "m2" ? ["area"] : ["a", "b"].concat(shared.shape === "l" ? ["ca", "cb"] : [])).forEach(function (k) {
      form.elements[k].value = String(shared[k]).replace(".", ",");
    });
    form.elements.curbs.checked = shared.curbs;
    touched.pattern = shared.pattern !== "perrisimas";
    touched.color = shared.color !== "pilka";
    $("planShared").hidden = false;
  } else if (past && past.v) {
    ["area", "a", "b", "ca", "cb"].forEach(function (k) { if (past.v[k]) form.elements[k].value = past.v[k]; });
    ["shape", "materials", "prep"].forEach(function (k) {
      var n = Array.prototype.filter.call(form.querySelectorAll('input[name="' + k + '"]'), function (x) { return x.value === past.v[k]; })[0];
      if (n) n.checked = true;
    });
    form.elements.curbs.checked = !!past.v.curbs;
    if (past.mode === "dims") setMode("dims");
    touched = past.touched || {};
  }
  ready = true;
  render();
})();
