# GRINDAS – trinkelių klojimo įmonės demo svetainė

Statinė svetainė be kompiliavimo: HTML, CSS ir JavaScript. Veikia GitHub Pages. Sprendimai ir tyrimas: [DESIGN.md](DESIGN.md).

## Struktūra

- `index.html`, `privatumas.html` – puslapiai
- `assets/js/config.js` – **viskas, ką keičia įmonė**: kontaktai, kainos, paslaugos, pavyzdžiai, darbai, atsiliepimai, rodikliai
- `assets/js/calc.js` – kainos skaičiavimai (be DOM), `planner.js` – skaičiuoklės sąsaja, `paving.js` – raštų piešimas
- `assets/js/request.js` – užklausa, `main.js` – navigacija, paslaugos, galerija, apatinė juosta
- `tests/`, `scripts/`, `qa.config.json` – patikros; svetainės veikimui nereikalingos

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
- Regionas dar įrašytas `index.html` dviejose vietose, kad jį matytų paieškos sistemos: `<meta name="description">` ir sakinys po antrašte (`hero-lead`). Pakeiskite abi.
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
1. Į `assets/img/photos/` įkelkite du dydžius: `kiemas-garliava-800.webp` ir `kiemas-garliava-1200.webp`.
2. `projects` įrašykite: `{ img: "kiemas-garliava", w: 1600, h: 1067, alt: "Ką matome nuotraukoje", title: "Kiemas Garliavoje", place: "Garliava", area: 70, materials: "", problem: "", solution: "", service: "kiemai" }`. Tušti laukai nerodomi.

Įrašius bent vieną darbą, nuotraukų bankų pavyzdžiai dingsta, o skiltis vadinasi „Atlikti darbai“.

### Garantija, atsiliepimai, rodikliai
- `warranty`: garantijos sąlygos. Įrašius tekstą, tarp dažnų klausimų atsiranda „Kokia garantija darbams?“.
- `reviews`: pakeiskite `items` tikrais atsiliepimais, įrašykite `googleUrl`, tada `show: true`, `demo: false`.
- `trust`: pakeiskite `stats` patvirtintais skaičiais, tada `show: true`, `demo: false`.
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
- `og:url` ir `og:image` adresai `index.html`, jei keičiasi domenas.
- Patvirtinkite teiginius tekstuose: sava technika, vienas kontaktas, mokėjimas etapais, darbai be medžiagų (`index.html`, „Apie mus“ ir dažni klausimai).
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
