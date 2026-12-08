// Uitleg en voorbeelden per onderwerp, gebruikt door de leercoach Lumi
// en getoond vóór een nieuw onderwerp. Handgeschreven, kindvriendelijk.
import type { Grade } from '../domain/types';

export interface Guide {
  title: string;
  uitleg: string; // eenvoudige uitleg
  voorbeeld: string[]; // uitgewerkt voorbeeld, stap per stap
  tip: string; // algemene strategie
}

const G: Record<string, Guide | ((g: Grade) => Guide)> = {
  getallen: (g) =>
    g === 1
      ? {
          title: 'Getallen tot 20',
          uitleg: 'Tel rustig en wijs elk ding één keer aan. Een getal tussen 10 en 20 is 10 en nog wat: 14 = 10 + 4.',
          voorbeeld: ['Tel: 1, 2, 3, 4, 5.', 'Na 5 komt 6.', '14 = 1 tiental en 4 eenheden.'],
          tip: 'Gebruik je vingers of de getallenlijn.'
        }
      : g >= 4
        ? {
            title: g === 4 ? 'Getallen tot 10 000' : g === 5 ? 'Getallen tot 1 000 000' : 'Grote getallen',
            uitleg: 'Elke plaats in een getal is tien keer zoveel waard als de plaats rechts ervan: E, T, H, D, TD, HD, M. Grote getallen schrijf je met een spatie per duizendtal: 12 500.',
            voorbeeld: ['Bekijk 4 372.', '4 D = 4 000', '3 H = 300', '7 T = 70', '2 E = 2', '4 000 + 300 + 70 + 2 = 4 372.'],
            tip: 'Zet het getal in een tabel met kolommen. Afronden: kijk naar het cijfer rechts van de plaats waarop je afrondt.'
          }
        : {
            title: 'Getallen',
            uitleg: g === 2 ? 'Een getal tot 100 bestaat uit tientallen (T) en eenheden (E). In 47 zitten 4 tientallen en 7 eenheden.' : 'Een getal tot 1000 bestaat uit honderdtallen (H), tientallen (T) en eenheden (E). In 362 zitten 3 H, 6 T en 2 E.',
            voorbeeld: g === 2 ? ['Bekijk 47.', 'Het linkse cijfer is 4: dat zijn 4 tientallen = 40.', 'Het rechtse cijfer is 7: 7 eenheden.', '40 + 7 = 47.'] : ['Bekijk 362.', '3 honderdtallen = 300.', '6 tientallen = 60.', '2 eenheden = 2.', '300 + 60 + 2 = 362.'],
            tip: 'Kijk van links naar rechts: het eerste cijfer is het grootste deel.'
          },
  plusmin: {
    title: 'Optellen en aftrekken',
    uitleg: 'Bij optellen komt er iets bij. Bij aftrekken gaat er iets af. Gaat het over de tien? Vul dan eerst aan tot het tiental.',
    voorbeeld: ['8 + 5 = ?', 'Eerst 8 + 2 = 10 (aanvullen tot tien).', 'Van de 5 blijft nog 3 over.', '10 + 3 = 13.'],
    tip: 'Splits het tweede getal in handige stukjes.'
  },
  tafels: {
    title: 'Maaltafels',
    uitleg: 'Vermenigvuldigen is herhaald optellen. 4 × 3 betekent: 4 keer een groepje van 3.',
    voorbeeld: ['4 × 3 = ?', '3 + 3 = 6', '6 + 3 = 9', '9 + 3 = 12', 'Dus 4 × 3 = 12.'],
    tip: 'Ken je 5 × 3 = 15? Dan is 4 × 3 gewoon 3 minder: 12.'
  },
  deeltafels: {
    title: 'Deeltafels',
    uitleg: 'Delen is eerlijk verdelen. Bij 12 : 3 verdeel je 12 in 3 gelijke groepjes. Het antwoord vind je met de maaltafel.',
    voorbeeld: ['12 : 3 = ?', 'Welk getal keer 3 is 12?', '4 × 3 = 12.', 'Dus 12 : 3 = 4.'],
    tip: 'Denk aan de maaltafel die erbij hoort.'
  },
  hoofdrekenen: {
    title: 'Hoofdrekenen',
    uitleg: 'Met ronde getallen reken je snel in je hoofd. Reken met tientallen of honderdtallen alsof het eenheden zijn.',
    voorbeeld: ['300 + 40 = ?', '3 honderdtallen en 4 tientallen.', '300 + 40 = 340.'],
    tip: 'Zeg de getallen hardop als H, T en E.'
  },
  cijferen: {
    title: 'Cijferen',
    uitleg: 'Bij cijferen schrijf je de getallen onder elkaar: E onder E, T onder T, H onder H. Je begint altijd rechts bij de eenheden.',
    voorbeeld: [' 245 + 138', 'E: 5 + 8 = 13. Schrijf 3, onthoud 1.', 'T: 4 + 3 + 1 = 8.', 'H: 2 + 1 = 3.', 'Antwoord: 383.'],
    tip: 'Zet eerst de getallen netjes onder elkaar.'
  },
  breuken: {
    title: 'Breuken',
    uitleg: 'Een breuk is een deel van een geheel. Bij 1/4 verdeel je in 4 gelijke stukken en neem je er 1.',
    voorbeeld: ['Hoeveel is een kwart van 8?', 'Verdeel 8 in 4 gelijke groepjes.', 'Elk groepje heeft 2.', 'Een kwart van 8 is 2.'],
    tip: 'Het getal onder de streep zegt in hoeveel stukken je verdeelt.'
  },
  geld: {
    title: 'Geld',
    uitleg: 'Met munten en briefjes tel je bedragen samen. Begin met het grootste bedrag. Bij teruggeven tel je verder tot het betaalde bedrag.',
    voorbeeld: ['Iets kost € 3 en je betaalt met € 5.', 'Tel verder: 3 … 4 … 5.', 'Dat zijn 2 stapjes.', 'Je krijgt € 2 terug.'],
    tip: 'Tel altijd van groot naar klein.'
  },
  klok: {
    title: 'De klok',
    uitleg: 'De kleine wijzer wijst het uur aan. De grote wijzer de minuten. Staat de grote wijzer op 6, dan is het half: half 4 is 30 minuten na 3 uur.',
    voorbeeld: ['Grote wijzer op 12, kleine op 3: 3 uur.', 'Grote wijzer op 6, kleine tussen 3 en 4: half 4.', 'Grote wijzer op 3: kwart na.', 'Grote wijzer op 9: kwart voor.'],
    tip: 'Kijk eerst naar de grote wijzer, dan naar de kleine.'
  },
  kalender: {
    title: 'De kalender',
    uitleg: 'Een week heeft 7 dagen, een jaar 12 maanden. Op een kalender zie je welke dag het is en wat er komt.',
    voorbeeld: ['Vandaag is het dinsdag.', 'Morgen: woensdag.', 'Overmorgen: donderdag.'],
    tip: 'Zeg de dagen of maanden op en tel verder.'
  },
  meten: {
    title: 'Meten',
    uitleg: 'Lengte meet je in meter (m) en centimeter (cm). 1 m = 100 cm. Inhoud meet je in liter (l): 1 l = 10 dl.',
    voorbeeld: ['2 m = ? cm', '1 m = 100 cm.', '2 m = 100 + 100 = 200 cm.'],
    tip: 'Denk aan iets dat je kent: een deur is ongeveer 2 m hoog.'
  },
  wegen: {
    title: 'Wegen',
    uitleg: 'Zware dingen weeg je in kilogram (kg), lichte dingen in gram (g). 1 kg = 1000 g.',
    voorbeeld: ['Een fiets: kilogram.', 'Een appel: gram.', '2 kg = 2000 g.'],
    tip: 'Kun je het makkelijk met één vinger optillen? Dan is gram meestal juist.'
  },
  meetkunde: {
    title: 'Vormen',
    uitleg: 'Vlakke figuren hebben zijden en hoeken. Een driehoek heeft 3 hoeken, een vierkant 4. De omtrek is de lengte rondom.',
    voorbeeld: ['Rechthoek van 4 cm bij 2 cm.', 'Omtrek: 4 + 2 + 4 + 2.', '= 12 cm.'],
    tip: 'Tel hoeken met je vinger, één voor één.'
  },
  vraagstukken: {
    title: 'Vraagstukken',
    uitleg: 'Een vraagstuk is een rekenverhaal. Lees goed: wat weet je, en wat moet je zoeken? Kies dan de bewerking.',
    voorbeeld: ['Noor heeft 12 knikkers en krijgt er 5 bij.', 'Ik weet: 12 en 5. Erbij = plus.', '12 + 5 = 17.', 'Noor heeft 17 knikkers.'],
    tip: 'Erbij = plus, weg = min, telkens evenveel = maal, eerlijk verdelen = delen.'
  },
  logisch: {
    title: 'Logisch denken',
    uitleg: 'In een reeks of patroon zit een regel. Zoek wat er telkens gebeurt.',
    voorbeeld: ['2, 4, 6, 8, …', 'Er komt telkens 2 bij.', '8 + 2 = 10.'],
    tip: 'Vergelijk telkens twee buren.'
  },
  technisch: {
    title: 'Technisch lezen',
    uitleg: 'Lees een woord klank per klank en plak de klanken aan elkaar.',
    voorbeeld: ['f-ie-t-s', 'fiets'],
    tip: 'Wijs met je vinger onder elke klank.'
  },
  begrijpend: {
    title: 'Begrijpend lezen',
    uitleg: 'Lees de tekst rustig. Lees daarna de vraag. Zoek het antwoord terug in de tekst.',
    voorbeeld: ['Vraag: wie draagt de tas?', 'Zoek in de tekst het woord "tas".', '"Noor draagt de tas naar huis."', 'Antwoord: Noor.'],
    tip: 'Het antwoord staat bijna altijd in de tekst.'
  },
  spelling: {
    title: 'Spelling',
    uitleg: 'Sommige klanken schrijf je op meer manieren: ei/ij, au/ou. Een d of t achteraan hoor je niet goed: maak het woord langer om het te horen (hond → honden).',
    voorbeeld: ['hond of hont?', 'Maak het langer: honden.', 'Je hoort een d.', 'Dus: hond.'],
    tip: 'Twijfel je over d of t? Verleng het woord.'
  },
  dictee: {
    title: 'Dictee',
    uitleg: 'Luister naar het woord, zeg het zacht na en schrijf het klank per klank.',
    voorbeeld: ['Je hoort: "boom".', 'b-oo-m', 'Je schrijft: boom.'],
    tip: 'Druk op de luidspreker om nog eens te luisteren.'
  },
  woordenschat: {
    title: 'Woordenschat',
    uitleg: 'Woorden die bijna hetzelfde betekenen zijn synoniemen (blij – vrolijk). Woorden met de omgekeerde betekenis zijn tegenstellingen (warm – koud).',
    voorbeeld: ['groot ↔ klein', 'snel = vlug'],
    tip: 'Maak een zin met het woord en probeer het andere woord in die zin.'
  },
  zinsbouw: {
    title: 'Zinnen maken',
    uitleg: 'Een zin begint met een hoofdletter en eindigt met een punt of vraagteken. Meestal komt eerst wie iets doet, dan wat die doet.',
    voorbeeld: ['kat – slaapt – De', 'Wie? De kat.', 'Wat doet ze? slaapt.', 'De kat slaapt.'],
    tip: 'Zoek eerst het woord met de hoofdletter.'
  },
  grammatica: {
    title: 'Taal ontdekken',
    uitleg: 'Het lidwoord is de of het. Een verkleinwoord maakt iets klein: boom → boompje. Het werkwoord zegt wat iemand doet.',
    voorbeeld: ['de hond, het huis', 'bal → balletje', 'Ik loop, hij loopt.'],
    tip: 'Zeg beide mogelijkheden hardop en luister wat juist klinkt.'
  },
  // fase 8: nieuwe onderwerpen voor het 1ste en 4de–6de leerjaar
  splitsen: {
    title: 'Splitsen',
    uitleg: 'Een getal kun je in twee stukken verdelen. 7 is 5 en 2, of 4 en 3. Samen zijn ze weer 7.',
    voorbeeld: ['Splits 6.', '6 = 5 + 1', '6 = 4 + 2', '6 = 3 + 3'],
    tip: 'Verliefde harten: welke twee getallen zijn samen 10? 7 en 3, 6 en 4 …'
  },
  kommagetallen: {
    title: 'Kommagetallen',
    uitleg: 'Na de komma komen de delen van één: tienden, honderdsten, duizendsten. 3,45 = 3 eenheden, 4 tienden en 5 honderdsten.',
    voorbeeld: ['0,5 = 5 tienden = de helft.', '0,5 = 0,50, dus 0,5 is groter dan 0,45.', '2,5 × 10 = 25: de komma schuift één plaats naar rechts.'],
    tip: 'Zet de komma’s onder elkaar en vul aan met nullen.'
  },
  procenten: {
    title: 'Procenten',
    uitleg: 'Procent betekent "per honderd". 25% is 25 van de 100, dat is een kwart.',
    voorbeeld: ['10% van 80 = 80 : 10 = 8.', '20% van 80 = 2 × 8 = 16.', '50% = de helft, 25% = een kwart.'],
    tip: 'Zoek eerst 10% of 1%, en reken van daaruit verder.'
  },
  oppervlakte: {
    title: 'Oppervlakte',
    uitleg: 'De oppervlakte is hoeveel ruimte een figuur inneemt. Bij een rechthoek: lengte × breedte. De omtrek is de rand.',
    voorbeeld: ['Rechthoek 5 cm bij 3 cm.', 'Oppervlakte: 5 × 3 = 15 cm².', 'Omtrek: 5 + 3 + 5 + 3 = 16 cm.'],
    tip: 'Oppervlakte in cm² of m², omtrek in cm of m.'
  },
  inhoud: {
    title: 'Inhoud en volume',
    uitleg: '1 l = 10 dl = 100 cl = 1 000 ml. Het volume van een balk is lengte × breedte × hoogte. 1 dm³ = 1 liter.',
    voorbeeld: ['Doos van 4 cm × 3 cm × 2 cm.', '4 × 3 = 12', '12 × 2 = 24 cm³.'],
    tip: 'Reken eerst alles om naar dezelfde maateenheid.'
  },
  schaal: {
    title: 'Schaal en verhoudingen',
    uitleg: 'Bij schaal 1 : 100 000 is alles in het echt 100 000 keer groter dan op de kaart. 1 cm op de kaart is dan 1 km.',
    voorbeeld: ['Schaal 1 : 50 000.', '1 cm = 50 000 cm = 500 m.', '4 cm = 4 × 500 m = 2 000 m.'],
    tip: 'Maak een verhoudingstabel: wat je links doet, doe je ook rechts.'
  },
  gemiddelde: {
    title: 'Gemiddelde en tabellen',
    uitleg: 'Het gemiddelde vind je door alles op te tellen en te delen door het aantal getallen.',
    voorbeeld: ['Punten: 6, 8 en 10.', '6 + 8 + 10 = 24.', '24 : 3 = 8.'],
    tip: 'Lees in een tabel eerst wat elke rij en kolom betekent.'
  },
  delers: {
    title: 'Delers en veelvouden',
    uitleg: 'Een deler past precies in een getal: 3 is een deler van 12. Een veelvoud zit in de tafel: 12 is een veelvoud van 3.',
    voorbeeld: ['Deelbaar door 2: laatste cijfer even.', 'Deelbaar door 5: laatste cijfer 0 of 5.', 'Deelbaar door 3: som van de cijfers deelbaar door 3.'],
    tip: 'Een priemgetal heeft precies twee delers: 1 en zichzelf.'
  },
  klanken: {
    title: 'Hakken en plakken',
    uitleg: 'Hakken: je zegt een woord in losse klanken. Plakken: je zet de klanken weer aan elkaar.',
    voorbeeld: ['maan', 'hakken: m – aa – n', 'plakken: m – aa – n → maan'],
    tip: 'Zeg het woord heel traag en steek een vinger op bij elke klank.'
  },
  werkwoorden: {
    title: 'Werkwoordspelling',
    uitleg: "Ik + stam (ik werk). Hij, zij, jij + stam + t (hij werkt). Verleden tijd en voltooid deelwoord van zwakke werkwoorden: kijk naar 't kofschip.",
    voorbeeld: ['werken → stam werk', 'hij werkt', "k zit in 't kofschip: werkte, gewerkt", "spelen → speel: l niet in 't kofschip: speelde, gespeeld"],
    tip: 'Staat jij achter het werkwoord? Dan geen t: werk jij?'
  },
  luisteren: {
    title: 'Luisteren',
    uitleg: 'Luister naar het woord en kies het plaatje dat erbij past.',
    voorbeeld: ['Je hoort: "maan".', 'Je kiest 🌙.'],
    tip: 'Je mag zo vaak luisteren als je wil.'
  }
};

