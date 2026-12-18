// Sugeneruoja paslaugų ir pavyzdžių puslapius. Antraštė ir poraštė imamos iš index.html, tekstai – iš turinys/paslaugos.mjs.
// Naudojimas: npm run pages   |   node scripts/pages.mjs --check (tik patikrina, ar failai atnaujinti)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { paslaugos, pagalba } from '../turinys/paslaugos.mjs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n');
globalThis.window = {};
createRequire(import.meta.url)('../assets/js/config.js');
const cfg = globalThis.window.GRINDAS_CONFIG;
const SITE = 'https://ehodazas.github.io/grindas/'; // pakeiskite, jei keičiasi domenas
const IMG = 'assets/img/photos/';

const home = read('index.html');
const V = home.match(/styles\.css\?v=([\w-]+)/)[1];
const cut = (from, to) => { const a = home.indexOf(from), b = home.indexOf(to, a); if (a < 0 || b < 0) throw new Error('index.html nerasta: ' + from); return home.slice(a, b + to.length); };
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// pagrindinio puslapio inkarai kituose puslapiuose: #duk → ./#duk; logotipas veda į pagrindinio puslapio pradžią
const outward = html => html.replace(/(<a class="brand" )href="#virsus"( aria-label=)"[^"]*"/, '$1href="./"$2"GRINDAS — į pagrindinį puslapį"').replace(/href="#(?!virsus")([\w-]+)"/g, 'href="./#$1"').replace(/href="\.\/#kontaktai" data-tel/g, 'href="tel:" data-tel');
const header = outward(cut('<header class="site-header">', '</header>'));
const footer = outward(cut('<footer class="site-footer">', '</footer>'));
const current = (html, file) => html.replace(`href="${file}"`, `href="${file}" aria-current="page"`);

const script = f => `  <script defer src="assets/js/${f}.js?v=${V}"></script>`;
const srcset = p => p.sizes.map(w => `${IMG}${p.img}-${w}.webp ${w}w`).join(', ');

function page({ file, nav, title, description, main, photo, scripts = [] }) {
  const ps = ['config', ...scripts, 'main', 'motion'].map(script).join('\n');
  return `<!doctype html>
<html lang="lt">
<!-- Sugeneruota: npm run pages. Tekstai keičiami turinys/paslaugos.mjs, antraštė ir poraštė – index.html. -->
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#1C1F1D">
  <link rel="canonical" href="${SITE}${file}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="lt_LT">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${SITE}${file}">
  <meta property="og:image" content="${SITE}assets/img/og.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" as="font" type="font/woff2" href="assets/fonts/manrope-lt.woff2" crossorigin>
${photo ? `  <link rel="preload" as="image" href="${IMG}${photo.img}-800.webp" imagesrcset="${srcset(photo)}" imagesizes="(max-width: 860px) 100vw, 50vw" fetchpriority="high">\n` : ''}  <link rel="stylesheet" href="assets/css/styles.css?v=${V}">
</head>
<body>
  <span id="virsus" class="anchor" aria-hidden="true"></span>
  <a class="skip" href="#turinys">Pereiti prie turinio</a>

  ${current(header, nav || file)}

  <main id="turinys">
${main}
  </main>

  ${current(footer, file)}

  <div class="action-bar" id="actionBar" data-mode="off">
    <a class="ab-call" href="tel:" data-tel>Skambinti <span data-biz="phoneText"></span></a>
  </div>
${file === 'darbai.html' ? '\n  ' + cut('<dialog class="lightbox"', '</dialog>') + '\n' : ''}
${ps}
</body>
</html>
`;
}

const calcUrl = s => `./?darbai=${s.calc}#skaiciuokle`;
const askUrl = key => `./?paslauga=${key}#kontaktai`;
function actions(s, dark) {
  const main = s.calc
    ? `<a class="btn btn-tape" href="${calcUrl(s)}" data-testid="page-cta">Apskaičiuoti kainą <span class="arrow" aria-hidden="true">→</span></a>`
    : `<a class="btn btn-tape" href="${askUrl(s.service)}" data-testid="page-cta">Gauti sąmatą <span class="arrow" aria-hidden="true">→</span></a>`;
  const second = s.calc
    ? `<a class="btn ${dark ? 'btn-ghost' : 'btn-line-dark'}" href="${askUrl(s.service)}">Gauti sąmatą</a>`
    : `<a class="btn ${dark ? 'btn-ghost' : 'btn-line-dark'}" href="tel:" data-tel>Skambinti</a>`;
  return `<div class="hero-actions">\n            ${main}\n            ${second}\n          </div>`;
}

