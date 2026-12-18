/* Bendra visiems puslapiams: kontaktai, navigacija, apatinė juosta. Pagrindiniam: hero, paslaugos, rodikliai, atsiliepimai. */
(function () {
  "use strict";
  // sena nuoroda į dangos sluoksnius
  if (location.hash === "#pagrindas") { location.replace("pagrindas-ir-vandens-nuvedimas.html#sluoksniai"); return; }
  var cfg = window.GRINDAS_CONFIG;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IMG = "assets/img/photos/";

  /* ---------- Verslo duomenys ---------- */
  var biz = cfg.business;
  document.querySelectorAll("[data-biz]").forEach(function (n) {
    var k = n.getAttribute("data-biz");
    if (k === "phone") { n.textContent = biz.phone; n.setAttribute("href", biz.phoneHref); }
    else if (k === "email") { n.textContent = biz.email; n.setAttribute("href", "mailto:" + biz.email); }
    else if (k === "phoneText") { n.textContent = biz.phone; }
    else n.textContent = biz[k];
  });
  // visi „Skambinti“ mygtukai veda tiesiai į telefoną
  document.querySelectorAll("[data-tel]").forEach(function (n) { n.setAttribute("href", biz.phoneHref); });
  document.getElementById("areaFoot").textContent = biz.serviceAreas.join(", ") + ".";
  var person = document.getElementById("aboutPerson"), faq = document.querySelector("#duk .faq-list");
  if (person) person.hidden = !biz.showManager;
  if (cfg.warranty && faq) {
    var w = document.createElement("details");
    w.innerHTML = "<summary>Kokia garantija darbams?</summary><p></p>";
    w.lastChild.textContent = cfg.warranty;
    faq.appendChild(w);
  }
  if (!cfg.demo) document.querySelectorAll(".demo-only, .demo-tag").forEach(function (n) { n.remove(); });

  /* ---------- Skiltys atvaizduojamos slenkant (CSS content-visibility) ----------
     Po pirmo lankytojo veiksmo likusios atvaizduojamos po vieną, kai naršyklė laisva,
     o prieš šuolį į inkarą visos iškart, kad aukščiai būtų tikslūs. */
  (function renderSections() {
    var rest = Array.prototype.slice.call(document.querySelectorAll("main > .section")), started = false;
    function show(n) { n.classList.add("is-rendered"); }
    function next() { if (rest.length) { show(rest.shift()); requestIdleCallback(next); } }
    function start() { if (!started) { started = true; requestIdleCallback(next); } }
    function all() { rest.splice(0).forEach(show); }
    // Safari neturi requestIdleCallback: skiltis pakeistų puslapio aukštį paspaudimo viduryje, todėl ten atvaizduojama iškart
    if (location.hash || !window.requestIdleCallback) { all(); return; }
    ["scroll", "pointerdown", "keydown"].forEach(function (t) { window.addEventListener(t, start, { once: true, passive: true }); });
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest('a[href^="#"]')) all(); }, true);
  })();

  /* ---------- Antraštė ir navigacija ---------- */
  var header = document.querySelector(".site-header");
  var hero = document.querySelector(".hero, .page-hero");
  function updateHeader() { header.classList.toggle("is-solid", window.scrollY > (hero ? hero.offsetHeight - 90 : 10)); }
  window.addEventListener("scroll", updateHeader, { passive: true });
  window.addEventListener("resize", updateHeader);
  updateHeader();

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav");
  function setNav(open) {
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("nav-open", open);
  }
  toggle.addEventListener("click", function () { setNav(toggle.getAttribute("aria-expanded") !== "true"); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.body.classList.contains("nav-open")) { setNav(false); toggle.focus(); }
  });

  /* ---------- HERO: nuotrauka susiklosto iš plokščių (vieną kartą) ---------- */
  (function heroAssemble() {
    var fig = document.getElementById("heroPhoto");
    if (!fig) return;
    var img = fig.querySelector("img");
    function reveal() { fig.classList.add("is-done"); }
    if (reduceMotion || !("IntersectionObserver" in window)) { reveal(); return; }
    var done = false;
    var safety = setTimeout(function () { if (!done) { done = true; reveal(); } }, 4000);

    function run() {
      if (done) return;
      done = true; clearTimeout(safety);
      var W = fig.clientWidth, H = fig.clientHeight, iw = img.naturalWidth, ih = img.naturalHeight;
      if (!W || !H || !iw) { reveal(); return; }
      // atkartojamas <img> „object-fit: cover“ ir jo object-position (skiriasi kompiuteryje ir telefone)
      var sc = Math.max(W / iw, H / ih), bw = iw * sc, bh = ih * sc;
      var op = getComputedStyle(img).objectPosition.split(" ").map(function (v) { return parseFloat(v) / 100; });
      var ox = (W - bw) * (isNaN(op[0]) ? 0.5 : op[0]), oy = (H - bh) * (isNaN(op[1]) ? 0.5 : op[1]);
      var rows = 5, cols = W > 900 ? 5 : 3, th = H / rows, tw = W / cols, gap = 3;
      var src = img.currentSrc || img.src;
      var frag = document.createDocumentFragment(), tiles = [], maxDelay = 0;
      for (var r = 0; r < rows; r++) {
        var start = (r % 2) ? -tw / 2 : 0; // eilės su perrišimu
        for (var x = start; x < W - 1; x += tw) {
          var left = Math.max(0, x), right = Math.min(W, x + tw), top = r * th;
          var t = document.createElement("span");
          t.className = "hero-tile";
          t.style.cssText = "left:" + (left + gap / 2) + "px;top:" + (top + gap / 2) + "px;width:" + (right - left - gap) + "px;height:" + (th - gap) + "px;" +
            "background-image:url(\"" + src + "\");background-size:" + bw + "px " + bh + "px;background-position:" + (ox - left - gap / 2) + "px " + (oy - top - gap / 2) + "px";
          var d = (rows - 1 - r) * 0.1 + (left / W) * 0.25; // nuo apačios į viršų
          maxDelay = Math.max(maxDelay, d);
          t.style.setProperty("--d", d.toFixed(3) + "s");
          frag.appendChild(t); tiles.push(t);
        }
      }
      fig.classList.add("is-assembling");
      fig.appendChild(frag);
      setTimeout(function () {
        reveal(); fig.classList.remove("is-assembling");
        setTimeout(function () { tiles.forEach(function (n) { n.remove(); }); }, 320);
      }, (maxDelay + 0.52) * 1000);
    }
    var io = new IntersectionObserver(function (ents) {
      if (!ents[0].isIntersecting) return;
      io.disconnect();
      if (img.complete && img.naturalWidth) { run(); return; }
      // lėtame ryšyje animacijos nelaukiame: nuotrauka tiesiog išryškėja, kai įsikelia
      var t0 = Date.now();
      img.addEventListener("load", function () {
        if (Date.now() - t0 > 1200) { done = true; clearTimeout(safety); reveal(); } else run();
      }, { once: true });
      img.addEventListener("error", function () { done = true; reveal(); }, { once: true });
    }, { threshold: 0.2 });
    io.observe(fig);
  })();

  /* ---------- Paslaugos: vienas atviras punktas, nuotrauka keičiasi ---------- */
  (function services() {
    var acc = document.getElementById("serviceAcc");
    if (!acc) return;
    var frame = document.querySelector(".services-photo");
    var photo = document.getElementById("servicePhoto");
    var items = Array.prototype.slice.call(acc.querySelectorAll(".acc-item"));
    function url(name) { return IMG + name + "-800.webp"; } // lengvi 800 px failai (~100–300 KB)

    // Visos paslaugų nuotraukos įkeliamos ir iškoduojamos iš anksto, kai skyrius artėja
    var cache = {};
    function preloadAll() {
      items.forEach(function (li) {
        var n = li.dataset.photo;
        if (cache[n]) return;
        var im = new Image();
        im.decoding = "async";
        im.src = url(n);
        cache[n] = im.decode ? im.decode().then(function () { return im; }, function () { return im; }) : Promise.resolve(im);
      });
    }
    if ("IntersectionObserver" in window) {
      var pio = new IntersectionObserver(function (ents) {
        if (ents[0].isIntersecting) { preloadAll(); pio.disconnect(); }
      }, { rootMargin: "800px 0px" });
      pio.observe(acc);
    } else preloadAll();

    var token = 0;
    function show(name, alt) {
      if (photo.dataset.current === name) return;
      photo.dataset.current = name;
      var my = ++token;
      if (!cache[name]) preloadAll();
      cache[name].then(function () {
        if (my !== token) return; // vartotojas jau paspaudė kitą punktą
        if (reduceMotion) { photo.src = url(name); photo.alt = alt; return; }
        // perėjimas: nauja nuotrauka uždedama ant senos ir išryškinama, be tuščio tarpo
        var over = new Image();
        over.className = "services-photo-next";
        over.alt = "";
        over.src = url(name);
        frame.appendChild(over);
        requestAnimationFrame(function () {
          over.classList.add("is-in");
          setTimeout(function () {
            photo.src = url(name); photo.alt = alt;
            over.remove();
          }, 200);
        });
      });
    }
    /* Aukštis keičiasi 220 ms; aria-expanded – iškart. Greitai spaudžiant ankstesnis judesys nutraukiamas. */
    function slide(panel, on) {
      if (panel._anim) { panel._anim.cancel(); panel._anim = null; }
      if (reduceMotion || !panel.animate || panel.hidden === !on) { panel.hidden = !on; return; }
      panel.hidden = false;
      var h = panel.offsetHeight + "px", k = [{ height: "0px", opacity: 0 }, { height: h, opacity: 1 }];
      panel.style.overflow = "clip";
      var an = panel._anim = panel.animate(on ? k : k.reverse(), { duration: on ? 240 : 180, easing: "cubic-bezier(.23, 1, .32, 1)", fill: "both" });
      an.onfinish = function () { panel._anim = null; panel.hidden = !on; panel.style.overflow = ""; an.cancel(); };
    }
    function open(li, instant) {
      items.forEach(function (it) {
        var on = it === li;
        it.classList.toggle("is-open", on);
        it.querySelector(".acc-btn").setAttribute("aria-expanded", on ? "true" : "false");
        if (instant) it.querySelector(".acc-panel").hidden = !on; else slide(it.querySelector(".acc-panel"), on);
      });
      show(li.dataset.photo, li.dataset.alt);
      var tag = document.getElementById("servicePhotoTag");
      if (tag) tag.textContent = li.querySelector(".acc-btn").textContent;
    }
    photo.dataset.current = "egle-detale";
    items.forEach(function (li) {
      var btn = li.querySelector(".acc-btn");
      btn.addEventListener("click", function () { open(li); });
      btn.addEventListener("pointerenter", preloadAll, { once: true });
    });
    // tiesioginė nuoroda į paslaugą, pvz. #p-remontas
    var linked = location.hash && document.getElementById(location.hash.slice(1));
    if (linked && linked.classList.contains("acc-item")) open(linked, true);
  })();

  /* ---------- Socialiniai tinklai ---------- */
  (function social() {
    var icons = {
      facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"/></svg>',
      instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM21 8.2c-.1-1.6-.4-3-1.6-4.1C18.3 3 16.9 2.6 15.3 2.5 13.6 2.4 10.4 2.4 8.7 2.5 7.1 2.6 5.7 3 4.6 4.1 3.5 5.2 3.1 6.6 3 8.2c-.1 1.7-.1 6.9 0 8.6.1 1.6.4 3 1.6 4.1 1.1 1.1 2.5 1.5 4.1 1.6 1.7.1 4.9.1 6.6 0 1.6-.1 3-.4 4.1-1.6 1.1-1.1 1.5-2.5 1.6-4.1.1-1.7.1-6.9 0-8.6zm-2.2 10.4a3.3 3.3 0 0 1-1.9 1.9c-1.3.5-4.4.4-4.9.4s-3.6.1-4.9-.4a3.3 3.3 0 0 1-1.9-1.9c-.5-1.3-.4-4.4-.4-4.9s-.1-3.6.4-4.9a3.3 3.3 0 0 1 1.9-1.9c1.3-.5 4.4-.4 4.9-.4s3.6-.1 4.9.4a3.3 3.3 0 0 1 1.9 1.9c.5 1.3.4 4.4.4 4.9s.1 3.6-.4 4.9z"/></svg>'
    };
    var names = { facebook: "Facebook", instagram: "Instagram" };
    var soc = cfg.social || {};
    document.querySelectorAll("[data-social]").forEach(function (box) {
      ["facebook", "instagram"].forEach(function (k) {
        if (!soc[k]) return; // nuoroda neįrašyta config.js: ikonos nerodome
        var a = document.createElement("a");
        a.className = "social-link";
        a.innerHTML = icons[k];
        a.href = soc[k]; a.target = "_blank"; a.rel = "noopener";
        a.setAttribute("aria-label", names[k]);
        box.appendChild(a);
      });
    });
  })();

  /* ---------- Atsiliepimai ---------- */
  (function reviews() {
    var r = cfg.reviews, list = document.getElementById("reviewList");
    if (!r || !list) return;
    if (!r.show || (r.demo && !cfg.demo)) return; // tikroje svetainėje pavyzdiniai atsiliepimai nerodomi
    document.getElementById("atsiliepimai").hidden = false;
    document.getElementById("reviewsDemo").hidden = !r.demo;
    if (r.googleUrl && !r.demo) {
      document.getElementById("reviewsLink").href = r.googleUrl;
      document.getElementById("reviewsLink").hidden = false;
    }
    r.items.forEach(function (it) {
      var li = document.createElement("li");
      li.className = "review";
      li.innerHTML = '<div class="review-stars" role="img" aria-label=""></div><blockquote></blockquote><p class="review-who"><strong></strong><span></span></p>';
      var stars = li.querySelector(".review-stars");
      stars.textContent = "★★★★★".slice(0, it.stars) + "☆☆☆☆☆".slice(0, 5 - it.stars);
      stars.setAttribute("aria-label", it.stars + " iš 5");
      if (r.demo) stars.remove();
      li.querySelector("blockquote").textContent = it.text;
      li.querySelector("strong").textContent = it.name + ", " + it.place;
      li.querySelector(".review-who span").textContent = it.work;
      list.appendChild(li);
    });
  })();

  /* ---------- Skaičiai „Apie mus“: skaičiuojami nuo nulio, po jais išsivynioja ruletė ---------- */
  (function trustStats() {
    var t = cfg.trust, ul = document.getElementById("trustStats");
    if (!t || !t.show || !ul || (t.demo && !cfg.demo)) return; // tikroje svetainėje – tik patvirtinti skaičiai
    document.getElementById("trustDemo").hidden = !t.demo;
    var items = t.stats.map(function (st, i) {
      var li = document.createElement("li");
      li.style.setProperty("--i", i);
      li.innerHTML = '<span class="stat-value"></span><span class="stat-tape" aria-hidden="true"></span><span class="stat-label"></span>';
      var v = li.querySelector(".stat-value");
      v.textContent = st.value;
      li.querySelector(".stat-label").textContent = st.label;
      ul.appendChild(li);
      // visi sveikieji skaičiai reikšmėje animuojami kartu: „1–2 d.“, „350+“
      return { el: v, parts: st.value.split(/(\d+)/) };
    });
    if (reduceMotion || !("IntersectionObserver" in window)) { ul.classList.add("is-counted"); return; }
    function render(it, k) {
      it.el.textContent = it.parts.map(function (p) { return /^\d+$/.test(p) ? String(Math.round(Number(p) * k)) : p; }).join("");
    }
    items.forEach(function (it) { render(it, 0); });
    var io = new IntersectionObserver(function (ents) {
      if (!ents[0].isIntersecting) return;
      io.disconnect();
      ul.classList.add("is-counting");
      var t0 = performance.now(), dur = 1200;
      (function frame(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        items.forEach(function (it) { render(it, e); });
        if (k < 1) requestAnimationFrame(frame);
        else { items.forEach(function (it) { render(it, 1); }); ul.classList.add("is-counted"); }
      })(t0);
    }, { threshold: 0.5 });
    io.observe(ul);
  })();

  /* ---------- Apatinė juosta telefone ----------
     Skaičiuoklėje rodo kainą ir kelią į užklausą, kitur – skambutį. Slepiama, kai tas pats veiksmas jau ekrane
     (hero, skaičiuoklės rezultatas, užklausa, poraštė) ir kai pildomas laukas, kad nieko neuždengtų. */
  (function actionBar() {
    var bar = document.getElementById("actionBar");
    if (!bar || !("IntersectionObserver" in window)) return;
    var priceOut = document.getElementById("abPrice");
    var seen = {}, typing = false;
    function upd() {
      var price = (window.GrindasQuote || {}).price || "", mode = "call";
      if (seen.hero || seen.quote || seen.request || seen.footer || typing) mode = "off";
      else if (seen.calc) mode = price ? "quote" : "off";
      if (priceOut) priceOut.textContent = price;
      bar.setAttribute("data-mode", mode);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.dataset.seen] = e.isIntersecting; });
      upd();
    }, { rootMargin: "-76px 0px -72px 0px" });
    var watch = { hero: hero, calc: document.getElementById("skaiciuokle"), quote: document.querySelector(".quote-main"),
      request: document.querySelector("#kontaktai, .page-end"), footer: document.querySelector(".site-footer") };
    Object.keys(watch).forEach(function (k) { if (!watch[k]) return; watch[k].dataset.seen = k; io.observe(watch[k]); });
    document.addEventListener("focusin", function (e) { typing = e.target.matches("input[type=text], textarea, select"); upd(); });
    document.addEventListener("focusout", function () { typing = false; upd(); });
    document.addEventListener("grindas:quote", upd);
  })();
})();
