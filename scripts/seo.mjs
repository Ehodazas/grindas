// Client launch SEO checks. Run by gate:final only when qa.config.json "mode" is "client"; also: npm run qa:seo -- <url>…
// Usage: node scripts/seo.mjs <pageUrl>… (first URL = home page). Prints blockers and minor notes; exit 1 on blockers.
// Never fills in data: missing business facts are reported, not invented.
// qa.config.json "seo":
//   "lang": "lt"                 expected <html lang> prefix; "langOverrides": { "en/": "en" } per page path
//   "indexing": "public"         site should be indexed → robots.txt allows crawling, sitemap.xml lists every page, no noindex
//              "noindex"         not published / staging → every page has <meta name="robots" content="noindex">
//              null              BLOCKS: decide before launch
//   "localBusiness": "VeterinaryCare" expected schema.org type (a LocalBusiness subtype) in JSON-LD on the home page
//                    true         any LocalBusiness type; false = not a local business (check skipped); null BLOCKS
//   "siteUrl": "https://…"       production origin (+ basePath); og:url and sitemap <loc> must start with it
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const urls = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (!urls.length) { console.error('Usage: node scripts/seo.mjs <pageUrl>…'); process.exit(1); }
const cfg = JSON.parse(readFileSync('qa.config.json', 'utf8'));
const seo = { lang: 'lt', langOverrides: {}, indexing: null, localBusiness: null, siteUrl: null, ...(cfg.seo || {}) };
const blockers = [], notes = [];
const base = new URL(cfg.basePath || '/', urls[0]);
const pathOf = u => decodeURIComponent(new URL(u).pathname).slice(base.pathname.length).replace(/(index)?\.html$/, '').replace(/\/$/, '');

// schema.org LocalBusiness and its common subtypes (https://schema.org/LocalBusiness).
const LOCAL = new Set(('LocalBusiness AnimalShelter ArchiveOrganization AutomotiveBusiness AutoBodyShop AutoDealer AutoPartsStore AutoRental AutoRepair AutoWash GasStation MotorcycleDealer MotorcycleRepair ChildCare Dentist DryCleaningOrLaundry EmergencyService FireStation Hospital PoliceStation EmploymentAgency EntertainmentBusiness AdultEntertainment AmusementPark ArtGallery Casino ComedyClub MovieTheater NightClub FinancialService AccountingService AutomatedTeller BankOrCreditUnion InsuranceAgency FoodEstablishment Bakery BarOrPub Brewery CafeOrCoffeeShop Distillery FastFoodRestaurant IceCreamShop Restaurant Winery GovernmentOffice PostOffice HealthAndBeautyBusiness BeautySalon DaySpa HairSalon HealthClub NailSalon TattooParlor HomeAndConstructionBusiness Electrician GeneralContractor HVACBusiness HousePainter Locksmith MovingCompany Plumber RoofingContractor InternetCafe LegalService Attorney Notary Library LodgingBusiness BedAndBreakfast Campground Hostel Hotel Motel Resort VacationRental MedicalBusiness CommunityHealth Dermatology DietNutrition Emergency Geriatric Gynecologic MedicalClinic Midwifery Nursing Obstetric Oncologic Optician Optometric Otolaryngologic Pediatric Pharmacy Physician Physiotherapy PlasticSurgery Podiatric PrimaryCare Psychiatric PublicHealth ProfessionalService RadioStation RealEstateAgent RecyclingCenter SelfStorage ShoppingCenter SportsActivityLocation BowlingAlley ExerciseGym GolfCourse PublicSwimmingPool SkiResort SportsClub StadiumOrArena TennisComplex Store BikeStore BookStore ClothingStore ComputerStore ConvenienceStore DepartmentStore ElectronicsStore Florist FurnitureStore GardenStore GroceryStore HardwareStore HobbyShop HomeGoodsStore JewelryStore LiquorStore MensClothingStore MobilePhoneStore MovieRentalStore MusicStore OfficeEquipmentStore OutletStore PawnShop PetStore ShoeStore SportingGoodsStore TireShop ToyStore WholesaleStore TelevisionStation TouristInformationCenter TravelAgency VeterinaryCare').split(' '));

