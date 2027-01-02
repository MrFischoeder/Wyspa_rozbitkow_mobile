/** Lista zmian pod przyciskiem „Co nowego”. Każdą publikację dopisuj na górze, z tym samym numerem co w `package.json`. */
export const news: readonly { version: string; name: string; changes: readonly string[] }[] = [
  {
    version: "0.65.0", name: "Nowe intro i galeon",
    changes: ["Nowy film na początek: rozbite wraki, wodospad, akwedukt, łowienie, budowa domu, kury, walka i wybuch wulkanu.", "Galeon „Santa Rosa” wygląda teraz jak prawdziwy piracki okręt. Przez wielką dziurę w burcie wpływa się do środka.", "Film ma muzykę i odgłosy morza, deszczu i dżungli.", "Całe intro zobaczysz w menu pod przyciskiem „Intro”."],
  },
  {
    version: "0.64.0", name: "Okrążanie",
    changes: ["Ataki zwierząt i potworów lecą prosto, a czerwone pole na ziemi pokazuje dokąd: wybiegnij z niego i obiegnij przeciwnika.", "Po chybieniu przeciwnik chwilę stoi. Ciosy w bok i w plecy są mocniejsze.", "Lekki cios od przodu nie przerywa już ataku. Na wspólnej wyspie nie ma przycisku „Unik”."],
  },
  {
    version: "0.63.0", name: "Łowienie i polowanie",
    changes: ["„Łów ryby” jest teraz na dużym przycisku.", "Po upolowaniu zwierzęcia „Oprawiaj” pojawia się od razu, bez podchodzenia.", "Włócznią można teraz dźgać w każdej chwili: kółko „Dźgnij” obok „Celuj”.", "Po dużym zwierzęciu zostaje jedno ciało: samo zwierzę nie zapada się już obok tuszy."],
  },
  {
    version: "0.62.0", name: "Więcej wody",
    changes: ["Na każdej wyspie płynie teraz druga rzeka.", "Woda z rzek nadaje się do picia od razu. Brudna jest tylko woda z bagien.", "Świeżo wykopany dołek na wodę napełnia się po 2 godzinach gry."],
  },
  {
    version: "0.61.0", name: "Studnie",
    changes: ["Studnie muszą dzielić co najmniej 200 m. Te, które już stoją, zostają."],
  },
  {
    version: "0.60.0", name: "Nocni łowcy",
    changes: [
      "W nocy nikt nie wyskakuje już znikąd: tropi cię wataha albo drapieżnik, krąży coraz bliżej i dopiero potem atakuje.",
      "Napis u góry i znaczniki na kompasie pokazują, kto cię tropi i skąd.",
      "Nie tylko dzik: psy, hieny, pawiany, jaguar.",
      "Zamiast szans na atak gra mówi po prostu, że po zmroku zwierzęta są bardziej aktywne.",
      "Przycisk plecaka jest na dole, między joystickiem a dużym przyciskiem, i ma nową ikonę.",
      "Przy skrzyni duży przycisk od razu ją otwiera, a „Podnieś” stoi nad nim.",
      "Noża już się nie ostrzy: naprawia się go w warsztacie.",
    ],
  },
  {
    version: "0.59.0", name: "Wraki na skałach",
    changes: [
      "Boje nad wrakami zniknęły. Obok głębokich wraków z morza sterczy skała z urwanym ogonem lub dziobem samolotu, dziobem albo rufą statku czy kioskiem okrętu podwodnego.",
      "Pięć nowych modeli rozbitych samolotów i statków.",
      "Płytko zatopione statki nadal zdradza maszt.",
    ],
  },
  {
    version: "0.58.0", name: "Kawa",
    changes: [
      "Na wzgórzach rosną dzikie krzewy kawy. Nie da się ich posadzić ani ściąć, a ziarna odrastają długo.",
      "Zielone ziarna wypalisz w kamiennym piecu, a potem zagotujesz w garnku z wodą.",
      "Kubek kawy od razu oddaje siły i przez jakiś czas ubywają dwa razy wolniej. Możesz ją wypić w środku walki.",
      "Nowy przycisk „Co nowego” z listą zmian.",
    ],
  },
  {
    version: "0.57.0", name: "Stada i drapieżniki",
    changes: [
      "Przeciwnicy biją mocniej, a niektórzy atakują całym stadem.",
      "Nowe zwierzęta: zdziczałe psy, pawiany i hieny, a w rzekach piranie.",
      "Nocne ataki widać z daleka: zwierzę najpierw się skrada, a śpiącego budzi szelest.",
      "Przy gotowaniu, łowieniu i pracy można rozglądać się palcem.",
    ],
  },
  {
    version: "0.56.0", name: "Walka i kury",
    changes: [
      "Namierzanie w walce: kamera trzyma przeciwnika.",
      "Kompas pokazuje, gdzie są kanibale.",
      "Kogut pieje o poranku, a kury cicho gdaczą.",
      "Nowe dźwięki picia.",
    ],
  },
  {
    version: "0.55.0", name: "Porządek w obozie",
    changes: [
      "Opisy w księdze rozwijają się przyciskiem.",
      "Przy dłuższych pracach słychać gwizdanie.",
      "Beczki na płyny, regały na skrzynie i rozbieranie warsztatów.",
    ],
  },
  {
    version: "0.54.0", name: "Kanibale i łupy",
    changes: [
      "Kanibale napadają najbogatszy obóz.",
      "Ciała można przeszukać.",
      "Nowe odgłosy piorunów i stłumione bębny.",
    ],
  },
];