const WO_GUIDE: Guide = {
  title: 'Wereldoriëntatie',
  uitleg: 'Bij wereldoriëntatie ontdek je de wereld rondom jou: dieren, je lichaam, het verkeer, vroeger en nu.',
  voorbeeld: ['Denk aan wat je zelf al zag of meemaakte.', 'Lees elk antwoord en kies wat het beste past.'],
  tip: 'Twijfel je? Sluit eerst de antwoorden uit die zeker niet kloppen.'
};

const AR: Record<string, Guide> = {
  letters: { title: 'Arabische letters', uitleg: 'Arabisch lees en schrijf je van rechts naar links. Veel letters lijken op elkaar: kijk naar het aantal puntjes en waar ze staan.', voorbeeld: ['ب baa: één puntje onder', 'ت taa: twee puntjes boven', 'ث thaa: drie puntjes boven'], tip: 'Tel de puntjes.' },
  harakat: { title: 'Klinkertekens', uitleg: 'Een fatha (streepje boven) klinkt als a. Een kasra (streepje onder) als i. Een damma (kleine waw boven) als oe.', voorbeeld: ['بَ ba', 'بِ bi', 'بُ boe'], tip: 'Boven = a, onder = i, krulletje = oe.' },
  tanwin: { title: 'Tanwin', uitleg: 'Twee klinkertekens betekent: je zegt er een n achter.', voorbeeld: ['بً ban', 'بٍ bin', 'بٌ boen'], tip: 'Dubbel teken = n erachter.' },
  madd: { title: 'Lange klinkers', uitleg: 'Na een klinkerteken kan een alif, waw of ya komen. Dan maak je de klank lang.', voorbeeld: ['بَا baa', 'بِي bie', 'بُو boe (lang)'], tip: 'Hou de klank twee tellen aan.' },
  sukun: { title: 'Sukun', uitleg: 'Een rondje boven een letter (sukun) betekent: geen klinker. Je plakt de letter aan de vorige klank.', voorbeeld: ['بَتْ bat'], tip: 'Rondje = stil, geen klinker.' },
  shadda: { title: 'Shadda', uitleg: 'Het w-tekentje (shadda) zegt: deze letter twee keer.', voorbeeld: ['رَبَّ rab-ba'], tip: 'Lees de letter dubbel.' },
  connect: { title: 'Verbonden letters', uitleg: 'In een woord hangen letters aan elkaar. Zes letters verbinden nooit met de letter die erna komt: ا د ذ ر ز و.', voorbeeld: ['ب + ا + ب → باب', 'na de alif begint een nieuw stukje'], tip: 'Na ا د ذ ر ز و komt altijd een korte onderbreking.' },
  words: { title: 'Woordjes lezen', uitleg: 'Lees letter per letter met het klinkerteken, en plak de klanken aan elkaar.', voorbeeld: ['قَلَم', 'qa – la – m', 'qalam = pen'], tip: 'Begin rechts.' },
  sentences: { title: 'Korte zinnen', uitleg: 'Een korte zin lees je woord per woord. Zoek eerst een woord dat je al kent.', voorbeeld: ['هٰذَا بَاب', 'haadhaa = dit', 'baab = deur'], tip: 'Woorden die je kent helpen je de zin te begrijpen.' },
  quranprep: { title: 'Voorbereiding Koranlezen', uitleg: 'Hier leer je de namen van korte soera’s en wat ze betekenen. De tekst en de juiste recitatie leer je met je leerkracht.', voorbeeld: ['Soera 112: Al-Ikhlas, 4 verzen.'], tip: 'Vraag je leerkracht om de soera samen te lezen.' }
};

export function guideFor(goal: string, grade: Grade = 2): Guide {
  const m = /^g([1-6])-(rek|ned|wo)-(.+)$/.exec(goal);
  if (m) {
    if (m[2] === 'wo') return WO_GUIDE;
    const e = G[m[3]];
    if (e) return typeof e === 'function' ? e(Number(m[1]) as Grade) : e;
  }
  if (goal.startsWith('ar-')) {
    const f = goal.slice(3);
    const key = ['fatha', 'kasra', 'damma'].includes(f) ? 'harakat' : f === 'waarden' ? 'sentences' : f === 'koranprep' ? 'quranprep' : f;
    if (AR[key]) return AR[key];
  }
  const e = G[goal];
  if (e) return typeof e === 'function' ? e(grade) : e;
  return WO_GUIDE;
}
