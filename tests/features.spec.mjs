// GRINDAS funkcijų testai. Žymos surašytos DESIGN.md „Business functionality“ ir qa.config.json.
import { test, expect } from '@playwright/test';

const open = async (page, q = '') => { await page.goto('./' + q, { waitUntil: 'load' }); };
const price = page => page.locator('#priceBig');
const calc = page => page.getByTestId('calculator');
const pick = (page, label) => calc(page).locator('label', { hasText: new RegExp(`^\\s*${label}\\s*$`) }).first().click();
const euros = async page => (await price(page).textContent()).replace(/[^\d–]/g, '').split('–').map(Number);
// mailto neatidaromas: testas tik tikrina, kas paruošta
const noMail = page => page.evaluate(() => { window.__nav = []; });

test.describe('skaičiuoklė @calculator', () => {
  test('be ploto kaina nerodoma, įvedus plotą rodomas intervalas, €/m², PVM ir apimtis', async ({ page }) => {
    await open(page);
    await expect(price(page)).toHaveText('Įveskite plotą');
    await expect(page.locator('#quoteScope')).toBeHidden();
    await page.fill('#plannerForm [name=area]', '60');
    await expect(price(page)).toHaveText(/^[\d\s]+ – [\d\s]+ €$/);
    const [lo, hi] = await euros(page);
    expect(lo).toBeGreaterThan(0); expect(hi).toBeGreaterThan(lo);
    await expect(page.locator('#priceM2')).toContainText(`${Math.round(lo / 60)}–${Math.round(hi / 60)} € už m²`);
    await expect(page.getByTestId('quote')).toContainText('su PVM');
    for (const id of ['#qIn', '#qOut', '#qAssume']) await expect(page.locator(id)).not.toBeEmpty();
    await expect(page.locator('#quoteBox')).not.toContainText(/vnt\.|%/); // techniniai kiekiai nerodomi
  });

  test('kiekvienas pagrindinis pasirinkimas keičia rezultatą', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60');
    let prev = await price(page).textContent();
    for (const l of ['Įvažiavimas', 'Klinkerio trinkelės', 'Tik darbai', 'Nežinau']) {
      await pick(page, l);
      await expect(price(page), l).not.toHaveText(prev);
      prev = await price(page).textContent();
    }
  });

  test('netinkama įvestis: klaida prie lauko, senos kainos nebėra', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60');
    for (const bad of ['abc', '-5', '0', '1e3']) {
      await page.fill('#plannerForm [name=area]', bad);
      await expect(price(page)).toHaveText('Kaina neapskaičiuota');
      await expect(page.locator('#err-area')).not.toBeEmpty();
      await expect(page.locator('#plannerForm [name=area]')).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator('#quoteMsg')).toContainText('nebegalioja');
      await expect(page.locator('#breakdown')).toBeHidden();
    }
    await page.fill('#plannerForm [name=area]', '60,5');
    await expect(price(page)).toContainText('€');
    await expect(page.locator('#err-area')).toBeEmpty();
  });

  test('nestandartiniai atvejai nukreipiami individualiai', async ({ page }) => {
    await open(page);
    for (const a of ['2', '5000']) { await page.fill('#plannerForm [name=area]', a); await expect(price(page)).toHaveText('Tik individualiai'); }
    await page.fill('#plannerForm [name=area]', '60'); await pick(page, 'Įvažiavimas'); await pick(page, 'Didelio formato plokštės');
    await expect(price(page)).toHaveText('Tik individualiai');
    await expect(page.locator('#quoteMsg')).toContainText('netinka');
  });

  test('ilgis × plotis ir L forma', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60'); const byArea = await euros(page);
    await page.click('#modeToggle');
    expect(await page.evaluate(() => document.activeElement.name)).toBe('a');
    await page.fill('[name=a]', '10'); await expect(price(page)).toHaveText('Įveskite plotą');
    await page.fill('[name=b]', '6');
    await expect(page.locator('#priceM2')).toContainText('plotas 60 m²');
    expect(Math.abs((await euros(page))[0] - byArea[0])).toBeLessThan(60); // skiriasi tik bortelių ilgis
    await page.click('#calcMore > summary'); await pick(page, 'L formos');
    await expect(page.locator('[name=ca]')).toBeVisible();
    await page.fill('[name=ca]', '4'); await page.fill('[name=cb]', '3');
    await expect(page.locator('#priceM2')).toContainText('plotas 48 m²');
    await page.fill('[name=ca]', '12');
    await expect(price(page)).toHaveText('Kaina neapskaičiuota');
    await expect(page.locator('#err-ca')).toContainText('mažesnė');
    await page.click('#modeToggle'); await expect(page.locator('#plannerForm [name=area]')).toBeVisible();
  });

  test('papildomi nustatymai: pagrindas, borteliai, raštas, spalva, vaizdas', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60');
    await expect(page.locator('#plannerSvg > *')).toHaveCount(0); // vaizdas nebraižomas, kol nereikia
    await page.click('#calcMore > summary');
    await expect(page.locator('#plannerSvg .pv-fill').first()).toBeAttached();
    await expect(page.locator('#plannerSvgDesc')).toContainText('ne techninis projektas');
    const base = await euros(page);
    await pick(page, 'Jau paruoštas'); expect((await euros(page))[1]).toBeLessThan(base[1]);
    await expect(page.locator('#qOut')).toContainText('agrindo paruošimas');
    await pick(page, 'Reikia ruošti'); expect(await euros(page)).toEqual(base);
    await page.locator('[name=curbs]').uncheck(); expect((await euros(page))[0]).toBeLessThan(base[0]);
    await page.locator('[name=curbs]').check();
    await pick(page, 'Eglutė'); expect((await euros(page))[0]).toBeGreaterThan(base[0]);
    const c = await euros(page); await pick(page, 'Rudens mišinys'); expect((await euros(page))[0]).toBeGreaterThan(c[0]);
    await page.click('.pv-view[data-view=top]');
    await expect(page.locator('.pv-figure')).not.toHaveClass(/is-iso/);
  });

  test('išskaidymo eilutės sudaro rodomą kainą', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60'); await page.click('#breakdown > summary'); await pick(page, 'Terasa');
    const n = t => Number(t.replace(/\D/g, ''));
    const rows = await page.locator('#estimateBody tr').evaluateAll(r => r.map(x => [...x.querySelectorAll('td')].map(d => d.textContent)));
    expect(rows.length).toBe(5);
    expect([0, 1].map(i => rows.reduce((t, r) => t + n(r[i]), 0))).toEqual(await euros(page));
  });

  test('nežinantis kliento kelias: tiesiai į užklausą be skaičiuoklės', async ({ page }) => {
    await open(page);
    await calc(page).getByRole('link', { name: /Nežinau ploto/ }).click();
    await expect(page.locator('#rq-service')).toHaveValue('kita');
    await expect(page.locator('#reqCalc')).toBeHidden();
    await expect(page.locator('#rq-name')).toBeInViewport();
  });

  test('nuoroda su pasirinkimais ir sena planuoklio nuoroda', async ({ page }) => {
    await open(page, '?planas=1&f=l&a=12&b=7&ca=5&cb=3&u=ivaziavimas&m=klinkeris&r=pintine&c=ruda&p=1&k=1&w=10#planuoklis');
    await expect(page.locator('#planShared')).toBeVisible();
    await expect(page.locator('#priceM2')).toContainText('plotas 69 m²');
    await expect(page.locator('#skaiciuokle')).toBeInViewport();
  });
});

