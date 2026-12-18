# DESIGN.md – GRINDAS

> Projekto sprendimų šaltinis. Svetainė demonstracinė: įmonė, kontaktai, kainos, skaičiai ir atsiliepimai pavyzdiniai. Tekstų balsas: dalykiškas, konkretus, „jūs“; sakinį turi galėti pasakyti pats meistras.

## Business
- Pasiūla ir vieta: trinkelių klojimas, kiemų įrengimas ir remontas, Kauno ir Vilniaus regionai.
- Tikslas: kokybiškos užklausos sąmatai. Pagrindinis CTA „Apskaičiuoti kainą“, antrinis „Skambinti“.
- Lankytojas: namo savininkas, dažniausiai telefone; rūpi kaina, ar danga neįdubs, kas atvažiuos, ar sąmata sąžininga.
- Būsena: demo (`config.js` → `demo: true`). Dizaino kryptis: įvairovė 6/10, judesys 5/10, tankis 5/10.
- Taisyklė: atsiliepimai, garantijos sąlygos ir darbų vadovas nerodomi, kol nepatvirtinti. Rodikliai demo svetainėje rodomi su žyma „Demonstraciniai skaičiai“, o kai `demo: false` – tik patvirtinti.

## Business functionality
| Funkcija | Elgsena | Duomenys | Testas |
|---|---|---|---|
| Kainos skaičiuoklė | 4 klausimai; intervalas, €/m², PVM, kas įeina ir neįeina, prielaidos; „Nežinau“ dangai ir pagrindui; be ploto ar su klaida kainos nėra; < 4 ir > 2000 m² bei plokštės įvažiavimui – individualiai | `config.js`: uses, materials, patterns, curbs, mobilization, limits | @calculator + `tests/calc.test.js` |
| Tikslinimas | L forma, pagrindas, borteliai, raštas, spalva, vaizdas (braižomas tik atvėrus) | tas pats | @calculator |
| Užklausa | Paslauga, skaičiuoklės duomenys ir pavyzdys persikelia patys; pasikeitus ar dingus kainai užklausa, laiškas ir juosta atsinaujina tą pačią akimirką; pasirinkus kitą paslaugą kiemo kaina atjungiama; plotas neklausiamas du kartus; be `endpoint` paruošiamas laiškas ir aiškiai parašoma, kad jis neišsiųstas; su `endpoint` siunčiama POST, sėkmė tik gavus 2xx | `config.js`: request, services | @request |
| Paslaugos | Vienas atviras punktas, 7 kontekstiniai mygtukai, nuorodos į paslaugų puslapius | `index.html` | @services |
| Paslaugų puslapiai | `paslaugos.html` (pagal tai, ką žmogus mato kieme) ir 5 paslaugos: kam skirta, darbai, problemos, danga pagal apkrovą, pagrindas, kaina, pavyzdžiai, klausimai. Dangos sluoksniai – pagrindo puslapyje. Borteliai ir vandens nuvedimas sujungti su pagrindu, nes atskiri puslapiai kartotųsi | `turinys/paslaugos.mjs` → `npm run pages` | @pages |
| Kontekstas tarp puslapių | `?darbai=takas`, `?paslauga=remontas&pavyzdys=…`; įvesti laukai laikomi skirtuko `sessionStorage`, kaina visada skaičiuojama iš naujo | – | @pages |
| Pavyzdžiai / atlikti darbai | Pagrindiniame 3, `darbai.html` visi; didinimas iškart rodo jau įkeltą nuotrauką, 1200 px versija pakeičia ją fone; „Norėčiau panašaus kiemo“; įrašius `projects` tampa „Atlikti darbai“, nuo 6 darbų – filtras, su `before` – „prieš ir po“ | gallery, projects | @gallery |
| Apatinė juosta telefone | Skaičiuoklėje kaina ir „Gauti sąmatą“, kitur skambutis; dingsta, kai veiksmas jau ekrane arba pildomas laukas | – | @action-bar |
| Navigacija | Meniu, inkarai, Esc; logotipas iš bet kur grąžina į pagrindinio puslapio pradžią | – | @navigation |
| Ekranai | 320–1440 px: abu hero mygtukai pirmame ekrane, nieko už krašto | – | @responsive |

