/*
 * GRINDAS judesys: statybininko ruletė. Skilties viršuje išsitraukia liniuotė, turinys pakyla į vietą vieną kartą.
 * Paslepiama tik tai, kas dar žemiau ekrano, ir tik veikiant JavaScript. Skaičiuoklė ir užklausa neanimuojamos.
 */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ok = !reduce && "IntersectionObserver" in window;

  /* ---------- Skilčių liniuotė ir turinys ---------- */
  if (ok) {
    root.classList.add("motion");
    var vh = window.innerHeight;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add("is-in");
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll("main > .section").forEach(function (s) {
      var below = s.getBoundingClientRect().top > vh; // matuojama tik skiltis, ne jos turinys
      [s].concat(Array.prototype.slice.call(s.querySelectorAll("[data-in], .steps"))).forEach(function (n) {
        if (below) io.observe(n); else n.classList.add("is-in", "was-seen");
      });
    });
    // spausdinant ir ieškant puslapyje viskas turi būti matoma
    window.addEventListener("beforeprint", function () { root.classList.remove("motion"); });
  }

  /* ---------- Slenkanti ruletė po hero ---------- */
  var run = document.getElementById("tapeRun");
  if (run) {
    var list = run.querySelector(".tape-words"), btn = run.querySelector(".tape-stop");
    if (!ok) { btn.remove(); run.classList.add("is-still"); return; }
    list.parentNode.appendChild(list.cloneNode(true)); // antra kopija, kad juosta nenutrūktų
    run.classList.add("is-running");
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var stop = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", stop ? "true" : "false");
      run.classList.toggle("is-stopped", stop);
    });
    new IntersectionObserver(function (e) { run.classList.toggle("is-away", !e[0].isIntersecting); }).observe(run);
  }
})();