// Spaudžiama iškart po pildymo: tai pagauna puslapio poslinkį paspaudimo viduryje (buvo Safari variklyje)
const submit = page => page.click('#reqSubmit');
const fill = async (page, o = {}) => {
  const v = { name: 'Jonas', contact: '+370 612 34567', place: 'Garliava', ...o };
  for (const k of Object.keys(v)) await page.fill(`#requestForm [name=${k}]`, v[k]);
};

test.describe('užklausa @request', () => {
  test('tuščia ir klaidinga forma: lietuviškos klaidos, fokusas, nieko neparuošiama', async ({ page }) => {
    await open(page); await submit(page);
    await expect(page.locator('#err-name')).toContainText('vardą');
    await expect(page.locator('#rq-name')).toBeFocused();
    await fill(page, { contact: 'labas' }); await submit(page);
    await expect(page.locator('#err-contact')).toContainText('Patikrinkite');
    await expect(page.locator('#reqResult')).toBeHidden();
  });

  test('skaičiuoklės kontekstas persikelia, atsinaujina ir patenka į tekstą', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60'); await pick(page, 'Terasa');
    await page.getByTestId('quote-cta').click();
    await expect(page.locator('#rq-service')).toHaveValue('takai');
    await expect(page.getByTestId('request-calc')).toContainText('60 m²');
    await expect(page.locator('#reqArea'), 'plotas neklausiamas antrą kartą').toBeHidden();
    const p1 = await price(page).textContent();
    await expect(page.getByTestId('request-calc')).toContainText(p1);
    await page.fill('#plannerForm [name=area]', '80'); await pick(page, 'Įvažiavimas');
    const p2 = await price(page).textContent(); expect(p2).not.toBe(p1);
    await expect(page.getByTestId('request-calc')).toContainText(p2);
    await expect(page.getByTestId('request-calc')).toContainText('80 m²');
    await expect(page.locator('#rq-service')).toHaveValue('kiemai');
    await fill(page, { comment: 'Senas trinkeles panaudoti' }); await noMail(page); await submit(page);
    const text = page.getByTestId('request-text');
    await expect(text).toHaveValue(new RegExp(p2.replace(/[\s]/g, '\\s')));
    const val = await text.inputValue();
    for (const s of ['Jonas', '+370 612 34567', 'Garliava', '80 m²', 'Įvažiavimas', 'Senas trinkeles', 'planas=1']) expect(val).toContain(s);
    expect(val.replace(/https?:\S+/g, ""), 'nepasirinktas raštas ir spalva neįrašomi').not.toMatch(/raštas|pilka/i);
    // pakeitus duomenis tekstas atsinaujina, išjungus – skaičiuoklės dalies nelieka
    await page.fill('#plannerForm [name=area]', '90'); await expect(text).toHaveValue(/90 m²/);
    await page.locator('[name=useCalc]').uncheck(); await expect(text).not.toHaveValue(/Skaičiuoklės duomenys/);
  });

  // Regresija: 100 m² įvažiavimas → 0 m²; užklausoje likdavo 5 810 – 8 800 €, kai naršyklė stabdo kadrus
  for (const frozen of [false, true]) for (const part of ['netinkamas plotas', 'pakeisti pasirinkimai']) {
    test(`nebegaliojanti sąmata nelieka niekur: ${part}${frozen ? ' (kadrai sustabdyti)' : ''}`, async ({ page }) => {
      await open(page);
      const set = async v => { await page.fill('#plannerForm [name=area]', v); };
      const click = sel => page.evaluate(q => document.querySelector(q).click(), sel);
      const state = () => page.evaluate(() => ({ price: document.getElementById('priceBig').textContent, shown: !document.getElementById('reqCalc').hidden, ctx: document.getElementById('reqCalcText').textContent, bar: document.getElementById('abPrice').textContent, letter: document.getElementById('reqText').value + decodeURIComponent(document.getElementById('reqOpen').href) }));
      await click('[name=use][value=ivaziavimas]'); await set('100');
      await page.getByTestId('quote-cta').click(); await fill(page, { comment: 'Mano komentaras' }); await submit(page);
      await expect(page.locator('#reqResult')).toBeVisible();
      if (frozen) await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
      let old = (await state()).price; expect(old).toContain('€');
      const kept = async () => { for (const [k, v] of [['name', 'Jonas'], ['contact', '+370 612 34567'], ['place', 'Garliava'], ['comment', 'Mano komentaras']]) expect(await page.inputValue(`#requestForm [name=${k}]`)).toBe(v); };
      if (part === 'netinkamas plotas') for (const bad of ['0', '', 'abc', '-5', '9999']) {
        await set(bad); let s = await state();
        expect(s.price, bad).not.toContain('€'); expect(s.bar, bad).toBe(''); expect(s.ctx + s.letter, bad).not.toContain('€');
        if (bad !== '9999') { expect(s.shown, bad).toBe(false); expect(s.ctx).toBe(''); }
        await click('[data-testid=quote-cta]'); expect((await state()).ctx + (await state()).letter, 'pakartotinis paspaudimas').not.toContain('€');
        await set('100'); s = await state(); expect(s.ctx).toContain(old); expect(s.letter).toContain(old); await kept();
      }
      const change = { 'darbų tipas': '[name=use][value=takas]', danga: '[name=material][value=klinkeris]', 'danga nežinoma': '[name=material][value=nezinau]', 'tik darbai': '[name=materials][value=no]', pagrindas: '[name=prep][value=no]', borteliai: '[name=curbs]', matmenys: '#modeToggle' };
      if (part === 'pakeisti pasirinkimai') for (const [name, sel] of Object.entries(change)) {
        await click(sel);
        if (sel === '#modeToggle') { const e = await state(); expect(e.ctx + e.letter, 'tušti matmenys').not.toContain('€'); await page.fill('#plannerForm [name=a]', '12'); await page.fill('#plannerForm [name=b]', '7'); }
        const s = await state(); expect(s.price, name).not.toBe(old);
        for (const k of ['ctx', 'letter']) { expect(s[k], `${name}: ${k}`).toContain(s.price); expect(s[k], `${name}: ${k}`).not.toContain(old); }
        expect(s.bar, name).toBe(s.price); old = s.price; await kept();
      }
    });
  }

  test('pasirinkus kitą paslaugą kiemo kaina atjungiama, savo plotą lankytojas įrašo pats', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60'); await page.getByTestId('quote-cta').click();
    await expect(page.locator('[name=useCalc]')).toBeChecked();
    await page.selectOption('#rq-service', 'remontas');
    await expect(page.locator('[name=useCalc]')).not.toBeChecked(); await expect(page.locator('#reqArea')).toBeVisible();
    await fill(page, { area: '25' }); await submit(page);
    const t = await page.getByTestId('request-text').inputValue(); expect(t).toContain('Plotas: 25 m²'); expect(t).not.toContain('€'); expect(t).not.toContain('60 m²');
  });

  test('aiškiai parašyta, kad laiškas neišsiųstas; kopijavimas ir mailto', async ({ page, context, browserName }) => {
    await open(page); await fill(page); await submit(page);
    const r = page.locator('#reqResult');
    await expect(r).toContainText('dar neišsiųstas'); await expect(r).toContainText('nebus pristatytas');
    await expect(r).not.toContainText(/gavome|užklausa išsiųsta/i);
    await expect(r).toBeFocused();
    const href = await page.getAttribute('#reqOpen', 'href');
    expect(href).toMatch(/^mailto:info@grindas\.example\?subject=/); expect(decodeURIComponent(href)).toContain('Garliava');
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']); // WebKit šio leidimo nežino
    await page.click('#reqCopy'); await expect(page.locator('#copyStatus')).toHaveText('Nukopijuota');
    if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Jonas');
  });

  test('paruošta integracija: sėkmė tik gavus atsakymą, klaida siūlo kitą kelią', async ({ page }) => {
    await page.route('**/config.js*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('endpoint: ""', 'endpoint: "https://forma.test/x"') }); });
    let status = 500; const got = [];
    await page.route('https://forma.test/x', r => { got.push(r.request().postDataBuffer()?.toString('utf8') || ''); return r.fulfill({ status, headers: { 'access-control-allow-origin': '*' }, body: '{}' }); });
    await open(page); await fill(page);
    await expect(page.locator('#rq-photos')).toBeVisible();
    await page.locator('#rq-photos').setInputFiles({ name: 'kiemas.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') });
    await submit(page); await expect(page.locator('#reqResult')).toContainText('išsiųsti nepavyko');
    status = 200; await submit(page); await expect(page.locator('#reqResultTitle')).toHaveText('Užklausa išsiųsta');
    expect(got).toHaveLength(2); expect(got[1]).toContain('kiemas.jpg'); expect(got[1]).toContain('Garliava');
  });
});