## Research
- Depth: light – esamos svetainės tobulinimas, ne naujas konceptas. Visi adresai atidaryti 2026-12-18.
- S1 https://klojikai.lt/skaiciuokle – 35/52. Plotas, danga, pagrindas, medžiagos atskirai. Telefone trys plūduriuojantys mygtukai uždengia laukus.
- S2 https://www.installitdirect.com/paver-calculator/ – 42/52. Plotas arba ilgis × plotis, kaina už vienetą, be el. pašto.
- S3 https://www.salefencing.co.uk/driveway-cost-calculator – PVM, kasimas, borteliai ir nuvedimas paaiškinti atskirai.
- S4 https://imrct.com/paver-designer/ – dizainas automatiškai pridedamas prie užklausos.
- S5 https://quantockpaving.co.uk/quote – „Not sure yet“, nuotraukos neprivalomos, paaiškinta, kas bus toliau.
- S6 https://styledpavers.com/estimate/ – užtenka darbų tipo, vietos ir trumpo aprašymo; telefonas šalia.
- S7 https://gartenbau-schroeder.de/garten-landschaftsbau/Pflasterarbeiten – darbai su vieta, dangų rūšys, raštai, DUK.
- S8 https://gebaeudeservice-bartholmai.de/referenzen/ – tiesiai sako, kad nuotraukos savos, iš pavyzdžio kviečia į užklausą.
- S9 https://blome-gartenbau.de/referenzen/arnsberg-traumgarten-terrasse-sowie-neubau-treppe/ – vieta, darbų rūšis, kas padaryta.
- Balai vertinti autoriaus pagal 390 ir 1440 px vaizdus; jų našumas nematuotas (prielaida).

### Research → decisions
| Finding | Applied to | Decision |
|---|---|---|
| S2, S5: pirmiausia paprasti klausimai, rezultatas šalia (patikrinta) | Kompozicija, tinklelis | Klausimai kairėje, rezultatas dešinėje; telefone kaina po klausimų ir apatinėje juostoje |
| S1: plūduriuojantys mygtukai dengia laukus (patikrinta) | Funkcijos | Viena apatinė juosta, kuri dingsta pildant laukus ir kai kaina ar užklausa jau ekrane |
| S2, S3, S4: kaina be kontaktų, aiški apimtis, kontekstas užklausoje (patikrinta) | Funkcijos | Kaina be registracijos, „Įskaičiuota / Neįskaičiuota / Prielaidos“, pasirinkimai persikelia į užklausą |
| S8, S9: rodo savus darbus ir ką padarė (patikrinta) | Funkcijos, galerija | Kol savų darbų nėra, skiltis vadinasi „Dangų pavyzdžiai“ ir parašyta, kad tai ne mūsų objektai |
| S1 oranžinė, S2 žydra su geltona (patikrinta) | Spalva, paletė | Lieka šiltas akmuo, juoda ir ruletės geltona; geltonas tik pagrindinis veiksmas ir matavimas |
| S2: didelė kaina, smulkus paaiškinimas (patikrinta) | Tipografija, šriftas | Kaina 800 svorio lygiaplotiais skaitmenimis, paaiškinimai .92rem; vienas Manrope failas |
| S2: rezultatas keičiasi iškart (patikrinta) | Judesys | Kaina atsinaujina be laukimo, 120 ms ryškumo perėjimas be judėjimo |

## Concept
- Viena mintis: statybininko ruletė. Geltona juosta su padalomis žymi tik tai, kas matuojama, skaičiuojama ar eina seka.
- Signature: statybininko ruletė, kuri juda: po hero išsitraukia ir slenka, skilties viršuje ištiesia padalas, matuoja darbų eigą ir rodiklius. Kartu su kainos skaičiuokle.
- Hero: meistro rankos su trinkele; antraštė, vienas sakinys, du mygtukai, du faktai.
- Seka: Hero → Ruletė → Apie mus su rodikliais → Paslaugos → Skaičiuoklė → Pavyzdžiai → Eiga → (Atsiliepimai, kai yra tikri) → DUK → Užklausa. Skaičiuoklė iškart po paslaugų, nes keturi ar penki mygtukai veda į ją.

## Tokens
| Token | Reikšmė | Pastaba |
|---|---|---|
| --bg / --bg-2 / --paper | #F6F3EE / #EEEAE2 / #FBFAF7 | fonas, skaičiavimo ir užklausos skiltys, laukai |
| --ink / --muted / --dark | #1C1F1D / #5E625D / #1F2321 | tekstas, antrinis, tamsūs paviršiai |
| --tape | #E8B12C | tik pagrindinis veiksmas ir matavimas |
| --font | Manrope 200–800, `assets/fonts/manrope-lt.woff2` | lietuviškos raidės patikrintos @fonts |
| --sec | clamp(44px, 6vw, 88px) | skilčių tarpai |

