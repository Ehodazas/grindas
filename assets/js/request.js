/*
 * Užklausa: kontekstas iš paslaugų, skaičiuoklės ir pavyzdžių, tikrinimas, laiško paruošimas.
 * Kol config.js → request.endpoint tuščias, svetainė pati nieko neišsiunčia ir to nežada.
 */
(function () {
  "use strict";
  var cfg = window.GRINDAS_CONFIG, biz = cfg.business, req = cfg.request || {};
  function $(id) { return document.getElementById(id); }
  var form = $("requestForm");
  if (!form) return;
  var el = form.elements, parseNum = window.GrindasCalc.parseNum;
  var live = !!req.endpoint;
  var serviceTouched = false, areaTouched = false, sample = "";
  var calcService = { kiemas: "kiemai", ivaziavimas: "kiemai", takas: "takai", terasa: "takai" };

  Object.keys(cfg.services).forEach(function (k) {
    var o = document.createElement("option");
    o.value = k; o.textContent = cfg.services[k];
    el.service.appendChild(o);
  });
  el.service.value = "kita";
  if (live) {
    $("reqSubmit").textContent = "Siųsti užklausą";
    $("reqPhotos").hidden = false;
    $("reqHow").textContent = "Kiemo nuotraukos padeda tiksliau įvertinti darbus.";
  }

  /* ---------- Kontekstas ---------- */

  function quote() { return window.GrindasQuote || {}; }
  function calcOn() { return !!quote().rows && el.useCalc.checked; }

  function sync() {
    var q = quote(), on = calcOn();
    $("reqCalc").hidden = !q.rows;
    $("reqCalc").classList.toggle("is-off", !on);
    if (q.rows) {
      var brief = ["Darbai", "Plotas", "Danga", "Preliminari kaina su PVM"];
      $("reqCalcText").textContent = q.rows.filter(function (r) { return brief.indexOf(r[0]) >= 0; }).map(function (r) { return r[1]; }).join(" · ");
    }
    if (on && !serviceTouched) el.service.value = calcService[q.use] || "klojimas";
    if (!areaTouched) el.area.value = on && q.area ? String(Math.round(q.area * 10) / 10).replace(".", ",") : "";
    $("reqSample").hidden = !sample;
    $("reqSampleText").textContent = sample ? "Patiko pavyzdys: " + sample : "";
    refresh();
  }
  document.addEventListener("grindas:quote", sync);

  /* data-request="calc" – iš skaičiuoklės, kitaip paslaugos raktas; data-sample – patikęs pavyzdys */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-request]");
    if (!a) return;
    var key = a.getAttribute("data-request");
    if (key === "calc") {
      serviceTouched = areaTouched = false;
      el.useCalc.checked = true;
    } else {
      el.service.value = key;
      serviceTouched = true;
      // Kitos paslaugos užklausoje skaičiuoklės kaina klaidintų, todėl ją lankytojas prideda pats.
      if (a.hasAttribute("data-sample")) sample = a.getAttribute("data-sample");
      else el.useCalc.checked = false;
    }
    sync();
  });
  document.querySelectorAll("[data-calc]").forEach(function (a) {
    a.addEventListener("click", function () { serviceTouched = false; el.useCalc.checked = true; sync(); });
  });
  el.useCalc.addEventListener("change", sync);
  el.service.addEventListener("change", function () { serviceTouched = true; });
  el.area.addEventListener("input", function () { areaTouched = !!el.area.value.trim(); });
  $("reqSampleClear").addEventListener("click", function () { sample = ""; sync(); el.service.focus(); });

  /* ---------- Tikrinimas ---------- */

  function contactOk(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || (/^\+?[\d\s()-]+$/.test(v) && v.replace(/\D/g, "").length >= 8);
  }
  var rules = {
    name: function (v) { return v ? "" : "Įrašykite vardą"; },
    contact: function (v) {
      if (!v) return "Įrašykite telefoną arba el. paštą";
      return contactOk(v) ? "" : "Patikrinkite, pvz., +370 600 00000 arba vardas@gmail.com";
    },
    place: function (v) { return v ? "" : "Įrašykite miestą ar gyvenvietę"; },
    area: function (v) { return !v || parseNum(v) > 0 ? "" : "Įrašykite skaičių, pvz., 60, arba palikite tuščią"; }
  };
  function check(k) {
    var msg = rules[k](el[k].value.trim());
    $(k === "area" ? "err-rqarea" : "err-" + k).textContent = msg;
    el[k].setAttribute("aria-invalid", msg ? "true" : "false");
    return !msg;
  }
  Object.keys(rules).forEach(function (k) {
    el[k].addEventListener("blur", function () { if (el[k].value.trim()) check(k); });
    el[k].addEventListener("input", function () { if (el[k].getAttribute("aria-invalid") === "true") check(k); });
  });
  function photosOk() {
    if (!live) return true;
    var files = Array.prototype.slice.call(el.photos.files), msg = "";
    if (files.length > req.maxPhotos) msg = "Pasirinkite ne daugiau kaip " + req.maxPhotos + " nuotraukas";
    else if (files.some(function (f) { return f.size > req.maxPhotoMb * 1048576; })) msg = "Viena nuotrauka gali būti iki " + req.maxPhotoMb + " MB";
    $("err-photos").textContent = msg;
    return !msg;
  }

  /* ---------- Laiškas ---------- */

  function val(k) { return el[k].value.trim(); }
  function letter() {
    var t = ["Laba diena,", "", "norėčiau gauti sąmatą.", "", "Ko reikia: " + cfg.services[el.service.value], "Objekto vieta: " + val("place")];
    if (val("area")) t.push("Plotas: " + val("area") + " m²");
    if (sample) t.push("Patikęs pavyzdys: " + sample);
    if (val("comment")) t.push("Komentaras: " + val("comment"));
    if (calcOn()) {
      t.push("", "Skaičiuoklės duomenys:");
      quote().rows.forEach(function (r) { t.push("- " + r[0] + ": " + r[1]); });
    }
    return t.concat(["", "Vardas: " + val("name"), "Kontaktas: " + val("contact")]).join("\n");
  }
  function mailto() {
    return "mailto:" + biz.email + "?subject=" + encodeURIComponent("Užklausa: " + cfg.services[el.service.value] + ", " + val("place")) +
      "&body=" + encodeURIComponent(letter());
  }
  // Pakeitus duomenis jau parengtas tekstas atnaujinamas, kad nebūtų išsiųstas senas.
  function refresh() {
    if ($("reqLetter").hidden) return;
    $("reqText").value = letter();
    $("reqOpen").href = mailto();
  }
  form.addEventListener("input", refresh);
  form.addEventListener("change", refresh);

  function show(title, text, withLetter) {
    $("reqResultTitle").textContent = title;
    $("reqResultText").textContent = text;
    $("reqLetter").hidden = !withLetter;
    $("copyStatus").textContent = "";
    refresh();
    $("reqResult").hidden = false;
    $("reqResult").focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = Object.keys(rules).filter(function (k) { return !check(k); });
    if (!photosOk()) bad.push("photos");
    if (bad.length) { el[bad[0]].focus(); return; }
    if (!live) {
      show("Laiškas paruoštas, bet dar neišsiųstas",
        "Atsidariusioje el. pašto programoje paspauskite „Siųsti“. Jei ji neatsidarė, nukopijuokite tekstą arba skambinkite " + biz.phone.replace(/ /g, "\u00a0") + "." +
        (cfg.demo ? " Demonstracinis adresas " + biz.email + " neveikia, todėl laiškas nebus pristatytas." : ""), true);
      window.location.href = mailto();
      return;
    }
    var btn = $("reqSubmit"), fd = new FormData();
    if (btn.disabled) return;
    btn.disabled = true;
    btn.textContent = "Siunčiama…";
    ["name", "contact", "place", "area", "comment"].forEach(function (k) { fd.append(k, val(k)); });
    fd.append("service", cfg.services[el.service.value]);
    fd.append("message", letter());
    Array.prototype.forEach.call(el.photos.files, function (f) { fd.append("photos", f); });
    fetch(req.endpoint, { method: "POST", body: fd, headers: { Accept: "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      show("Užklausa išsiųsta", "Susisieksime jūsų nurodytu kontaktu ir suderinsime apžiūrą.", false);
    }).catch(function () {
      show("Užklausos išsiųsti nepavyko", "Bandykite dar kartą, nukopijuokite tekstą arba skambinkite " + biz.phone + ".", true);
    }).then(function () {
      btn.disabled = false;
      btn.textContent = "Siųsti užklausą";
    });
  });

  $("reqCopy").addEventListener("click", function () {
    var ta = $("reqText");
    function done(ok) {
      $("copyStatus").textContent = ok ? "Nukopijuota" : "Nepavyko. Pažymėkite tekstą ir nukopijuokite.";
      if (!ok) ta.select();
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(ta.value).then(function () { done(true); }, function () { done(false); });
    } else { ta.select(); done(document.execCommand("copy")); }
  });

  sync();
})();