const crumbs = (...items) => `<nav class="crumbs" aria-label="Kelias"><ol>${items.map(([t, h]) => `<li>${h ? `<a href="${h}">${t}</a>` : `<span aria-current="page">${t}</span>`}</li>`).join('')}</ol></nav>`;

const hero = ({ h1, lead, photo, crumb, act }) => `    <section class="page-hero${photo ? '' : ' is-plain'}" aria-labelledby="page-title">
      <div class="wrap page-hero-grid">
        <div class="page-hero-text">
          ${crumb}
          <h1 id="page-title">${h1}</h1>
          <p class="hero-lead">${lead}</p>
          ${act || ''}
        </div>
      </div>${photo ? `
      <figure class="page-hero-photo">
        <img src="${IMG}${photo.img}-800.webp" srcset="${srcset(photo)}" sizes="(max-width: 860px) 100vw, 50vw" width="${photo.w}" height="${photo.h}" fetchpriority="high" decoding="async" style="object-position:${photo.pos}" alt="${esc(photo.alt)}">
      </figure>` : ''}
      <span class="tape-edge" aria-hidden="true"></span>
    </section>`;

// Pavadinimai ir aprašymai imami iš config.js → gallery, todėl visur vienodi
const item = id => { const g = cfg.gallery.find(x => x.img === id); if (!g) throw new Error('config.js → gallery nėra: ' + id); return g; };
const examples = s => `    <section class="section" aria-labelledby="ex-title">
      <div class="wrap">
        <header class="section-head">
          <h2 id="ex-title" class="h2">Susiję pavyzdžiai</h2>
          <p class="lede">Nuotraukos iš nuotraukų bankų, ne mūsų objektai. Jos padeda parodyti, ko norite.</p>
        </header>
        <ul class="ex-list" role="list">
${s.examples.map(item).map((g, i) => `          <li data-in style="--i:${i}"><a href="darbai.html#${g.img}"><img src="${IMG}${g.img}-800.webp" width="${g.w}" height="${g.h}" loading="lazy" decoding="async" alt="${esc(g.alt)}"><span>${g.title}</span></a></li>`).join('\n')}
        </ul>
        <p class="more"><a class="link-btn" href="darbai.html">Visi pavyzdžiai</a></p>
      </div>
    </section>`;

const closing = (s, title, text) => `    <section class="section page-end" aria-labelledby="end-title">
      <div class="wrap page-end-grid">
        <div>
          <h2 id="end-title" class="h2">${title}</h2>
          <p class="lede">${text}</p>
        </div>
        ${actions(s, false)}
      </div>
    </section>`;

/* Dangos sluoksnių schema: piešia layers.js */
const layers = s => `    <section class="section layers" id="sluoksniai" aria-labelledby="base-title">
      <div class="wrap layers-grid">
          <div class="layers-text">
            <h2 class="h2" id="base-title">${s.baseTitle}</h2>
            <p class="layers-lede">${s.base}</p>
            <div class="xs-controls">
              <div class="xs-control">
                <span class="xs-control-label" id="lbl-load">Apkrova</span>
                <div class="seg" role="radiogroup" aria-labelledby="lbl-load" id="loadSeg"></div>
              </div>
              <div class="xs-control">
                <span class="xs-control-label" id="lbl-soil">Gruntas</span>
                <div class="seg" role="radiogroup" aria-labelledby="lbl-soil" id="soilSeg"></div>
              </div>
              <p class="xs-depth" aria-live="polite"><span>Kasimo gylis</span> <strong id="xsDepth">—</strong></p>
              <p class="hint" id="xsSoilNote"></p>
            </div>
            <div class="xsec-info" id="xsecInfo" aria-live="polite"></div>
          </div>
          <figure class="xsec-figure">
            <svg id="xsecSvg" viewBox="0 0 700 540" role="group" aria-label="Dangos sluoksnių pjūvis"></svg>
            <ul class="xs-legend" id="xsLegend" role="list"></ul>
            <figcaption class="hint">Storiai orientaciniai. Tikslius nustatome apžiūrėję gruntą. <button type="button" class="link-btn" id="xsecReplay">Parodyti klojimo eiliškumą</button></figcaption>
          </figure>
      </div>
    </section>`;

