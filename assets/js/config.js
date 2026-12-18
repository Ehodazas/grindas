/*
 * GRINDAS — centrinė konfigūracija.
 * Visos kainos yra DEMONSTRACINĖS ir orientacinės (EUR su PVM).
 * Pritaikant tikram verslui, pakeiskite reikšmes čia — HTML ir JS kodo keisti nereikia.
 * demo: true rodo pavyzdinių duomenų žymas. Įrašę ir patvirtinę tikrus duomenis, nustatykite false.
 */
window.GRINDAS_CONFIG = {
  demo: true,

  business: {
    name: "GRINDAS",
    legalNote: "Demonstracinė įmonė. Rekvizitai neegzistuoja.",
    phone: "+370 600 00000",
    phoneHref: "tel:+37060000000",
    email: "info@grindas.example",
    city: "Kaunas",
    hours: "I–V 8:00–18:00, VI pagal susitarimą",
    // Kontaktinis žmogus „Apie mus“. Rodomas tik įrašius tikrą vardą, nuotrauką (darbu-vadovas.webp) ir showManager: true.
    showManager: false,
    manager: "Mindaugas Petrauskas",                  // pavyzdinis vardas
    managerRole: "Darbų vadovas",
    companyCode: "000000000",
    serviceAreas: [
      "Kaunas ir Kauno r.",
      "Vilnius ir Vilniaus r.",
      "Jonava",
      "Kėdainiai",
      "Kaišiadorys",
      "Prienai ir Birštonas",
      "Trakai",
      "Elektrėnai"
    ]
  },


  /*
   * Užklausa.
   * endpoint tuščias: mygtukas paruošia el. laišką, svetainė pati nieko neišsiunčia.
   * endpoint įrašytas (pvz., Formspree ar savo serverio adresas): forma siunčiama POST (multipart/form-data),
   * sėkmė rodoma tik gavus 2xx atsakymą, atsiranda nuotraukų laukas. Prieš įjungiant atnaujinkite privatumo politiką.
   */
  request: {
    endpoint: "",
    maxPhotos: 5,
    maxPhotoMb: 8
  },

  /* Paslaugos užklausos sąraše. Raktus naudoja mygtukai index.html (data-request, data-calc). */
  services: {
    klojimas: "Trinkelių klojimas",
    kiemai: "Kiemo ar įvažiavimo įrengimas",
    takai: "Takas ar terasa",
    pagrindas: "Pagrindo paruošimas",
    borteliai: "Bortelių montavimas",
    vanduo: "Lietaus vandens nuvedimas",
    remontas: "Trinkelių remontas ar perklojimas",
    kita: "Kita arba dar nežinau"
  },

  /*
   * Dangų pavyzdžiai: nuotraukų bankų vaizdai, NE įmonės darbai, todėl be vietų ir plotų.
   * Pagrindiniame puslapyje rodomi pirmi trys, darbai.html – visi. max: 800 – yra tik 800 px failas.
   * Įrašius tikrus objektus į „projects“, abiejuose puslapiuose rodomi jie, skiltis vadinasi „Atlikti darbai“.
   */
  gallery: [
    { img: "ivaziavimas-tujos", w: 1400, h: 1118, pos: "18% 50%", title: "Įvažiavimas prie garažo", note: "Pilkos betoninės trinkelės, kraštas prie gyvatvorės išklotas skirtingu raštu.", service: "kiemai",
      alt: "Pilkų trinkelių įvažiavimas į garažą palei aukštą tujų gyvatvorę" },
    { img: "terasa-laipteliai", w: 1600, h: 1000, title: "Pakelta terasa su laipteliais", note: "Viršuje plokštės, laipteliai lenkti, kraštą laiko atraminis bortelis.", service: "takai", wish: "Norėčiau panašios terasos",
      alt: "Pakelta plokščių terasa su lenktais betoniniais laipteliais rudenėjančiame sode" },
    { img: "kiemas-aikstele", w: 1600, h: 1067, title: "Aikštelė su akmens borteliu", note: "Dviejų spalvų trinkelės, apvali poilsio vieta.", service: "kiemai",
      alt: "Dviejų spalvų trinkelių aikštelė su akmeniniu bortu ir augalais" },
    { img: "egle-detale", w: 1600, h: 1067, title: "Eglutės raštas iš arti", note: "Trinkelės susikabina, todėl danga geriau laiko sukančius ratus.", service: "klojimas",
      alt: "Eglute išklotos trinkelės ir siūlės tarp jų iš arti" },
    { img: "borto-detale", w: 1200, h: 800, title: "Bortelis prie trinkelių", note: "Bortelis neleidžia kraštinėms trinkelėms išsiskirstyti.", service: "borteliai",
      alt: "Betoninis bortas tarp trinkelių dangos ir skaldos" },
    { img: "klojimas-eiga", w: 1600, h: 1067, title: "Klojimas ant išlyginto sluoksnio", note: "Po trinkelėmis – išlygintas smėlio arba skaldos atsijų sluoksnis.", service: "klojimas",
      alt: "Dalis dangos jau paklota, šalia ant smėlio sukrautos trinkelės" },
    { img: "takas-borteliai", w: 1600, h: 1067, title: "Lenktas takas prie namo", note: "Trinkelės klojamos pagal lanką, kraštą laiko akmens bortelis.", service: "takai", wish: "Norėčiau panašaus tako",
      alt: "Lenktas trinkelių takas tarp krūmų su žemu akmens borteliu" },
    { img: "vandens-groteles", w: 800, h: 533, max: 800, title: "Lietaus šulinėlio grotelės", note: "Danga nuolydžiu veda vandenį į žemiausią vietą.", service: "vanduo",
      alt: "Lietaus šulinėlio grotelės pilkų plokščių dangoje" }
  ],

  /*
   * Tikri atlikti darbai. Tušti laukai svetainėje nerodomi. Privalomi: img, w, h, alt, title, service.
   * { img: "kiemas-garliava", w: 1600, h: 1067, alt: "Ką matome nuotraukoje", title: "Kiemas Garliavoje",
   *   place: "Garliava", area: 70, materials: "", problem: "", solution: "", result: "",
   *   service: "kiemai", wish: "Norėčiau panašaus kiemo", services: ["pagrindas", "borteliai"],
   *   photos: ["kiemas-garliava-2", "kiemas-garliava-3"],   // papildomos nuotraukos
   *   before: "kiemas-garliava-pries" }                      // tas pats kampas prieš darbus: atsiranda „prieš ir po“ slankiklis
   * Filtras pagal paslaugą darbai.html atsiranda nuo 6 darbų, kai yra bent dvi paslaugos.
   */
  projects: [],

  /* Socialiniai tinklai: įrašykite pilną nuorodą. Kol tuščia, ikona nerodoma. */
  social: {
    facebook: "",
    instagram: ""
  },

  /*
   * Atsiliepimai.
   * Kol atsiliepimai pavyzdiniai, skiltis paslėpta (show: false). demo: true rodo žymą „Pavyzdiniai“ ir nerodo žvaigždučių.
   * Įrašę tikrus: show: true, demo: false, googleUrl – nuoroda į įmonės Google atsiliepimus.
   */
  reviews: {
    show: false,
    demo: true,
    googleUrl: "",
    items: [
      { name: "Rasa", place: "Kauno r.", work: "Įvažiavimas, apie 70 m²", stars: 5,
        text: "Iš anksto gavome sąmatą raštu, darbai užtruko savaitę, kaip ir sakė. Prie garažo įrengė lataką, nes ten nuolat stovėdavo vanduo. Po žiemos niekas neįdubo." },
      { name: "Tomas", place: "Vilniaus r.", work: "Kiemas ir takas, apie 55 m²", stars: 5,
        text: "Patiko, kad atvažiavę pirmiausia patikrino gruntą ir paaiškino, kodėl reikia storesnio pagrindo. Po darbų išvežė visą žemę ir sutvarkė kraštus prie vejos." },
      { name: "Jurgita", place: "Kaunas", work: "Trinkelių perklojimas", stars: 5,
        text: "Įdubusią vietą prie įėjimo perklojo su tomis pačiomis trinkelėmis, suskilusias pakeitė. Kaina buvo tokia, kokią sutarėme." }
    ]
  },

  /* Rodikliai „Apie mus“. Skaičiai pavyzdiniai ir taip pažymėti. Įrašę patvirtintus: demo: false.
   * Kai visa svetainė nebe demo (viršuje demo: false), nepatvirtinti rodikliai nerodomi. */
  // Garantijos metus tvirtinkite tik kartu su sąlygomis žemiau, lauke „warranty“.
  trust: {
    show: true,
    demo: true,
    stats: [
      { value: "5 metai", label: "garantija atliktiems darbams" },
      { value: "10+", label: "metų patirtis" },
      { value: "350+", label: "įrengtų kiemų, takų ir įvažiavimų" },
      { value: "1–2 d.", label: "iki apžiūros vietoje" }
    ]
  },

  /* Garantijos sąlygos. Įrašius tekstą, DUK atsiranda klausimas „Kokia garantija darbams?“. Kol tuščia, garantija neminima. */
  warranty: "",

  currency: "EUR",

  /* Skaičiuoklės ribos. Mažesni ir didesni plotai nukreipiami į individualią užklausą. */
  limits: {
    minSide: 1,        // m
    maxSide: 60,       // m
    minArea: 4,        // m²
    maxArea: 2000,     // m²
    minWaste: 3,       // %
    maxWaste: 15,      // %
    pathWidth: 1.2     // m, tako plotis, kai žinomas tik plotas (bortelių ilgiui įvertinti)
  },

  /* Paskirtis: klojimo darbai ir pagrindo paruošimas (EUR/m², nuo–iki) */
  uses: {
    kiemas: {
      label: "Kiemas",
      labor: [15, 22],
      groundPrep: [16, 24],
      materialFactor: 1.0
    },
    ivaziavimas: {
      label: "Įvažiavimas",
      labor: [16, 24],
      groundPrep: [22, 32],
      materialFactor: 1.12, // storesnės trinkelės automobilių apkrovai
      note: "Įvažiavimui skaičiuojamos storesnės trinkelės ir tvirtesnis pagrindas."
    },
    takas: {
      label: "Takas",
      labor: [14, 20],
      groundPrep: [12, 18],
      materialFactor: 1.0
    },
    terasa: {
      label: "Terasa",
      labor: [16, 24],
      groundPrep: [14, 20],
      materialFactor: 1.0
    }
  },

  /* Medžiagos. unit — vieno elemento matmenys metrais (planui ir kiekiui). */
  materials: {
    betonines: {
      label: "Betoninės trinkelės",
      unit: { l: 0.2, w: 0.1 },
      unitLabel: "20 × 10 cm",
      price: [11, 17],
      laborFactor: 1.0,
      patterns: ["eglute", "perrisimas", "pintine", "tiesi"],
      colors: {
        pilka:    { label: "Pilka",        hex: ["#a3a29c", "#9a9993", "#acaba5"], factor: 1.0 },
        grafitas: { label: "Grafitas",     hex: ["#4f5254", "#57595b", "#46494b"], factor: 1.12 },
        smelio:   { label: "Smėlio",       hex: ["#cbbd9f", "#c2b394", "#d3c6aa"], factor: 1.12 },
        mix:      { label: "Rudens mišinys", hex: ["#8d6c52", "#b29775", "#6d5a4b", "#c8b28f", "#9c8a78"], factor: 1.18 }
      }
    },
    klinkeris: {
      label: "Klinkerio trinkelės",
      unit: { l: 0.2, w: 0.1 },
      unitLabel: "20 × 10 cm",
      price: [38, 60],
      laborFactor: 1.2,
      patterns: ["eglute", "perrisimas", "pintine"],
      colors: {
        raudona:   { label: "Raudona",   hex: ["#9b4a32", "#8e432d", "#a7553a"], factor: 1.0 },
        ruda:      { label: "Ruda",      hex: ["#6f4636", "#7b5140", "#634033"], factor: 1.0 },
        antracitas:{ label: "Antracitas", hex: ["#3e3c3b", "#474443", "#363433"], factor: 1.05 },
        marga:     { label: "Marga",     hex: ["#8e432d", "#6f4636", "#a96b4c", "#5b3a30", "#b07a5a"], factor: 1.08 }
      }
    },
    ploksciu: {
      label: "Didelio formato plokštės",
      unit: { l: 0.6, w: 0.4 },
      unitLabel: "60 × 40 cm",
      price: [26, 48],
      laborFactor: 1.25,
      patterns: ["tiesi", "perrisimas"],
      notFor: ["ivaziavimas"],
      notForNote: "Didelio formato plokštės įvažiavimui dažniausiai netinka: reikia specialiai tam skirtų storesnių plokščių ir kitokio pagrindo. Tai aptarsime apžiūros metu.",
      colors: {
        sviesi:   { label: "Šviesiai pilka", hex: ["#bdbcb5", "#b5b4ad", "#c4c3bc"], factor: 1.0 },
        grafitas: { label: "Grafitas",       hex: ["#56595b", "#5e6163", "#4f5254"], factor: 1.08 },
        smelio:   { label: "Smėlio",         hex: ["#cfc3ab", "#c7baa1", "#d6cbb4"], factor: 1.08 }
      }
    }
  },

  /* Raštai: darbo sudėtingumo koeficientas ir siūlomos atliekos (%) */
  patterns: {
    eglute:     { label: "Eglutė",          laborFactor: 1.15, waste: 10 },
    perrisimas: { label: "Su perrišimu",    laborFactor: 1.0,  waste: 5 },
    pintine:    { label: "Pintinė",         laborFactor: 1.08, waste: 7 },
    tiesi:      { label: "Tiesios eilės",   laborFactor: 1.0,  waste: 5 }
  },

  /* Borteliai: EUR už metrą, su betono padu */
  curbs: { label: "Borteliai", price: [14, 22], laborPrice: [8, 13] }, // laborPrice: kai bortelius perka klientas

  /* Dangos sluoksniai, cm (nuo–iki). ORIENTACINIAI: tikslų storį nustatome apžiūrėję gruntą. */
  layers: {
    loads: {
      takas:       { label: "Takas",       pavers: [6, 6], bedding: [3, 5], base: [15, 20], note: "Pėstiesiems ir dviračiams." },
      kiemas:      { label: "Kiemas",      pavers: [6, 8], bedding: [3, 5], base: [20, 25], note: "Kiemas, terasa, retkarčiais užvažiuojantis automobilis." },
      ivaziavimas: { label: "Įvažiavimas", pavers: [8, 8], bedding: [3, 5], base: [25, 35], note: "Kasdien važiuojantys lengvieji automobiliai." }
    },
    soils: {
      smelis:    { label: "Smėlis",    sand: null,     geotextile: false, note: "Gerai praleidžia vandenį. Gruntas tik sutankinamas." },
      priemolis: { label: "Priemolis", sand: [5, 10],  geotextile: true,  note: "Rekomenduojama geotekstilė ir drenuojantis smėlio sluoksnis." },
      molis:     { label: "Molis",     sand: [10, 15], geotextile: true,  note: "Laiko vandenį ir kilnojasi nuo šalčio: geotekstilė ir storesnis smėlio sluoksnis būtini." }
    }
  },

  /* Fiksuotos išlaidos objektui */
  mobilization: { label: "Technikos atvežimas ir darbų organizavimas", price: [150, 300] },

  /* Jei bendra suma mažesnė — rodoma pastaba */
  minimumOrder: 900,

  /* Sumų apvalinimas (EUR) */
  roundTo: 10
};