test.describe('paslaugos @services', () => {
  const S = [['1', 'Apskaičiuoti kainą', 'kiemas'], ['2', 'Apskaičiuoti kiemo kainą', 'kiemas'], ['3', 'Apskaičiuoti kainą', 'takas'],
    ['4', 'Gauti pasiūlymą', null, 'pagrindas'], ['5', 'Gauti pasiūlymą', null, 'borteliai'], ['6', 'Užsisakyti apžiūrą', null, 'vanduo'], ['7', 'Gauti remonto sąmatą', null, 'remontas']];
  for (const [n, label, use, service] of S) {
    test(`paslauga ${n}: „${label}“ perkelia pasirinkimą`, async ({ page }) => {
      await open(page); await page.fill('#plannerForm [name=area]', '60');
      if (n === '3') await pick(page, 'Įvažiavimas');
      if ((await page.getAttribute(`#accb-${n}`, 'aria-expanded')) !== 'true') await page.click(`#accb-${n}`);
      await page.locator(`#acc-${n}`).getByRole('link', { name: label, exact: true }).click();
      if (use) {
        await expect(page.locator(`[name=use][value=${use}]`)).toBeChecked();
        await expect(page.locator('#planner-title')).toBeInViewport();
      } else {
        await expect(page.locator('#rq-service')).toHaveValue(service);
        await expect(page.locator('[name=useCalc]')).not.toBeChecked(); // kiemo kaina nepridedama prie kitos paslaugos
        await expect(page.locator('#request-title')).toBeInViewport();
      }
    });
  }
  test('dangos sluoksniai atveriami iš pagrindo paruošimo', async ({ page }) => {
    await open(page); await page.click('#accb-4'); await page.click('#layersToggle');
    await expect(page.locator('#xsecSvg .xs-layer').first()).toBeVisible();
    const d = await page.textContent('#xsDepth');
    await page.locator('#soilSeg label:has([value=molis])').click();
    await expect(page.locator('#xsDepth')).not.toHaveText(d);
    await page.click('#layersClose'); await expect(page.locator('#layersBody')).toBeHidden();
    await expect(page.locator('#layersToggle')).toBeFocused();
  });
});