const browser = await chromium.launch();
const page = await browser.newPage();
const homeLd = [];
try {
  for (const [i, url] of urls.entries()) {
    const p = pathOf(url) || '/';
    const res = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    const d = await page.evaluate(() => {
      const meta = sel => document.querySelector(sel)?.getAttribute('content')?.trim() || '';
      return {
        lang: document.documentElement.getAttribute('lang') || '',
        title: document.title.trim(),
        description: meta('meta[name="description"]'),
        robots: meta('meta[name="robots"]').toLowerCase(),
        og: Object.fromEntries(['og:title', 'og:description', 'og:image', 'og:url', 'og:type', 'og:locale'].map(k => [k, meta(`meta[property="${k}"]`)])),
        ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent),
      };
    });
    const xRobots = (res?.headers()['x-robots-tag'] || '').toLowerCase();

    const expectLang = Object.entries(seo.langOverrides).find(([k]) => p.startsWith(k.replace(/\/$/, '')) && k)?.[1] || seo.lang;
    if (!d.lang) blockers.push(`${p}: <html lang> missing`);
    else if (expectLang && !d.lang.toLowerCase().startsWith(expectLang)) blockers.push(`${p}: <html lang="${d.lang}">, expected "${expectLang}"`);

    if (!d.title) blockers.push(`${p}: <title> missing`);
    else if (d.title.length > 70) blockers.push(`${p}: <title> ${d.title.length} chars (keep ≤60)`);
    else if (d.title.length > 60) notes.push(`${p}: <title> ${d.title.length} chars (≤60 recommended)`);
    if (!d.description) blockers.push(`${p}: meta description missing`);
    else if (d.description.length < 50) blockers.push(`${p}: meta description ${d.description.length} chars (aim 120–155)`);
    else if (d.description.length > 170) blockers.push(`${p}: meta description ${d.description.length} chars (keep ≤155)`);
    else if (d.description.length > 155) notes.push(`${p}: meta description ${d.description.length} chars (≤155 recommended)`);

    for (const k of ['og:title', 'og:description', 'og:image']) if (!d.og[k]) blockers.push(`${p}: ${k} missing`);
    for (const k of ['og:url', 'og:type']) if (!d.og[k]) notes.push(`${p}: ${k} missing`);
    if (d.og['og:image'] && !/^https?:\/\//.test(d.og['og:image'])) blockers.push(`${p}: og:image must be an absolute URL (${d.og['og:image']})`);
    if (seo.siteUrl && d.og['og:url'] && !d.og['og:url'].startsWith(seo.siteUrl)) blockers.push(`${p}: og:url ${d.og['og:url']} is not under siteUrl ${seo.siteUrl}`);

    const noindex = /noindex/.test(d.robots) || /noindex/.test(xRobots);
    if (seo.indexing === 'public' && noindex) blockers.push(`${p}: noindex set, but seo.indexing is "public"`);
    if (seo.indexing === 'noindex' && !noindex) blockers.push(`${p}: no <meta name="robots" content="noindex">, but seo.indexing is "noindex"`);

    if (i === 0) for (const raw of d.ld) {
      try { const j = JSON.parse(raw); const flat = x => Array.isArray(x) ? x.flatMap(flat) : x?.['@graph'] ? flat(x['@graph']) : [x]; homeLd.push(...flat(j)); }
      catch { blockers.push(`${p}: invalid JSON-LD (${raw.trim().slice(0, 60)}…)`); }
    }
  }

  // LocalBusiness JSON-LD on the home page
  if (seo.localBusiness === null) blockers.push('seo.localBusiness not set in qa.config.json (schema.org type, true, or false if not a local business)');
  else if (seo.localBusiness) {
    const types = o => [].concat(o?.['@type'] || []);
    const want = typeof seo.localBusiness === 'string' ? seo.localBusiness : null;
    if (want && !LOCAL.has(want)) notes.push(`seo.localBusiness "${want}" is not in the known LocalBusiness subtype list – check https://schema.org/${want}`);
    const biz = homeLd.find(o => types(o).some(t => want ? t === want : LOCAL.has(t)));
    if (!biz) {
      const found = homeLd.flatMap(types);
      blockers.push(`home: no ${want || 'LocalBusiness'} JSON-LD${found.length ? ` (found: ${found.join(', ')})` : ''}`);
    } else {
      const t = types(biz).join('/');
      if (!biz.name) blockers.push(`home: ${t} JSON-LD has no "name"`);
      const addr = biz.address;
      if (!addr) blockers.push(`home: ${t} JSON-LD has no "address" (use the client's real address)`);
      else if (typeof addr === 'object' && !addr.addressLocality) notes.push(`home: ${t} address has no addressLocality`);
      for (const k of ['telephone', 'url', 'openingHoursSpecification', 'image']) if (!biz[k] && !(k === 'openingHoursSpecification' && biz.openingHours)) notes.push(`home: ${t} JSON-LD has no "${k}" (add only if the client confirmed it)`);
      if (JSON.stringify(biz).includes('[DEMO')) blockers.push(`home: ${t} JSON-LD contains [DEMO] data`);
    }
  }

  // Indexing: robots.txt + sitemap.xml
  if (!['public', 'noindex'].includes(seo.indexing)) blockers.push('seo.indexing not set in qa.config.json ("public" or "noindex")');
  else if (seo.indexing === 'public') {
    const robotsRes = await page.request.get(new URL('robots.txt', base).href);
    const robots = robotsRes.ok() ? await robotsRes.text() : '';
    if (!robotsRes.ok()) blockers.push(`robots.txt missing (${robotsRes.status()})`);
    else {
      const groups = robots.split(/\n(?=\s*user-agent:)/i);
      const star = groups.find(g => /user-agent:\s*\*/i.test(g)) || '';
      if (/^\s*disallow:\s*\/\s*$/im.test(star)) blockers.push('robots.txt blocks all crawlers (Disallow: /) while seo.indexing is "public"');
      if (!/^\s*sitemap:/im.test(robots)) notes.push('robots.txt has no Sitemap: line');
    }
    const smRes = await page.request.get(new URL('sitemap.xml', base).href);
    if (!smRes.ok()) blockers.push(`sitemap.xml missing (${smRes.status()})`);
    else {
      const locs = [...(await smRes.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1]);
      if (!locs.length) blockers.push('sitemap.xml has no <loc> entries');
      if (seo.siteUrl) { const off = locs.filter(l => !l.startsWith(seo.siteUrl)); if (off.length) blockers.push(`sitemap.xml: ${off.length} URL(s) not under siteUrl, e.g. ${off[0]}`); }
      const listed = new Set(locs.map(l => { try { const u = new URL(l); const bp = new URL(seo.siteUrl || u.origin + (cfg.basePath || '/')).pathname; return decodeURIComponent(u.pathname).slice(bp.length).replace(/(index)?\.html$/, '').replace(/\/$/, ''); } catch { return l; } }));
      for (const u of urls) { const p = pathOf(u); if (!listed.has(p)) blockers.push(`sitemap.xml does not list /${p}`); }
    }
  }
} finally {
  await browser.close();
}

notes.slice(0, 10).forEach(n => console.log(`  SEO note: ${n}`));
if (blockers.length) { console.log(`SEO (client): ${blockers.length} blocker(s)\n${blockers.map(b => `  - ${b}`).join('\n')}`); process.exit(1); }
console.log(`SEO (client): PASS (${urls.length} page${urls.length > 1 ? 's' : ''}, indexing ${seo.indexing})`);
