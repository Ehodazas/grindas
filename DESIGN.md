# DESIGN.md – GRINDAS

> Projekto sprendimų šaltinis. Svetainė demonstracinė: įmonė, kontaktai, kainos, skaičiai ir atsiliepimai pavyzdiniai.

## Business
- Pasiūla ir vieta: trinkelių klojimas, kiemų įrengimas ir remontas, Kauno ir Vilniaus regionai.
- Tikslas: kokybiškos užklausos sąmatai. Pagrindinis CTA „Apskaičiuoti kainą“, antrinis „Skambinti“.
- Lankytojas: namo savininkas, dažniausiai telefone; rūpi kaina, ar danga neįdubs, kas atvažiuos, ar sąmata sąžininga.
- Būsena: demo (`config.js` → `demo: true`). Dizaino kryptis: įvairovė 6/10, judesys 3/10, tankis 5/10.
- Taisyklė: nepatvirtinti duomenys (atsiliepimai, rodikliai, garantija, darbų vadovas) pagal nutylėjimą nerodomi; įjungiami `config.js`.

## Business functionality
| Funkcija | Elgsena | Duomenys | Testas |
|---|---|---|---|
| Kainos skaičiuoklė | 4 klausimai; intervalas, €/m², PVM, kas įeina ir neįeina, prielaidos; „Nežinau“ dangai ir pagrindui; be ploto ar su klaida kainos nėra; < 4 ir > 2000 m² bei plokštės įvažiavimui – individualiai | `config.js`: uses, materials, patterns, curbs, mobilization, limits | @calculator + `tests/calc.test.js` |
| Tikslinimas | L forma, pagrindas, borteliai, raštas, spalva, vaizdas (braižomas tik atvėrus) | tas pats | @calculator |
| Užklausa | Paslauga, skaičiuoklės duomenys ir pavyzdys persikelia patys; pasikeitus ar dingus kainai užklausa, laiškas ir juosta atsinaujina tą pačią akimirką; pasirinkus kitą paslaugą kiemo kaina atjungiama; plotas neklausiamas du kartus; be `endpoint` paruošiamas laiškas ir aiškiai parašoma, kad jis neišsiųstas; su `endpoint` siunčiama POST, sėkmė tik gavus 2xx | `config.js`: request, services | @request |
| Paslaugos | Vienas atviras punktas, 7 kontekstiniai mygtukai, dangos sluoksniai prie „Pagrindo paruošimo“ | `index.html`, layers | @services |
| Pavyzdžiai / atlikti darbai | Didinimas, „Noriu panašaus kiemo“; įrašius `projects` skiltis tampa „Atlikti darbai“ | gallery, projects | @gallery |
| Apatinė juosta telefone | Skaičiuoklėje kaina ir „Gauti sąmatą“, kitur skambutis; dingsta, kai veiksmas jau ekrane arba pildomas laukas | – | @action-bar |
| Navigacija | Meniu, inkarai, Esc | – | @navigation |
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
- Signature: kiemo kainos skaičiuoklė su pasirenkamu dangos vaizdu.
- Hero: meistro rankos su trinkele; antraštė, vienas sakinys, du mygtukai, du faktai.
- Seka: Hero → Apie mus → Paslaugos → Skaičiuoklė → Pavyzdžiai → Eiga → (Atsiliepimai, kai yra tikri) → DUK → Užklausa. Skaičiuoklė iškart po paslaugų, nes keturi ar penki mygtukai veda į ją.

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
| Hero nuotrauka susiklosto iš plokščių; nuotrauka matoma nuo pirmo kadro | pirmas įspūdis, vieną kartą | įkėlus | CSS | nuotrauka iškart |
| Kainos pasikeitimas, 120 ms ryškumas | būsenos pokytis | pasirinkimas | WAAPI, nutraukiama | iškart |
| Plano forma 240 ms, rašto perėjimas | ryšys tarp skaičiaus ir vaizdo | matmenys, raštas | rAF / CSS | iškart |
| Apatinė juosta 220 ms | erdvinis nuoseklumas | slinkimas | CSS transition | iškart |
| Rodikliai ir ruletė, vieną kartą | paaiškinimas | pasiekus | CSS + rAF | galutinės reikšmės |
- Motion pass: animate peržiūra pašalino kainos judėjimą vedant skaičius, sutrumpino plano, perspektyvos ir nuotraukų perėjimus, hover judesį paliko tik pelei. Choreograph nenaudotas, nes kartu juda tik hero plokštės, kurių seka jau nustatyta.

