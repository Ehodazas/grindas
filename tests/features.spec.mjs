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
  for (const frozen of [false, true]) for (const part of ['nulis ir tuščias plotas', 'netinkamas plotas', 'pakeisti pasirinkimai']) {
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
      if (part !== 'pakeisti pasirinkimai') for (const bad of part === 'netinkamas plotas' ? ['abc', '-5', '9999'] : ['0', '']) {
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
  const S = [['1', 'Apskaičiuoti kainą', 'kiemas'], ['2', 'Apskaičiuoti kainą', 'kiemas'], ['3', 'Apskaičiuoti kainą', 'takas'],
    ['4', 'Gauti sąmatą', null, 'pagrindas'], ['5', 'Gauti sąmatą', null, 'borteliai'], ['6', 'Gauti sąmatą', null, 'vanduo'], ['7', 'Gauti sąmatą', null, 'remontas']];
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
  test('dangos sluoksniai: nuoroda iš pagrindo paruošimo, sena nuoroda, pasirinkimas keičia gylį', async ({ page }) => {
    await open(page); await page.click('#accb-4'); await page.locator('#acc-4').getByRole('link', { name: 'Dangos sluoksniai' }).click();
    await expect(page).toHaveURL(/pagrindas-ir-vandens-nuvedimas\.html#sluoksniai$/);
    await expect(page.locator('#xsecSvg .xs-layer').first()).toBeVisible();
    if (await page.locator('#xsLegend').isVisible()) { // telefone sluoksniai renkami iš sąrašo
      await page.locator('#xsLegend button', { hasText: 'Skaldos pagrindas' }).click(); await expect(page.locator('#xsecInfo h3')).toHaveText('Skaldos pagrindas');
    }
    const d = await page.textContent('#xsDepth');
    await page.locator('#soilSeg label:has([value=molis])').click();
    await expect(page.locator('#xsDepth')).not.toHaveText(d);
    await open(page, '#pagrindas'); await expect(page).toHaveURL(/#sluoksniai$/);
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
    await page.locator('#projects').getByRole('link', { name: 'Norėčiau panašios terasos' }).click();
    await expect(page.locator('#reqSampleText')).toContainText('Pakelta terasa'); await expect(page.locator('#rq-service')).toHaveValue('takai');
    await page.click('#reqSampleClear'); await expect(page.locator('#reqSample')).toBeHidden();
  });

  test('nepatvirtinti duomenys paslėpti, įjungiami config.js, tikri darbai pakeičia pavyzdžius', async ({ page }) => {
    await open(page);
    await expect(page.locator('.demo-tag')).toBeVisible();
    for (const id of ['#atsiliepimai', '#aboutPerson']) await expect(page.locator(id), id).toBeHidden();
    await expect(page.locator('#trustDemo'), 'rodikliai pažymėti').toBeVisible(); await expect(page.locator('#trustDemo')).toContainText('ne patvirtinti');
    expect(await page.locator('main').innerText()).not.toMatch(/Petrauskas/);
    await expect(page.getByTestId('quote').locator('.price-label .demo-label')).toHaveText('Demonstraciniai įkainiai');
    await page.route('**/config.js*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace(/show: false/g, 'show: true').replace('showManager: false', 'showManager: true').replace('warranty: ""', 'warranty: "Sąlygos sutartyje."').replace('projects: []', 'projects: [{ img: "egle-detale", w: 1600, h: 1067, alt: "a", title: "Kiemas", place: "Kaunas", area: 70, materials: "Betonas", service: "kiemai" }]') }); });
    await page.reload();
    for (const id of ['#atsiliepimai', '#reviewsDemo', '#trustStats', '#trustDemo', '#aboutPerson']) await expect(page.locator(id), id).toBeVisible();
    await expect(page.locator('.review')).toHaveCount(3); await expect(page.locator('.review-stars')).toHaveCount(0);
    await expect(page.locator('#duk')).toContainText('Kokia garantija darbams?'); await expect(page.locator('#works-title')).toHaveText('Atlikti darbai');
    await expect(page.locator('.project')).toHaveCount(1); await expect(page.locator('.case dt')).toHaveText(['Medžiagos']);
  });

  test('tikroje svetainėje nepatvirtintų rodiklių ir demo žymų nėra', async ({ page }) => {
    await page.route('**/config.js*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace(/^  demo: true/m, '  demo: false').replace('show: false', 'show: true') }); });
    await open(page);
    for (const id of ['#trustDemo', '#atsiliepimai']) await expect(page.locator(id), id).toBeHidden();
    await expect(page.locator('.stat-value')).toHaveCount(0); await expect(page.locator('.demo-tag, .demo-only')).toHaveCount(0);
  });

  test('lėtas ryšys: padidinta nuotrauka matoma iškart, ryškesnė pakeičia fone', async ({ page }) => {
    await page.route(/-1200\.webp/, async r => { await new Promise(s => setTimeout(s, 2500)); await r.continue().catch(() => {}); });
    // kortelėse paliekama tik 800 px versija, kad 1200 px nebūtų įkelta iš anksto ir tikrai būtų tikrinamas lėtas kelias
    await page.route('**/gallery.js*', async r => { const x = await r.fetch(), t = await x.text(); expect(t).toContain('im.srcset ='); await r.fulfill({ response: x, body: t.replace('im.srcset =', 'im.dataset.off =') }); });
    await page.setViewportSize({ width: 390, height: 844 }); await open(page, 'darbai.html');
    const first = page.locator('.project-photo').first(); await first.scrollIntoViewIfNeeded();
    const seen = () => page.evaluate(() => { const i = document.getElementById('lbImg'); return i.complete && i.naturalWidth > 0 ? i.currentSrc.split('/').pop() : ''; });
    await page.waitForFunction(() => { const i = document.querySelector('.project-photo img'); return i.complete && i.naturalWidth > 0 && i.currentSrc.includes('-800'); });
    const ms = await page.evaluate(async () => { const t = performance.now(); document.querySelector('.project-photo').click(); const i = document.getElementById('lbImg'); while (!(i.complete && i.naturalWidth)) await new Promise(r => setTimeout(r, 10)); return performance.now() - t; });
    expect(ms).toBeLessThan(300); expect(await seen()).toContain('-800');
    await expect.poll(seen, { timeout: 8000 }).toContain('-1200');
  });

  test('lėtas ryšys: pereinant prie neįkeltos lieka ankstesnė nuotrauka, klaida parašoma', async ({ page }) => {
    let block = true; const held = [];
    await page.route(/terasa-laipteliai-800\.webp/, r => { if (block) { held.push(r); return; } return r.abort(); });
    await page.goto('./darbai.html', { waitUntil: 'domcontentloaded' }); // sulaikyta nuotrauka neleistų sulaukti „load“
    await page.evaluate(() => { document.querySelectorAll('.project-photo img').forEach((i, n) => { if (n === 1) { i.removeAttribute('srcset'); i.src = i.src + '?x'; } }); });
    await page.waitForFunction(() => { const i = document.querySelector('.project-photo img'); return i.complete && i.naturalWidth > 0; });
    await page.locator('.project-photo').first().click();
    await expect.poll(() => page.evaluate(() => document.getElementById('lbImg').naturalWidth)).toBeGreaterThan(0);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#lightbox')).toHaveClass(/is-loading/);
    expect(await page.evaluate(() => document.getElementById('lbImg').naturalWidth), 'ne juodas ekranas').toBeGreaterThan(0);
    block = false; for (const r of held) await r.abort();
    await expect(page.locator('#lbStatus')).toContainText('nepavyko'); await expect(page.locator('#lightbox')).not.toHaveClass(/is-loading/);
    await page.keyboard.press('ArrowRight'); await expect(page.locator('#lbStatus')).toBeEmpty();
    await page.keyboard.press('Escape'); await expect(page.locator('#lightbox')).toBeHidden(); await expect(page.locator('.project-photo').first()).toBeFocused();
  });

  test('filtras ir „prieš ir po“ atsiranda tik turint tikrų darbų', async ({ page }) => {
    await open(page, 'darbai.html');
    await expect(page.locator('#filters')).toBeHidden(); await expect(page.locator('.compare')).toHaveCount(0);
    await expect(page.locator('.project')).toHaveCount(8); await expect(page.locator('#worksNote')).toContainText('ne mūsų objektai');
    const P = i => `{ id: "d${i}", img: "egle-detale", w: 1400, h: 933, alt: "a", title: "Darbas ${i}", place: "Garliava", area: 70, problem: "Balos", solution: "Latakas", result: "Sausa", service: "${i % 2 ? 'kiemai' : 'takai'}", services: ["borteliai"]${i === 1 ? ', before: "klojimas-eiga"' : ''}${i === 2 ? ', photos: ["klojimas-eiga"]' : ''} }`;
    await page.route('**/config.js*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('projects: []', 'projects: [' + [1, 2, 3, 4, 5, 6].map(P).join(',') + ']') }); });
    await page.reload();
    await expect(page.locator('h1')).toHaveText('Atlikti darbai'); await expect(page.locator('#filters button')).toHaveCount(3);
    await expect(page.locator('#d1 dt')).toHaveText(['Ko reikėjo', 'Ką padarėme', 'Rezultatas', 'Darbai']);
    await page.locator('#d1 .compare input').focus(); await page.keyboard.press('ArrowRight');
    expect(await page.locator('#d1 .compare').evaluate(e => e.style.getPropertyValue('--cut'))).toBe('51%');
    await page.locator('#filters button', { hasText: 'Takas' }).click(); await expect(page.locator('.project:visible')).toHaveCount(3); await expect(page.locator('#filterStatus')).toHaveText('Rodoma darbų: 3');
    await page.locator('#d2 .project-more button').click(); await expect(page.locator('#lightbox')).toBeVisible(); await page.keyboard.press('Escape');
    await page.locator('#d2').getByRole('link').click(); await expect(page.locator('#reqSampleText')).toContainText('Darbas 2');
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

test.describe('logotipas ir puslapiai @pages', () => {
  const PAGES = ['paslaugos', 'trinkeliu-klojimas', 'kiemu-irengimas', 'takai-ir-terasos', 'pagrindas-ir-vandens-nuvedimas', 'trinkeliu-remontas', 'darbai', 'privatumas'];
  const y = page => page.evaluate(() => Math.round(scrollY));

  for (const spot of ['#duk', '#kontaktai', '#paslaugos']) test(`logotipas iš ${spot} grąžina į puslapio pradžią`, async ({ page }) => {
    await open(page); await page.evaluate(s => document.querySelector(s).scrollIntoView({ behavior: 'instant' }), spot);
    await expect.poll(() => y(page)).toBeGreaterThan(400);
    await page.click('.site-header .brand'); await expect.poll(() => y(page)).toBe(0); await expect(page.locator('h1')).toBeInViewport();
    // antrą kartą, kai URL jau turi #virsus
    await page.evaluate(s => document.querySelector(s).scrollIntoView({ behavior: 'instant' }), spot);
    await expect.poll(() => y(page)).toBeGreaterThan(400); await page.click('.site-header .brand'); await expect.poll(() => y(page)).toBe(0);
  });

  for (const p of PAGES) test(`logotipas iš ${p} veda į pagrindinio puslapio pradžią; Atgal ir Pirmyn veikia`, async ({ page }) => {
    await open(page, p + '.html'); const at = page.url(); await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
    await page.click('.site-header .brand'); await expect(page).toHaveURL(/\/grindas\/$/); await expect(page.locator('.hero h1')).toBeInViewport(); expect(await y(page)).toBe(0);
    await page.goBack(); await expect(page).toHaveURL(at); await expect(page.locator('h1')).toHaveCount(1); if (p === 'darbai') await expect(page.locator('.project')).toHaveCount(8);
    await page.goForward(); await expect(page).toHaveURL(/\/grindas\/$/);
  });

  test('visos vidinės nuorodos ir inkarai veikia, antraštės ir aprašymai unikalūs', async ({ page }) => {
    const seen = {}, titles = new Set(), desc = new Set(), want = [];
    for (const p of ['', ...PAGES.map(x => x + '.html')]) {
      await open(page, p);
      const d = await page.evaluate(() => ({ url: location.pathname, t: document.title, d: document.querySelector('meta[name=description]').content, h1: document.querySelectorAll('h1').length, ids: [...document.querySelectorAll('[id]')].map(e => e.id), links: [...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => h.startsWith(location.origin)) }));
      seen[d.url] = d.ids; titles.add(d.t); desc.add(d.d); want.push(...d.links.map(h => [p, h])); expect(d.h1).toBe(1);
    }
    expect(titles.size).toBe(9); expect(desc.size).toBe(9);
    const bad = want.filter(([, h]) => { const u = new URL(h), ids = seen[u.pathname]; return !ids || (u.hash && !ids.includes(decodeURIComponent(u.hash.slice(1)))); });
    expect(bad).toEqual([]);
  });

  test('paslaugos puslapis perkelia darbų tipą į skaičiuoklę, remontas – į užklausą', async ({ page }) => {
    await open(page, 'takai-ir-terasos.html'); await page.locator('.page-hero').getByTestId('page-cta').click();
    await expect(page.locator('#planner-title')).toBeInViewport(); await expect(page.locator('[name=use][value=takas]')).toBeChecked(); await expect(page).toHaveURL(/grindas\/#skaiciuokle$/);
    await open(page, 'trinkeliu-remontas.html'); await page.locator('.page-hero').getByTestId('page-cta').click();
    await expect(page.locator('#rq-service')).toHaveValue('remontas'); await expect(page.locator('#request-title')).toBeInViewport();
  });

  test('pereinant tarp puslapių išlieka kontaktai ir pasirinkimai, kaina skaičiuojama iš naujo', async ({ page }) => {
    await open(page); await page.fill('#plannerForm [name=area]', '60'); await pick(page, 'Klinkerio trinkelės'); await page.locator('#requestForm [name=name]').scrollIntoViewIfNeeded();
    await fill(page, { comment: 'Vanduo prie garažo' });
    const p1 = await price(page).textContent();
    await open(page, 'darbai.html#takas-borteliai'); await expect(page.locator('#takas-borteliai')).toBeInViewport();
    await page.locator('#takas-borteliai').getByRole('link', { name: 'Norėčiau panašaus tako' }).click();
    await expect(page.locator('#reqSampleText')).toContainText('Lenktas takas'); await expect(page.locator('#rq-service')).toHaveValue('takai');
    for (const [k, v] of [['name', 'Jonas'], ['contact', '+370 612 34567'], ['place', 'Garliava'], ['comment', 'Vanduo prie garažo']]) await expect(page.locator(`#requestForm [name=${k}]`)).toHaveValue(v);
    await expect(price(page)).toHaveText(p1); await expect(page.locator('[name=useCalc]'), 'kiemo kaina prie tako nepridedama').not.toBeChecked();
    // iš paslaugos puslapio pakeitus darbų tipą, kaina ir užklausa naujos
    await open(page, 'takai-ir-terasos.html'); await page.locator('.page-hero').getByTestId('page-cta').click();
    const p2 = await price(page).textContent(); expect(p2).not.toBe(p1); await expect(page.getByTestId('request-calc')).toContainText(p2); await expect(page.getByTestId('request-calc')).not.toContainText(p1);
    await page.fill('#plannerForm [name=area]', '0'); await page.reload();
    await expect(page.locator('#reqCalc')).toBeHidden(); expect(await page.evaluate(() => document.getElementById('reqCalcText').textContent)).toBe('');
  });

  test('dažnas plotas vienu paspaudimu', async ({ page }) => {
    await open(page); const b = page.locator('.pf-quick button', { hasText: /^80$/ }); await b.click();
    await expect(page.locator('#priceM2')).toContainText('plotas 80 m²'); await expect(b).toHaveAttribute('aria-pressed', 'true');
    await page.fill('#plannerForm [name=area]', '81'); await expect(b).toHaveAttribute('aria-pressed', 'false');
  });

  for (const p of PAGES) test(`${p}: telpa visuose pločiuose, valdikliai bent 44 px`, async ({ page }) => {
    await open(page, p + '.html');
    for (const w of [320, 360, 375, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'plotis ' + w).toBeLessThanOrEqual(0);
      if (w === 390 && p !== 'privatumas') expect(await page.evaluate(() => [...document.querySelectorAll('main a, main button, main summary, footer a')].filter(e => e.checkVisibility() && !e.matches('[aria-hidden]')).map(e => [e.textContent.trim().slice(0, 24), e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([t, r]) => t + ' ' + Math.round(r.width) + '×' + Math.round(r.height)))).toEqual([]);
    }
  });
});

test.describe('animacijos @motion', () => {
  test('rodikliai suskaičiuojami iki tikrų reikšmių, skiltys ir žingsniai pasirodo, CTA veikia iškart', async ({ page }) => {
    await open(page);
    const hit = await page.evaluate(() => { const b = document.querySelector('.hero [data-testid=primary-cta]'), r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
    expect(hit, 'mygtukas spaudžiamas animacijos metu').toBe(true);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.hero-title')).opacity)).toBe('1');
    await page.locator('#trustStats').scrollIntoViewIfNeeded();
    await expect(page.locator('.stat-value')).toHaveText(['5 metai', '10+', '350+', '1–2 d.'], { timeout: 6000 });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 60)); } });
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('[data-in], .steps li')].filter(e => e.checkVisibility() && getComputedStyle(e).opacity !== '1').length)).toBe(0);
  });

  test('slenkančią ruletę galima sustabdyti, sumažinus judesį ji stovi', async ({ page }) => {
    await open(page); const play = () => page.evaluate(() => getComputedStyle(document.querySelector('.tape-words')).animationPlayState);
    await page.locator('#tapeRun').scrollIntoViewIfNeeded(); await expect.poll(play).toBe('running');
    const b = page.locator('.tape-stop'); await b.click(); await expect(b).toHaveAttribute('aria-pressed', 'true'); expect(await play()).toBe('paused');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.reload();
    await expect(b).toHaveCount(0); expect(await page.evaluate(() => getComputedStyle(document.querySelector('.tape-words')).animationName)).toBe('none');
    expect(await page.evaluate(() => [...document.querySelectorAll('[data-in]')].filter(e => getComputedStyle(e).opacity !== '1').length)).toBe(0);
  });

  test('greitai perjungiant paslaugas lieka atvira tik viena', async ({ page }) => {
    await open(page); await page.evaluate(() => { for (const i of [2, 3, 5, 2, 6]) document.getElementById('accb-' + i).click(); });
    await expect(page.locator('.acc-panel:visible')).toHaveCount(1); await expect(page.locator('#acc-6')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(a => a.effect?.target?.matches?.('.acc-panel')).length)).toBe(0);
  });
});
