# GRINDAS – trinkelių klojimo įmonės demo svetainė

Statinė svetainė: HTML, CSS ir JavaScript, be bibliotekų. Veikia GitHub Pages. Sprendimai ir tyrimas: [DESIGN.md](DESIGN.md).

## Struktūra

- `index.html` – pagrindinis puslapis; jo antraštė ir poraštė naudojamos visur
- `paslaugos.html`, penki paslaugų puslapiai ir `darbai.html` – **sugeneruoti, ranka nekeičiami**
- `turinys/paslaugos.mjs` – paslaugų puslapių tekstai
- `privatumas.html` – tekstas keičiamas ranka
- `assets/js/config.js` – **viskas, ką keičia įmonė**: kontaktai, kainos, paslaugos, pavyzdžiai, darbai, atsiliepimai, rodikliai
- `assets/js/calc.js` – kainos skaičiavimai (be DOM), `planner.js` – skaičiuoklės sąsaja, `paving.js` – raštų piešimas
- `assets/js/request.js` – užklausa, `gallery.js` – pavyzdžiai ir darbai, `layers.js` – dangos sluoksniai, `motion.js` – animacijos, `main.js` – navigacija, paslaugos, rodikliai, apatinė juosta
- `tests/`, `scripts/`, `qa.config.json` – patikros; svetainės veikimui nereikalingos

## Puslapių atnaujinimas

Pakeitę `turinys/paslaugos.mjs`, `config.js` → `gallery` arba `index.html` antraštę ar poraštę, paleiskite:

```
npm run pages
```

Jei pamiršite, `npm run test:unit` praneš, kuris puslapis pasenęs. Pakeitę CSS ar JS, `index.html` padidinkite `?v=` numerį ir vėl paleiskite `npm run pages`.

## Patikros

```
npm ci
npm run test:unit    # skaičiavimai
npm run gate         # funkcijos, prieinamumas, šriftai
npm run gate:final   # tas pats ir Lighthouse
```

## Perdavimas įmonei

Beveik viskas keičiama viename faile – `assets/js/config.js`. Keiskite tik tekstą tarp kabučių ir skaičius. Kol duomenys nepatvirtinti, jie svetainėje nerodomi.

### Kontaktai ir regionai
- `business`: `phone` (rodomas), `phoneHref` (skambinimui, be tarpų, pvz., `tel:+37061234567`), `email`, `hours`, `serviceAreas` (miestai poraštėje).
- Regionas dar įrašytas tekstuose, kad jį matytų paieškos sistemos: `index.html` (`<title>`, `<meta name="description">`, `hero-lead`), `turinys/paslaugos.mjs` (`title`, `description`) ir `scripts/pages.mjs` (paslaugų puslapio `description`). Ieškokite žodžių „Kaun“ ir „Viln“.
- Darbų vadovas: `manager`, `managerRole`, nuotrauka `assets/img/photos/darbu-vadovas.webp` (kvadratas, bent 240 px), citata `index.html` (`about-person-note`), tada `showManager: true`.

### Įkainiai
Visos kainos su PVM, kiekviena yra intervalas `[nuo, iki]`.

| Kas | Kur |
|---|---|
| Klojimas ir pagrindas, €/m² | `uses` → `labor`, `groundPrep` (atskirai kiemui, įvažiavimui, takui, terasai) |
| Trinkelės ir plokštės, €/m² | `materials` → `price`; spalvos priedas `colors` → `factor` (1.12 = +12 %) |
| Rašto sudėtingumas | `patterns` → `laborFactor`, atsarga pjovimui `waste` (%) |
| Borteliai, €/m | `curbs` → `price`, kai bortelius perka klientas – `laborPrice` |
| Technikos atvežimas | `mobilization` → `price` |
| Ribos | `limits` (mažesni ir didesni plotai nukreipiami į užklausą), `minimumOrder` |

Pakeitę paleiskite `npm run test:unit`. Vienas testas („ranka suskaičiuotas pavyzdys“) tikrina demonstracinius įkainius, todėl jo skaičius reikės perskaičiuoti.

### Atlikti darbai
1. Į `assets/img/photos/` įkelkite du kiekvienos nuotraukos dydžius: `kiemas-garliava-800.webp` ir `kiemas-garliava-1200.webp`.
2. `config.js` → `projects` įrašykite darbą. Visų laukų pavyzdys yra ten pat komentare. Tušti laukai nerodomi.
3. Papildomos nuotraukos – `photos`. Nuotrauka prieš darbus, daryta tuo pačiu kampu, – `before`: atsiranda „prieš ir po“ slankiklis.

