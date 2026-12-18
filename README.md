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

## Pritaikymas tikrai įmonei

1. `config.js` → `business`: pavadinimas, telefonas, el. paštas, miestai, darbų vadovas.
2. Įkainiai: `uses` (klojimas ir pagrindas €/m²), `materials`, `patterns`, `curbs`, `mobilization`, `minimumOrder`, ribos `limits`. Pakeitus kainas, paleiskite `npm run test:unit`: vienas testas tikrina ranka suskaičiuotą pavyzdį, jį reikės perskaičiuoti.
3. `projects`: tikri darbai (nuotraukos `vardas-800.webp` ir `vardas-1200.webp`). Įrašius bent vieną, skiltis tampa „Atlikti darbai“.
4. `reviews`: tikri atsiliepimai, `demo: false`, `googleUrl`. Paslėpti skiltį: `show: false`.
5. `trust`: patvirtinti rodikliai, `demo: false`. `social`: nuorodos (kol tuščia, ikonos nerodomos).
6. `request.endpoint`: formos siuntimo adresas. Kol tuščias, mygtukas tik paruošia laišką. Įjungus siuntimą, atnaujinkite privatumo politiką.
7. `demo: false`, rekvizitai `privatumas.html`, adresas `og:url` ir `og:image`.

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
