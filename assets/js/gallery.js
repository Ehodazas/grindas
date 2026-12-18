/*
 * Dangų pavyzdžiai arba tikri darbai (config.js → gallery, projects), nuotraukų didinimas.
 * Pagrindiniame puslapyje rodomi trys, darbai.html – visi. Filtras ir „prieš ir po“ atsiranda tik turint tikrų darbų.
 */
(function () {
  "use strict";
  var cfg = window.GRINDAS_CONFIG, IMG = "assets/img/photos/", FILTER_FROM = 6;
  var list = document.getElementById("projects"), box = document.getElementById("lightbox");
  if (!list || !box) return;
  var all = list.getAttribute("data-gallery") === "all";
  var real = !!(cfg.projects && cfg.projects.length), items = real ? cfg.projects : cfg.gallery;
  if (!all) items = items.slice(0, 3);
  if (!items.length) return;
  function $(id) { return document.getElementById(id); }
  function make(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function src(name, w) { return IMG + name + "-" + w + ".webp"; }
  function note(it) { return it.note || [it.place, it.area && it.area + " m²"].filter(Boolean).join(", "); }

  if (real) {
    $("works-title").textContent = "Atlikti darbai";
    if (all) document.title = "Atlikti darbai — " + cfg.business.name;
    $("worksNote").textContent = "Mūsų įrengti kiemai, įvažiavimai ir takai.";
  }

  /* ---------- Kortelės ---------- */
  var shots = []; // visos didinamos nuotraukos iš eilės

  function photo(it, name, alt, sizes, label) {
    var b = make("button", "project-photo"), im = document.createElement("img"), i = shots.length;
    b.type = "button";
    b.setAttribute("aria-label", label);
    // darbai.html pirmosios nuotraukos matomos iškart, todėl jų įkėlimas neatidedamas
    if (all && i < 3) { if (!i) im.fetchPriority = "high"; } else im.loading = "lazy";
    im.decoding = "async"; im.alt = alt; im.width = it.w; im.height = it.h; im.sizes = sizes;
    if (it.pos) im.style.objectPosition = it.pos;
    if (it.max !== 800) im.srcset = src(name, 800) + " 800w, " + src(name, 1200) + " 1200w";
    im.src = src(name, 800);
    b.appendChild(im);
    shots.push({ it: it, name: name, alt: alt, btn: b, thumb: im });
    b.addEventListener("click", function () { open(i); });
    return b;
  }

  /* „Prieš ir po“: tik kai įrašytos abi tikros nuotraukos (projects → before) */
  function compare(it) {
    var d = make("div", "compare"), r = document.createElement("input");
    [["after", it.img, "Po darbų"], ["before", it.before, "Prieš darbus"]].forEach(function (x) {
      var im = document.createElement("img");
      im.src = src(x[1], 800); im.alt = x[2] + ": " + it.title; im.width = it.w; im.height = it.h; im.loading = "lazy"; im.className = "compare-" + x[0];
      d.appendChild(im);
    });
    d.appendChild(make("span", "compare-tag is-before", "Prieš"));
    d.appendChild(make("span", "compare-tag is-after", "Po"));
    d.appendChild(make("span", "compare-line"));
    r.type = "range"; r.min = 0; r.max = 100; r.value = 50;
    r.setAttribute("aria-label", "Palyginti vaizdą prieš darbus ir po jų");
    r.addEventListener("input", function () { d.style.setProperty("--cut", r.value + "%"); });
    d.appendChild(r);
    return d;
  }

  function facts(it) {
    var dl = make("dl", "case");
    [["Medžiagos", it.materials], ["Ko reikėjo", it.problem], ["Ką padarėme", it.solution], ["Rezultatas", it.result],
      ["Darbai", real && all && (it.services || []).map(function (k) { return cfg.services[k]; }).filter(Boolean).join(", ")]].forEach(function (f) {
      if (!f[1]) return; // tušti laukai nerodomi
      var d = make("div");
      d.appendChild(make("dt", "", f[0])); d.appendChild(make("dd", "", f[1]));
      dl.appendChild(d);
    });
    return dl.children.length ? dl : null;
  }
  // viso kiemo ar tako pavyzdžiams – „Norėčiau panašaus…“ (config.js → wish), detalėms – bendras veiksmas
  function wish(it) { return it.wish || (it.service === "kiemai" ? "Norėčiau panašaus kiemo" : "Pridėti prie užklausos"); }

  items.forEach(function (it, i) {
    var li = make("li", "project" + (i < 3 ? " project-" + (i + 1) : "")), cap = make("div", "project-cap"), dl = facts(it);
    var sizes = "(max-width: 600px) 92vw, (max-width: 860px) 46vw, " + (i === 0 ? "54vw" : i < 3 ? "38vw" : "30vw");
    li.id = it.id || it.img;
    li.dataset.cat = it.service || "";
    li.setAttribute("data-in", "");
    li.style.setProperty("--i", i % 3);
    li.appendChild(all && it.before ? compare(it) : photo(it, it.img, it.alt || it.title, sizes, "Padidinti nuotrauką: " + it.title));
    cap.appendChild(make(all ? "h2" : "h3", "", it.title));
    cap.appendChild(make("p", "", note(it)));
    if (dl) cap.appendChild(dl);
    if (all && it.photos && it.photos.length) {
      var more = make("div", "project-more");
      it.photos.forEach(function (n, k) { more.appendChild(photo(it, n, it.title + ", " + (k + 2) + " nuotrauka", "120px", "Padidinti " + (k + 2) + " nuotrauką: " + it.title)); });
      cap.appendChild(more);
    }
    var a = make("a", "link-btn", wish(it));
    a.href = (all ? "./?paslauga=" + (it.service || "kiemai") + "&pavyzdys=" + encodeURIComponent(li.id) : "") + "#kontaktai";
    if (!all) { a.setAttribute("data-request", it.service || "kiemai"); a.setAttribute("data-sample", it.title); }
    cap.appendChild(a);
    li.appendChild(cap);
    list.appendChild(li);
  });
  // nuoroda į konkretų pavyzdį (darbai.html#takas-borteliai): kortelės atsiranda vėliau nei naršyklė ieško inkaro
  var aim = all && location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (aim && list.contains(aim)) aim.scrollIntoView({ behavior: "auto", block: "start" });

  /* ---------- Filtras: tik tikriems darbams, kai jų pakanka ---------- */
  (function filter() {
    var bar = $("filters"), cats = [];
    items.forEach(function (it) { if (it.service && cats.indexOf(it.service) < 0) cats.push(it.service); });
    if (!bar || !real || items.length < FILTER_FROM || cats.length < 2) return;
    [""].concat(cats).forEach(function (k) {
      var b = make("button", "filter", k ? cfg.services[k] : "Visi darbai");
      b.type = "button";
      b.setAttribute("aria-pressed", k ? "false" : "true");
      b.addEventListener("click", function () {
        var n = 0;
        bar.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        list.querySelectorAll(".project").forEach(function (li) { li.hidden = !!k && li.dataset.cat !== k; if (!li.hidden) n++; });
        list.classList.toggle("is-filtered", !!k);
        $("filterStatus").textContent = "Rodoma darbų: " + n;
      });
      bar.appendChild(b);
    });
    bar.hidden = false;
  })();

  /* ---------- Didinimas ----------
     Iškart rodoma jau įkelta kortelės nuotrauka, 1200 px versija atsisiunčiama fone ir pakeičia ją tik iškoduota.
     Einant prie kitos, kol ji neįkelta, lieka ankstesnė nuotrauka ir juda liniuotė, todėl juodo ekrano nėra. */
  var im = $("lbImg"), cur = 0, token = 0, cache = {}, waitTimer;
  var saver = !!(navigator.connection && navigator.connection.saveData);

  function load(url) {
    if (!cache[url]) {
      cache[url] = new Promise(function (ok, fail) {
        var n = new Image();
        n.onload = function () { (n.decode ? n.decode() : Promise.resolve()).then(ok, ok); };
        n.onerror = function () { delete cache[url]; fail(); };
        n.src = url;
      });
    }
    return cache[url];
  }
  function visibleShots() { return shots.map(function (_, i) { return i; }).filter(function (i) { return !shots[i].btn.closest("[hidden]"); }); }
  function step(d) { var v = visibleShots(), k = v.indexOf(cur); return v[(k + d + v.length) % v.length]; }
  function paint(s, url) {
    im.width = s.it.w; im.height = s.it.h;
    im.src = url;
    im.alt = s.alt;
  }
  function caption(s) { $("lbTitle").textContent = s.it.title; $("lbNote").textContent = note(s.it); }
  function busy(on) {
    clearTimeout(waitTimer);
    if (on) waitTimer = setTimeout(function () { box.classList.add("is-loading"); }, 120);
    else box.classList.remove("is-loading");
  }
  function show(i) {
    var s = shots[i], my = ++token, big = src(s.name, 1200), small = src(s.name, 800);
    cur = i;
    caption(s);
    $("lbStatus").textContent = "";
    busy(true);
    function sharpen() {
      if (s.it.max === 800 || saver) { neighbours(); return; }
      load(big).then(function () { if (my === token) paint(s, big); }, function () {}).then(function () { if (my === token) neighbours(); });
    }
    function neighbours() { // gretimos nuotraukos paruošiamos tik tada, kai dabartinė jau įkelta
      if (!saver) [step(1), step(-1)].forEach(function (k) { load(src(shots[k].name, 800)).catch(function () {}); });
    }
    var ready = s.thumb.complete && s.thumb.naturalWidth ? s.thumb.currentSrc : "";
    if (ready) { paint(s, ready); busy(false); sharpen(); return; }
    load(small).then(function () { if (my !== token) return; paint(s, small); busy(false); sharpen(); }, function () {
      if (my !== token) return;
      busy(false);
      $("lbStatus").textContent = "Nuotraukos įkelti nepavyko. Patikrinkite ryšį ir bandykite dar kartą.";
    });
  }
  function open(i) { im.removeAttribute("src"); show(i); box.showModal(); }

  $("lbPrev").addEventListener("click", function () { show(step(-1)); });
  $("lbNext").addEventListener("click", function () { show(step(1)); });
  $("lbClose").addEventListener("click", function () { box.close(); });
  box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
  box.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") show(step(-1));
    if (e.key === "ArrowRight") show(step(1));
  });
  var opener = null;
  list.addEventListener("click", function (e) { var b = e.target.closest(".project-photo"); if (b) opener = b; }, true);
  box.addEventListener("close", function () { token++; busy(false); if (opener) opener.focus(); });
})();