const base = s => s.layers ? layers(s) : `    <section class="section base-note" aria-labelledby="base-title">
      <div class="wrap base-grid">
        <h2 class="h2" id="base-title">${s.baseTitle}</h2>
        <div><p>${s.base}</p><p><a class="link-btn" href="pagrindas-ir-vandens-nuvedimas.html#sluoksniai">Pažiūrėti dangos sluoksnius</a></p></div>
      </div>
    </section>`;

function servicePage(s) {
  const main = [
    hero({ h1: s.h1, lead: s.lead, photo: s.photo, crumb: crumbs(['Paslaugos', 'paslaugos.html'], [s.name]), act: actions(s, true) }),
    `    <section class="section" aria-labelledby="who-title">
      <div class="wrap who-grid">
        <div>
          <h2 id="who-title" class="h2">${s.whoTitle}</h2>
          <p class="lede">${s.who}</p>
        </div>
        <div>
          <h3 class="h3">Darbai</h3>
          <ul class="acc-list works-list">
${s.works.map((w, i) => `            <li data-in style="--i:${i}">${w}</li>`).join('\n')}
          </ul>
        </div>
      </div>
    </section>`,
    `    <section class="section" aria-labelledby="prob-title">
      <div class="wrap">
        <h2 id="prob-title" class="h2">Ką sprendžiame dažniausiai</h2>
        <dl class="prob">
${s.problems.map(([q, a], i) => `          <div data-in style="--i:${i}"><dt>${q}</dt><dd>${a}</dd></div>`).join('\n')}
        </dl>
      </div>
    </section>`,
    `    <section class="section tint" aria-labelledby="tab-title">
      <div class="wrap">
        <h2 id="tab-title" class="h2">${s.tableTitle}</h2>
        <table class="choice">
          <thead><tr>${s.tableHead.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
          <tbody>
${s.table.map(r => `            <tr><th scope="row">${r[0]}</th><td><strong>${r[1]}</strong></td><td>${r[2]}</td></tr>`).join('\n')}
          </tbody>
        </table>
      </div>
    </section>`,
    base(s),
    `    <section class="section" aria-labelledby="price-title">
      <div class="wrap who-grid">
        <div>
          <h2 id="price-title" class="h2">Nuo ko priklauso kaina</h2>
          <p class="lede">${s.calc ? 'Preliminarų intervalą pamatysite skaičiuoklėje, kontaktų palikti nereikia. Tikslią kainą įrašome į sąmatą, kai apžiūrime vietą.' : 'Šių darbų skaičiuoklėje nėra, nes kaina priklauso nuo to, ką randame vietoje. Aprašykite situaciją, o sąmatą parengsime po apžiūros.'}</p>
        </div>
        <ul class="acc-list works-list">
${s.price.map((w, i) => `          <li data-in style="--i:${i}">${w}</li>`).join('\n')}
        </ul>
      </div>
    </section>`,
    examples(s),
    `    <section class="section faq" aria-labelledby="faq-title">
      <div class="wrap faq-grid">
        <h2 id="faq-title" class="h2">Klausimai</h2>
        <div class="faq-list">
${s.faq.map(([q, a]) => `          <details><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
        </div>
      </div>
    </section>`,
    closing(s, s.calc ? 'Pasiskaičiuokite arba parašykite' : 'Aprašykite, ką reikia sutvarkyti', s.calc ? 'Skaičiuoklė parodys intervalą pagal plotą ir dangą. Jei ploto nežinote, palikite užklausą.' : 'Užtenka vietos, apytikslio ploto ir kelių sakinių.'),
  ].join('\n\n');
  return page({ file: s.slug + '.html', nav: 'paslaugos.html', title: s.title, description: s.description, photo: s.photo, main, scripts: s.layers ? ['calc', 'paving', 'layers'] : [] });
}

const byslug = k => paslaugos.find(s => s.slug === k);
const overview = page({
  file: 'paslaugos.html', title: 'Trinkelių klojimo ir kiemo įrengimo paslaugos — GRINDAS',
  description: 'Trinkelių klojimas, kiemų ir įvažiavimų įrengimas, takai, terasos, pagrindai, vandens nuvedimas ir remontas Kaune, Vilniuje ir aplinkiniuose rajonuose.',
  main: [
    hero({ h1: 'Paslaugos', lead: 'Galite užsakyti visą kiemo įrengimą arba tik vieną darbą: pagrindą, klojimą, bortelius ar seno grindinio remontą.', crumb: crumbs(['Pradžia', './'], ['Paslaugos']) }),
    `    <section class="section help" aria-labelledby="help-title">
      <div class="wrap who-grid">
        <h2 id="help-title" class="h2">Ką matote savo kieme?</h2>
        <ul class="help-list" role="list">
${pagalba.map(([t, k]) => `          <li><a href="${k}.html"><span>${t}</span><strong>${byslug(k).name}</strong></a></li>`).join('\n')}
        </ul>
      </div>
    </section>`,
    `    <section class="section" aria-labelledby="all-title">
      <div class="wrap">
        <h2 id="all-title" class="h2 h2-wide">Visos paslaugos</h2>
        <ul class="svc-list" role="list">
${paslaugos.map(s => `          <li data-in>
            <a class="svc-photo" href="${s.slug}.html" tabindex="-1" aria-hidden="true"><img src="${IMG}${s.photo.img}-800.webp" width="${s.photo.w}" height="${s.photo.h}" loading="lazy" decoding="async" style="object-position:${s.photo.pos}" alt=""></a>
            <div class="svc-text">
              <h3 class="h3"><a href="${s.slug}.html">${s.name}</a></h3>
              <p>${s.short}</p>
              <p class="svc-when"><strong>Kada kreiptis.</strong> ${s.when}</p>
              <p class="acc-cta"><a class="btn btn-line-dark" href="${s.slug}.html">Plačiau<span class="sr-only">: ${s.name}</span></a> <a class="link-btn" href="${s.calc ? calcUrl(s) : askUrl(s.service)}">${s.calc ? 'Apskaičiuoti kainą' : 'Gauti sąmatą'}</a></p>
            </div>
          </li>`).join('\n')}
        </ul>
      </div>
    </section>`,
    closing({ calc: 'kiemas', service: 'kita' }, 'Nežinote, nuo ko pradėti?', 'Aprašykite, kas dabar kieme ir ko norėtumėte. Patarsime, kurių darbų reikia.'),
  ].join('\n\n'),
});

const works = page({
  file: 'darbai.html', title: 'Trinkelių dangų ir kiemų pavyzdžiai — GRINDAS',
  description: 'Trinkelių įvažiavimų, aikštelių, takų ir terasų pavyzdžiai: raštai, spalvos, borteliai ir vandens nuvedimas. Pasirinkite patikusį ir pridėkite jį prie užklausos.',
  scripts: ['gallery'],
  main: [
    hero({ h1: '<span id="works-title">Trinkelių dangų pavyzdžiai</span>', lead: '<span id="worksNote">Nuotraukos iš nuotraukų bankų, ne mūsų objektai. Pagal jas lengviau parodyti, kokio rašto, krašto ar spalvos norite.</span>', crumb: crumbs(['Pradžia', './'], ['Pavyzdžiai']) }),
    `    <section class="section works" aria-label="Pavyzdžiai">
      <div class="wrap">
        <div class="filters" id="filters" role="group" aria-label="Rodyti darbus" hidden></div>
        <p class="sr-only" id="filterStatus" role="status"></p>
        <ul class="projects projects-all" id="projects" role="list" data-gallery="all"></ul>
      </div>
    </section>`,
    closing({ calc: 'kiemas', service: 'kiemai' }, 'Radote panašų į savo kiemą?', 'Įveskite plotą ir pamatysite preliminarią kainą arba iškart aprašykite, ko norite.'),
  ].join('\n\n'),
});

const files = { 'paslaugos.html': overview, 'darbai.html': works };
for (const s of paslaugos) files[s.slug + '.html'] = servicePage(s);

// privatumo politika: tekstas rašomas ranka, atnaujinama tik antraštė, poraštė ir failų versijos
files['privatumas.html'] = read('privatumas.html')
  .replace(/<header class="site-header">[\s\S]*?<\/header>/, () => header)
  .replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, () => current(footer, 'privatumas.html'))
  .replace(/\?v=[\w-]+/g, '?v=' + V);

const check = process.argv.includes('--check'), stale = [];
for (const [f, html] of Object.entries(files)) {
  if (existsSync(new URL(f, root)) && read(f) === html) continue;
  if (check) stale.push(f); else { writeFileSync(new URL(f, root), html); console.log('atnaujinta', f); }
}
if (stale.length) { console.error('Neatnaujinti puslapiai, paleiskite npm run pages: ' + stale.join(', ')); process.exit(1); }