Mygtukai: geltona ruletė = pagrindinis veiksmas, kontūrinis = antrinis, pabraukta nuoroda = pagalbinis. Valdikliai ne mažesni nei 44 × 44 px.

## Motion plan (personality: ramus darbinis tikslumas; leading lens: Emil Kowalski)
| Animacija | Tikslas | Paleidiklis | Įrankis | Sumažintas judesys |
|---|---|---|---|---|
| Hero: nuotrauka susiklosto iš plokščių; antraštė pakyla 18 px niekada nebūdama permatoma (LCP); aprašymas ir mygtukai per 60–200 ms | pirmas įspūdis, vieną kartą | įkėlus | CSS | iškart |
| Ruletė po hero: išsitraukia iš korpuso, 60 s ratas; korpusas – stabdymo mygtukas; už ekrano sustoja | paaiškinimas, charakteris | įkėlus | CSS transform | stovi, be mygtuko |
| Skilties liniuotė 900 ms, turinys pakyla 18 px, 55 ms žingsnis | būsena: nauja skiltis | pasiekus, vieną kartą | CSS + IntersectionObserver | iškart |
| Darbų eiga: ruletė 1,1 s, žingsniai kas 90 ms | seka | pasiekus | CSS | iškart |
| Paslaugos išskleidimas 240 ms, užvėrimas 180 ms, nutraukiamas | erdvinis ryšys | paspaudus | WAAPI aukštis | iškart |
| DUK ir „Tikslinti“ 240 ms | erdvinis ryšys | paspaudus | CSS `::details-content`, kur palaikoma | iškart |
| Geltonas mygtukas: padalos pasislenka 30 px | atsakas | pelė | CSS | iškart |
| Nuotraukos didinimas: ryškumas 160 ms; laukiant juda ruletė | būsena | paspaudus | CSS | iškart |
| Kainos pasikeitimas, 120 ms ryškumas | būsenos pokytis | pasirinkimas | WAAPI, nutraukiama | iškart |
| Plano forma 240 ms, rašto perėjimas | ryšys tarp skaičiaus ir vaizdo | matmenys, raštas | rAF / CSS | iškart |
| Apatinė juosta 220 ms | erdvinis nuoseklumas | slinkimas | CSS transition | iškart |
| Rodikliai skaičiuojami nuo 0 per 1,2 s, po jais išsitraukia ruletė | paaiškinimas | pasiekus | CSS + rAF | galutinės reikšmės |
- Motion pass: animate atmetė judesį skaičiuoklėje ir užklausoje (jomis naudojamasi, o ne grožimasi). Choreograph: skiltyje viena įeiga, nuotrauka hero – fonas, antraštė – pagrindinis elementas, mygtukai nelaukia. Puslapių perėjimai (`view-transition`) nepridėti: lėtintų kelią iki kainos.

## Decisions log
- 2026-12-19 – `#virsus` perkeltas iš fiksuotos antraštės į puslapio viršų – naršyklė fiksuotą elementą laiko matomu ir neslinkdavo.
- 2026-12-19 – didinant nuotrauką iškart rodoma jau įkelta versija – anksčiau buvo laukiama 1200 px failo ir ekranas likdavo juodas.
- 2026-12-19 – puslapiai generuojami `scripts/pages.mjs`, rezultatas įrašomas į saugyklą – bendra antraštė be naujų priklausomybių.
- 2026-12-19 – pridėti plotai 20, 50, 80, 100 m² – kaina vienu paspaudimu be klaviatūros, telefone viena 44 px eilutė.
- 2026-12-19 – „Vienas kontaktas“ ir „Mokėjimas etapais“ pašalinti – nepatvirtinti pažadai; vietoj jų keliai į visą kiemą ir vieną darbą.
- 2026-12-19 – rodikliai grąžinti savininko prašymu, su demonstracine žyma.
- 2026-12-18 – užklausa apie kainą sužino iškart, ne po ekrano kadro – naršyklei sustabdžius kadrus, po 100 → 0 m² užklausoje likdavo 5 810–8 800 €.
- 2026-12-18 – atsiliepimai, rodikliai, garantija ir darbų vadovas paslėpti – duomenys nepatvirtinti.
- 2026-12-18 – „Dar nežinau“, kas pirks medžiagas, nepridėta – intervalas apimtų nuo vien darbų iki darbų su medžiagomis (60 m² kiemui nuo 2 260 iki 4 830 €), o abi kainas lankytojas palygina vienu paspaudimu.
- 2026-12-18 – „pastelė“ pakeista į „išlyginamasis sluoksnis“ – suprantama ne specialistui.
- 2026-12-18 – vietoj 25 valdiklių planuoklio 4 klausimai – kaina buvo už 7 telefono ekranų.
- 2026-12-18 – piešta „Prieš ir po“ schema pašalinta – nieko neįrodė; tikroms nuotraukoms paruošti `projects` laukai.
- 2026-12-18 – Google įvertinimas, žvaigždutės ir tuščios socialinių tinklų ikonos nerodomos, kol nėra tikrų duomenų.
- 2026-12-18 – nepasirinkta spalva ir raštas į laišką neįrašomi, skaičiuojama nuo pigiausio varianto ir tai parašyta.
- 2026-12-18 – Safari naršyklėje visos skiltys atvaizduojamos iškart – be `requestIdleCallback` puslapio aukštis pasikeisdavo paspaudimo viduryje ir mygtukas nesuveikdavo.
- 2026-12-18 – „Nemokama apžiūra“ pakeista į „Apžiūra“ – sąlyga nepatvirtinta.