test.describe('galerija @gallery', () => {
  test('pavyzdžiai nepateikiami kaip įmonės darbai; didinimas klaviatūra; kontekstas užklausoje', async ({ page }) => {
    await open(page);
    await expect(page.locator('#projektai')).toContainText('ne mūsų objektai');
    await expect(page.locator('#projects')).not.toContainText(/\d+ m²|Kaun|Viln/);
    const first = page.locator('.project-photo').first(); await first.focus(); await page.keyboard.press('Enter');
    const box = page.locator('#lightbox'); await expect(box).toBeVisible();
    const t = await page.textContent('#lbTitle'); await page.keyboard.press('ArrowRight'); await expect(page.locator('#lbTitle')).not.toHaveText(t);
    await page.keyboard.press('Escape'); await expect(box).toBeHidden(); await expect(first).toBeFocused();
    await page.locator('#projects').getByRole('link', { name: 'Noriu panašios terasos' }).click();
    await expect(page.locator('#reqSampleText')).toContainText('Pakelta terasa'); await expect(page.locator('#rq-service')).toHaveValue('takai');
    await page.click('#reqSampleClear'); await expect(page.locator('#reqSample')).toBeHidden();
  });

  test('nepatvirtinti duomenys paslėpti, įjungiami config.js, tikri darbai pakeičia pavyzdžius', async ({ page }) => {
    await open(page);
    await expect(page.locator('.demo-tag')).toBeVisible();
    for (const id of ['#atsiliepimai', '#trustStats', '#trustDemo', '#aboutPerson']) await expect(page.locator(id), id).toBeHidden();
    await expect(page.locator('body'), 'nepatvirtinti teiginiai').not.toContainText(/350\+|10\+|metų patirtis/);
    expect(await page.locator('main').innerText()).not.toMatch(/Petrauskas|garantij/i);
    await expect(page.getByTestId('quote').locator('.price-label .demo-label')).toHaveText('Demonstraciniai įkainiai');
    await page.route('**/config.js*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace(/show: false/g, 'show: true').replace('showManager: false', 'showManager: true').replace('warranty: ""', 'warranty: "Sąlygos sutartyje."').replace('projects: []', 'projects: [{ img: "egle-detale", w: 1600, h: 1067, alt: "a", title: "Kiemas", place: "Kaunas", area: 70, materials: "Betonas", service: "kiemai" }]') }); });
    await page.reload();
    for (const id of ['#atsiliepimai', '#reviewsDemo', '#trustStats', '#trustDemo', '#aboutPerson']) await expect(page.locator(id), id).toBeVisible();
    await expect(page.locator('.review')).toHaveCount(3); await expect(page.locator('.review-stars')).toHaveCount(0);
    await expect(page.locator('#duk')).toContainText('Kokia garantija darbams?'); await expect(page.locator('#works-title')).toHaveText('Atlikti darbai');
    await expect(page.locator('.project')).toHaveCount(1); await expect(page.locator('.case dt')).toHaveText(['Medžiagos']);
  });

  test('nėra niekur nevedančių nuorodų', async ({ page }) => {
    await open(page);
    const bad = await page.evaluate(() => [...document.querySelectorAll('a')].filter(a => !a.hidden).filter(a => { const h = a.getAttribute('href'); return !h || h === '#' || (h[0] === '#' && !document.getElementById(h.slice(1))); }).map(a => a.outerHTML.slice(0, 80)));
    expect(bad).toEqual([]);
    await expect(page.locator('.social-link')).toHaveCount(0);
  });
});

test.describe('apatinė juosta @action-bar', () => {
  test('kaina skaičiuoklėje, skambutis kitur, nieko neuždengia', async ({ page, isMobile }) => {
    await open(page); const bar = page.locator('#actionBar');
    if (!isMobile) { await expect(bar).toBeHidden(); return; }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(bar).toHaveAttribute('data-mode', 'off'); // hero turi savo „Skambinti“
    const to = sel => page.evaluate(s => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center', behavior: 'instant' }); }, sel);
    await to('#serviceAcc'); await expect(bar).toHaveAttribute('data-mode', 'call');
    await expect(bar.locator('.ab-call')).toHaveAttribute('href', /^tel:/);
    await to('#planner-title'); await expect(bar).toHaveAttribute('data-mode', 'off'); // kainos dar nėra
    await page.fill('#plannerForm [name=area]', '60'); await expect(bar).toHaveAttribute('data-mode', 'off'); // pildomas laukas
    await page.evaluate(() => document.activeElement.blur()); await to('#useChips');
    await expect(bar).toHaveAttribute('data-mode', 'quote'); await expect(page.locator('#abPrice')).toHaveText(await price(page).textContent());
    await to('.quote-main'); await expect(bar).toHaveAttribute('data-mode', 'off');
    await to('#useChips'); await page.locator('.ab-quote a').click();
    await expect(page.locator('#request-title')).toBeInViewport(); await expect(bar).toHaveAttribute('data-mode', 'off');
    await expect(page.locator('#reqCalc')).toBeVisible();
  });

  // Atidaryta klaviatūra: lieka maždaug 60 % ekrano aukščio
  for (const [w, h] of [[360, 360], [390, 500]]) {
    test(`atidarius klaviatūrą (${w}×${h}) laukai, klaidos ir kaina neuždengti`, async ({ page, isMobile }) => {
      test.skip(!isMobile, 'tik telefone');
      await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page);
      await page.fill('#plannerForm [name=area]', '60');
      await page.setViewportSize({ width: w, height: h });
      const bar = page.locator('#actionBar');
      const free = sel => page.evaluate(s => { const e = document.querySelector(s), b = e.getBoundingClientRect(), head = document.querySelector('.site-header').getBoundingClientRect().bottom;
        return { top: b.top >= head - 1, bottom: b.bottom <= innerHeight + 1, hit: e.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)) }; }, sel);
      const ok = { top: true, bottom: true, hit: true };
      const focus = async sel => { await page.locator(sel).focus(); await page.locator(sel).evaluate(e => e.scrollIntoView({ block: 'nearest', behavior: 'instant' })); await expect(bar).toHaveAttribute('data-mode', 'off'); await expect(bar).toBeHidden(); expect(await free(sel), sel).toEqual(ok); };
      await focus('#plannerForm [name=area]');
      await page.click('#modeToggle');
      for (const n of ['a', 'b']) await focus(`#plannerForm [name=${n}]`);
      await page.click('#calcMore > summary'); await pick(page, 'L formos');
      for (const n of ['ca', 'cb']) await focus(`#plannerForm [name=${n}]`);
      await page.fill('#plannerForm [name=a]', ''); // be kainos užklausoje rodomas ir ploto laukas
      for (const id of ['rq-service', 'rq-name', 'rq-contact', 'rq-place', 'rq-area', 'rq-comment']) await focus('#' + id);
    });
  }

  test('juosta neuždengia nė vieno skaičiuoklės valdiklio', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tik telefone');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page);
    await page.fill('#plannerForm [name=area]', '60'); await page.click('#calcMore > summary'); await page.evaluate(() => document.activeElement.blur());
    const covered = await page.evaluate(async () => {
      const out = [], bar = document.getElementById('actionBar'), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      let quote = 0;
      for (const e of document.querySelectorAll('#plannerForm label, #plannerForm button, #plannerForm summary, #plannerForm a')) {
        if (!e.checkVisibility() || !e.getBoundingClientRect().width || e.closest('[hidden]')) continue;
        scrollTo({ top: scrollY + e.getBoundingClientRect().top - innerHeight, behavior: 'instant' }); e.scrollIntoView({ block: 'nearest', behavior: 'instant' }); await frame();
        if (bar.dataset.mode === 'quote') quote++;
        const b = e.getBoundingClientRect(), hit = document.elementFromPoint(b.left + b.width / 2, b.bottom - 3);
        if (hit && bar.contains(hit)) out.push(e.textContent.trim().slice(0, 30));
      }
      return { out, quote };
    });
    expect(covered.quote).toBeGreaterThan(10); expect(covered.out).toEqual([]);
  });

  for (const [w, h] of [[360, 640], [390, 844]]) {
    test(`klaviatūra pasiekti elementai neuždengti ${w}×${h}`, async ({ page, isMobile }) => {
      test.skip(!isMobile && w === 360, ''); if (!isMobile) return;
      await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page);
      await page.fill('#plannerForm [name=area]', '60');
      for (let i = 0; i < 45; i++) {
        await page.keyboard.press('Tab');
        const covered = await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
          const a = document.activeElement, t = a.matches('input[type=radio],input[type=checkbox]') ? a.closest('label') : a, b = t.getBoundingClientRect();
          const bar = document.getElementById('actionBar'), head = document.querySelector('.site-header');
          if (a === document.body || bar.contains(a) || head.contains(a)) return r('');
          const hit = document.elementFromPoint(b.left + b.width / 2, Math.min(b.top + 22, b.bottom - 4));
          r(hit && (bar.contains(hit) || head.contains(hit)) ? t.outerHTML.slice(0, 90) : '');
        }))));
        expect(covered).toBe('');
      }
    });
  }
});