## Decisions log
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
Adresas: https://ehodazas.github.io/grindas/ · versija 2e35b4e

| Rodiklis | Prieš pakeitimus | Gyva svetainė | Tikslas |
|---|---|---|---|
| Lighthouse Performance, mobilus (85 / 92 / 92) | mediana 75 | **mediana 92** | ≥ 90 |
| LCP / CLS / TBT, mobilus, mediana | 3,6 s / 0 / 560 ms | 1,7 s / 0 / 80 ms | ≤ 2,5 s / ≤ 0,1 / – |
| Accessibility / Best Practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 | ≥ 95 / – / 100 |
| Lighthouse Performance, kompiuteris (87 / 84 / 95) | 99 | mediana 87 | – |
| Sąveikos prie 4× sulėtinto procesoriaus (laboratorija) | nematuota | skaičiuoklė ≤ 184 ms, nuotraukos didinimas: mediana 184, blogiausia 232 ms | ≤ 200 ms |
| Iki kainos, 390 px | 7,1 ekrano | 4,7 ekrano | ≤ 5 |
| Puslapio ilgis, 390 px | 12,4 ekrano | 11,6 ekrano | ≤ 10, nepasiekta: pridėti DUK ir užklausa |

- Testai: prieš paskelbimą 168 praėjo, 0 klaidų (Chromium ir WebKit, telefonas ir kompiuteris) ir 25 skaičiavimų testai; gyvoje svetainėje skaičiuoklė, 7 paslaugų CTA, užklausos kontekstas, galerija, apatinė juosta, navigacija, axe ir sumažintas judesys praėjo visuose keturiuose profiliuose. Pirmame gyvame bandyme 4 testai nepavyko: 3 viršijo 30 s limitą dėl lėto atsakymo iš tinklo, ketvirto (privatumo puslapio axe) priežastis nenustatyta, pakartojus praėjo du kartus be kodo pakeitimų.
- Realių lankytojų duomenų (INP, LCP lauke) nėra: svetainė neturi analitikos.
- Nuotraukos didinimas: apie trečdalį laiko naršyklė perskaičiuoja viso puslapio stilius, kad fonas už <dialog> taptų neaktyvus. Animacijos ir fono išjungimas reikšmingo skirtumo nedavė, todėl nekeista.
- Kompiuterio Lighthouse labai priklauso nuo ryšio (69–100 tam pačiam puslapiui), todėl hero nuotrauka sumažinta nuo 333 iki 255 KB.
- Nepatikrinta: tikras telefonas ir tikra „Safari“; WebKit yra jos variklis, bet ne pati naršyklė.

## Prieš tikrą paleidimą
Kontaktai, rekvizitai, įkainiai, rodikliai, atsiliepimai, darbų nuotraukos, darbų vadovas, `request.endpoint`, privatumo politika, `demo: false`.

## Skills log
| Skill | Žingsnis | Nauda | Kaina |
|---|---|---|---|
| lt-copywriting | tekstai, klaidos, DUK, terminai, „Apie mus“ | konkretūs pranešimai, be nepatvirtintų pažadų | 1 kartą |
| animate | judesio peržiūra | ramesnė kaina, trumpesni perėjimai | 1 kartą |
| art-direction `evaluation.md` | konkurentų balai | bendras matas | skaityta |