## Galutiniai gyvos svetainės rezultatai (2026-12-18)
Adresas: https://ehodazas.github.io/grindas/ · versija f0cc0ed, ankstesnė 2e35b4e

| Rodiklis | Ankstesnė versija | Gyva svetainė | Tikslas |
|---|---|---|---|
| Lighthouse Performance, mobilus (100 / 99 / 100) | mediana 92 | **mediana 100** | ≥ 90 |
| LCP / CLS / TBT, mobilus, mediana | 1,7 s / 0 / 80 ms | 1,5 s / 0 / 80 ms | ≤ 2,5 s / ≤ 0,1 / – |
| Accessibility / Best Practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 | ≥ 95 / – / 100 |
| Puslapio ilgis, 390 px | 11,6 ekrano | 9,8 ekrano | ≤ 10 |
| Iki kainos, 390 px | 4,7 ekrano | 4,1 ekrano | ≤ 5 |
| Hero mygtukų apačia, 320 × 568 | 580 px (už ekrano) | 534 px | ≤ 568 |

- Lokaliai tomis pačiomis sąlygomis LCP mediana 2,5 → 2,4 s, todėl dalis gyvo pagerėjimo gali būti tinklo svyravimas.
- Testai: prieš paskelbimą Chromium 109 ir WebKit 107 praėjo, 0 klaidų, 25 skaičiavimų testai; gyvoje svetainėje Chromium 109 ir WebKit 38 (užklausa, ekranų dydžiai, pagrindinės patikros). Praleisti testai skirti tik kitam įrenginiui.
- Lighthouse kompiuteriui po šio pakeitimo iš naujo nematuotas (anksčiau mediana 87).
- Netikrinta: tikras telefonas, tikra „Safari“, tikras užklausos išsiuntimas. Realių lankytojų duomenų nėra: svetainė neturi analitikos.

## Prieš tikrą paleidimą
Kontaktai, rekvizitai, įkainiai, rodikliai, atsiliepimai, darbų nuotraukos, darbų vadovas, `request.endpoint`, privatumo politika, `demo: false`.

## Skills log
| Skill | Žingsnis | Nauda | Kaina |
|---|---|---|---|
| lt-copywriting | tekstai, klaidos, DUK, terminai, „Apie mus“ | konkretūs pranešimai, be nepatvirtintų pažadų | 1 kartą |
| animate („Emil Kowalski“ principai) | judesio peržiūra, 2026-12-19 ruletės judesys | ramesnė kaina; aiškios kreivės ir trukmės, stabdymas | 2 kartus |
| choreograph („Motion Design“) | hero, skilčių ir darbų eigos seka | viena įeiga skiltyje, mygtukai nelaukia | 1 kartą |
| qa-reviewer | nepriklausoma ekranų ir tekstų peržiūra | 12 pastabų: schemos užrašai telefone, vienodi mygtukai, kalbos pataisos; atmesta – penki geltoni mygtukai paslaugų puslapyje | 1 kartą |
| art-direction `evaluation.md` | konkurentų balai | bendras matas | skaityta |