test.describe('sumažintas judesys @reduced-motion', () => {
  test('turinys matomas iškart, be animacijų', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page);
    await expect(page.locator('.hero-tile')).toHaveCount(0); await expect(page.locator('.hero-photo img')).toHaveCSS('opacity', '1');
    await page.fill('#plannerForm [name=area]', '60'); await expect(price(page)).toContainText('€');
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.effect.getTiming().duration > 1).length)).toBe(0);
  });

  test('greitai keičiami pasirinkimai: perėjimai nutraukiami, kaina teisinga iškart', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60');
    const r = await page.evaluate(() => { const el = document.getElementById('priceBig'); let max = 0;
      for (const v of ['ivaziavimas', 'takas', 'terasa', 'kiemas', 'ivaziavimas']) { document.querySelector(`[name=use][value=${v}]`).click(); max = Math.max(max, el.getAnimations().length); }
      return { max, text: el.textContent, q: window.GrindasQuote.price }; });
    expect(r.max).toBeLessThanOrEqual(1); expect(r.text).toBe(r.q);
  });
});

test.describe('44 px paspaudžiami elementai @a11y', () => {
  test('visi matomi valdikliai bent 44 × 44 px', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60'); await page.click('#calcMore > summary');
    const small = await page.evaluate(() => [...document.querySelectorAll('a,button,summary,select,textarea,input[type=text],label:has(input[type=radio],input[type=checkbox])')]
      .filter(e => !e.matches('.skip, p:not(.acc-cta,.request-call) a, p.hint a') && e.checkVisibility({ visibilityProperty: true })).map(e => [e, e.getBoundingClientRect()])
      .filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5)).map(([e, r]) => (e.textContent || e.name).trim().slice(0, 24) + ` ${Math.round(r.width)}×${Math.round(r.height)}`));
    expect(small).toEqual([]);
  });
});

test.describe('ekranų dydžiai @responsive', () => {
  for (const [w, h] of [[320, 568], [360, 640], [375, 812], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
    test(`${w}×${h}: abu hero mygtukai pirmame ekrane, nieko už krašto`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h }); await open(page); await page.evaluate(() => document.fonts.ready);
      for (const b of await page.locator('.hero-actions .btn').all()) { const r = await b.boundingBox(); expect(r.y + r.height).toBeLessThanOrEqual(h); expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x + r.width).toBeLessThanOrEqual(w); expect(await b.evaluate(e => { const g = document.createRange(), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n = 0; while (w.nextNode()) if (w.currentNode.data.trim()) { g.selectNodeContents(w.currentNode); n = Math.max(n, g.getClientRects().length); } return n; }), 'mygtuko tekstas vienoje eilutėje').toBe(1); }
      await page.fill('#plannerForm [name=area]', '100'); await page.click('#calcMore > summary');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => [...document.querySelectorAll('#plannerForm *, .quote *, #requestForm *')].filter(e => e.checkVisibility() && !e.closest('svg') && !e.matches('.sr-only') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName))).toEqual([]);
    });
  }
});