Įrašius bent vieną darbą, nuotraukų bankų pavyzdžiai dingsta, o skiltis ir `darbai.html` vadinasi „Atlikti darbai“. Pagrindiniame puslapyje rodomi pirmi trys. Filtras pagal paslaugą atsiranda nuo 6 darbų. Paslaugų puslapių „Susiję pavyzdžiai“ keičiami `turinys/paslaugos.mjs` → `examples` (ir sakinys apie nuotraukų bankus `scripts/pages.mjs`).

### Garantija, atsiliepimai, rodikliai
- `warranty`: garantijos sąlygos. Įrašius tekstą, tarp dažnų klausimų atsiranda „Kokia garantija darbams?“.
- `reviews`: pakeiskite `items` tikrais atsiliepimais, įrašykite `googleUrl`, tada `show: true`, `demo: false`.
- `trust`: rodikliai dabar rodomi su žyma „Demonstraciniai skaičiai“. Pakeiskite `stats` patvirtintais ir įrašykite `demo: false`. Kol to nepadaryta, tikroje svetainėje (viršuje `demo: false`) jie nerodomi.
- `social`: Facebook ir Instagram nuorodos (kol tuščia, ikonos nerodomos).

### Užklausų gavimas
Dabar svetainė pati nieko neišsiunčia: mygtukas „Paruošti laišką“ atidaro lankytojo el. pašto programą, o laiškas ateina adresu `business.email`.

Kad užklausos ateitų tiesiai iš formos:
1. Pasirinkite siuntimo paslaugą arba savo serverį, kuris priima `POST` (`multipart/form-data`) iš svetainės adreso ir grąžina 2xx atsakymą. Laukai: `name`, `contact`, `place`, `area`, `comment`, `service`, `message` (visas tekstas), `photos`.
2. Adresą įrašykite `request.endpoint`. Mygtukas taps „Siųsti užklausą“ ir atsiras nuotraukų laukas. Jei paslauga failų nepriima, `index.html` pašalinkite `reqPhotos` bloką ir `request.js` dvi `photos` eilutes.
3. Atnaujinkite `privatumas.html`: kas gauna duomenis ir kiek saugo.
4. Išsiųskite bandomąją užklausą ir įsitikinkite, kad ji tikrai atėjo.

„Užklausa išsiųsta“ rodoma tik gavus sėkmingą serverio atsakymą.

### Prieš paleidžiant
- Rekvizitai `privatumas.html` laužtiniuose skliaustuose.
- Jei keičiasi domenas: `canonical`, `og:url` ir `og:image` adresai `index.html` ir `SITE` faile `scripts/pages.mjs`, tada `npm run pages`.
- Patvirtinkite teiginius tekstuose: darbai be medžiagų, sąmata raštu, sluoksnių storiai ir darbų sąrašai (`index.html`, `turinys/paslaugos.mjs`).
- Tik viską patvirtinus: `demo: false`. Dingsta visos „Demo projektas“ ir demonstracinių įkainių žymos.

## Nuotraukos

Unsplash licencija (nemokamai, galima komerciškai, nuoroda neprivaloma):

| Failas | Autorius | Šaltinis |
|---|---|---|
| takas-sodas | Marion Alyek | https://unsplash.com/photos/exhPT9NLC6I |
| kiemas-aikstele | Sergej (skstrannik) | https://unsplash.com/photos/PqSpzuV1TXY |
| egle-detale | Taylor Smith | https://unsplash.com/photos/ho2GEnCV_O0 |
| terasa-laipteliai (iškirpta) | Sergej (skstrannik) | https://unsplash.com/photos/AqCTAOMJUVk |
| ivaziavimas-tujos | Stacy | https://unsplash.com/photos/8Mpvpn3-wGo |
| klojimas-rankos | Yasima Matsaeva | https://unsplash.com/photos/jtW4PNZLZmQ |
| vandens-groteles | Egor Myznik | https://unsplash.com/photos/02bwObQiisA |
| borto-detale | Egor Myznik | https://unsplash.com/photos/l7H5aS_Uv0M |
| skaldos-pagrindas (iškirpta) | Chandler Cruttenden | https://unsplash.com/photos/mGl-Ngz53gU |
| klojimas-eiga | sq lim | https://unsplash.com/photos/8WU8XGleveo |
| takas-borteliai | Sergej (skstrannik) | https://unsplash.com/photos/i_fpJG0GU5A |
| darbu-vadovas (iškirptas portretas) | Green Liu | https://unsplash.com/photos/CnE8CqSm4pY |
`trinkeliu-klojimas` (hero) ir `kiemas-zalios-siules` pateikė projekto autorius. Prieš naudojant viešai
reikia įsitikinti, kad turite teisę jas naudoti (šaltinis ir licencija).

## Paleidimas lokaliai

```
npm run dev
```
