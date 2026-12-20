// Wereldoriëntatie: verkeer (Belgische regels voor kinderen), natuur, menselijk
// lichaam, tijd en ruimte. Met de hand samengestelde databank in eigen woorden.
// Verkeersregels volgens de Belgische wegcode zoals ze voor kinderen gelden
// (bronnen in CURRICULUM_SOURCES.md). Alles needsReview: een leerkracht kijkt na.
import type { Topic } from '../types';
import { factTemplates, type Theme } from '../facts';

const LEVELS_WO = { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'vier keuzes, alle thema’s', 5: 'vier keuzes, alle thema’s' } as const;

// ───────────────────────── Verkeer ─────────────────────────
const VERKEER: Theme[] = [
  {
    id: 'borden', hint: 'Kijk naar de vorm en de kleur van het bord.',
    mc: [
      { q: 'Welke vorm heeft het stopbord?', a: 'een achthoek', w: ['een driehoek', 'een cirkel', 'een vierkant'], visual: '🛑' },
      { q: 'Wat betekent een rond bord met een rode rand?', a: 'iets is verboden', w: ['iets is verplicht', 'hier is een parking', 'hier is een school'] },
      { q: 'Wat betekent een driehoekig bord met een rode rand en de punt naar boven?', a: 'opgelet, gevaar', w: ['je moet stoppen', 'je mag parkeren', 'hier is een fietspad'], visual: '⚠️' },
      { q: 'Welke kleur heeft een rond bord dat zegt wat je MOET doen?', a: 'blauw met wit', w: ['rood met zwart', 'groen met geel', 'bruin met wit'] }
    ],
    pairs: [
      { a: 'een driehoek met de punt naar onder', b: 'voorrang verlenen' },
      { a: 'een achthoek met STOP', b: 'stoppen en voorrang verlenen' },
      { a: 'een rond blauw bord met een witte fiets', b: 'verplicht fietspad' },
      { a: 'een rond bord met een rode rand en een fiets', b: 'verboden voor fietsers' },
      { a: 'een rood rond bord met een witte balk', b: 'verboden in te rijden' },
      { a: 'een blauw vierkant bord met een witte P', b: 'parking' },
      { a: 'een driehoek met een rode rand en twee kinderen', b: 'opgelet, kinderen' }
    ],
    ask: 'Wat betekent {a}?', rev: 'Welk bord betekent: {b}?', say: '{a} betekent: {b}.',
    cats: [
      { name: 'gevaarsbord (driehoek met rode rand)', items: ['opgelet, kinderen', 'opgelet, gladde weg', 'opgelet, wegenwerken', 'opgelet, overstekend wild'] },
      { name: 'verbodsbord (rond met rode rand)', items: ['verboden voor fietsers', 'verboden voor voetgangers', 'maximum 30 km per uur', 'verboden in te rijden'] },
      { name: 'gebodsbord (rond en blauw)', items: ['verplicht fietspad', 'verplicht voetpad', 'verplicht rechtdoor'] }
    ],
    catAsk: 'Welk bord is een {cat}?'
  },
  {
    id: 'fiets', hint: 'Denk aan je eigen fiets en aan wat je in de klas leerde over veilig fietsen.',
    mc: [
      { q: 'Welke kleur heeft het licht vooraan op je fiets?', a: 'wit of geel', w: ['rood', 'groen', 'blauw'], visual: '🚲' },
      { q: 'Welke kleur heeft het licht achteraan op je fiets?', a: 'rood', w: ['wit', 'groen', 'blauw'], visual: '🚲' },
      { q: 'Je fietst en wil links afslaan. Wat doe je?', a: 'je steekt je linkerarm uit', w: ['je steekt je rechterarm uit', 'je belt drie keer', 'je stopt midden op de weg'] },
      { q: 'Mag een kind van 8 jaar in België op het voetpad fietsen, als het de voetgangers niet hindert?', a: 'ja', w: ['nee, nooit', 'alleen op zondag'], x: 'Ja. Jonge kinderen mogen op het voetpad fietsen, maar voetgangers gaan altijd voor.' },
      { q: 'Wat beschermt je hoofd als je valt met de fiets?', a: 'een fietshelm', w: ['een pet', 'een sjaal', 'een fluohesje'] }
    ],
    pairs: [
      { a: 'de bel', b: 'anderen te waarschuwen' },
      { a: 'de rem', b: 'te stoppen' },
      { a: 'een reflector', b: 'gezien te worden als er licht op schijnt' },
      { a: 'het slot', b: 'je fiets vast te zetten' },
      { a: 'de helm', b: 'je hoofd te beschermen' },
      { a: 'het voorlicht', b: 'de weg voor je te verlichten' }
    ],
    ask: 'Waarvoor dient {a}?', rev: 'Wat dient om {b}?', say: '{a} dient om {b}.',
    cats: [
      { name: 'verplicht op je fiets in België', items: ['een bel', 'twee goede remmen', 'een rode reflector achteraan', 'gele reflectoren op de pedalen', 'een witte reflector vooraan'] },
      { name: 'niet verplicht, maar wel toegelaten', items: ['een helm', 'een fietstas', 'een mandje', 'een drinkbus', 'een fluohesje'] }
    ],
    catAsk: 'Wat is {cat}?'
  },
  {
    id: 'voetganger', hint: 'Denk aan hoe je veilig naar school wandelt.',
    mc: [
      { q: 'Wat doe je voor je de straat oversteekt?', a: 'stoppen en links, rechts en nog eens links kijken', w: ['meteen lopen', 'alleen naar rechts kijken', 'met je ogen dicht oversteken'] },
      { q: 'Waar steek je het veiligst over?', a: 'aan een zebrapad', w: ['tussen geparkeerde auto’s', 'in een bocht', 'achter een bus'], visual: '🦓' },
      { q: 'Het voetgangerslicht is rood. Wat doe je?', a: 'je wacht', w: ['je loopt snel over', 'je rent over', 'je steekt schuin over'], visual: '🚦' },
      { q: 'Er is geen voetpad en geen berm. Je moet op de rijbaan wandelen. Waar?', a: 'zo dicht mogelijk bij de linkerrand', w: ['in het midden van de weg', 'zigzag over de weg', 'waar je maar wil'] }
    ],
    pairs: [
      { a: 'een groen mannetje', b: 'het voetgangerslicht zegt dat je mag oversteken' },
      { a: 'een rood mannetje', b: 'je mag niet oversteken' },
      { a: 'een zebrapad', b: 'een plek om over te steken' },
      { a: 'het voetpad', b: 'de strook naast de rijbaan waar voetgangers wandelen' },
      { a: 'het fietspad', b: 'de strook naast de rijbaan waar fietsers rijden' },
      { a: 'een gemachtigd opzichter', b: 'iemand die kinderen helpt oversteken bij de school' }
    ],
    ask: 'Wat betekent {a}?', rev: 'Wat hoort bij: {b}?', say: '{a}: {b}.',
    cats: [
      { name: 'veilig', items: ['oversteken aan het zebrapad', 'wachten bij een rood mannetje', 'stoppen aan de stoeprand', 'een fluohesje dragen in het donker'] },
      { name: 'gevaarlijk', items: ['tussen geparkeerde auto’s door lopen', 'oversteken in een bocht', 'de straat op rennen zonder te kijken', 'achter een bus oversteken'] }
    ],
    catAsk: 'Wat is {cat}?'
  },
  {
    id: 'auto-bus', hint: 'Denk aan wat je doet als je met de auto of de bus meegaat.',
    mc: [
      { q: 'Wat draagt iedereen in de auto?', a: 'de gordel', w: ['een helm', 'een fluohesje', 'een zwembandje'], visual: '🚗' },
      { q: 'In België zit een kind dat kleiner is dan … in een kinderzitje of op een zitverhoger.', a: '1,35 m', w: ['80 cm', '1,80 m', '2 m'] },
      { q: 'Langs welke kant stap je uit de auto?', a: 'langs de kant van het voetpad', w: ['langs de kant van de straat', 'door het dak', 'langs de kant van de fietsers'] },
      { q: 'Je stapt uit de bus. Wanneer steek je over?', a: 'als de bus weg is en je alles goed ziet', w: ['meteen voor de bus', 'achter de bus door', 'terwijl de bus nog stopt'], visual: '🚌' }
    ],
    pairs: [
      { a: 'een fietsstraat', b: 'een straat waar auto’s fietsers niet mogen inhalen' },
      { a: 'een zone 30', b: 'een zone waar je maximaal 30 km per uur mag rijden' },
      { a: 'een woonerf', b: 'een straat waar kinderen op straat mogen spelen' },
      { a: 'een autosnelweg', b: 'een weg waar voetgangers en fietsers niet mogen komen' },
      { a: 'een rotonde', b: 'een rond kruispunt' },
      { a: 'een schoolstraat', b: 'een straat bij de school waar auto’s niet mogen rijden bij het begin en einde van de schooldag' }
    ],
    ask: 'Wat is {a}?', rev: 'Hoe heet: {b}?', say: '{a} is {b}.',
    cats: [
      { name: 'voertuig met een motor', items: ['een auto', 'een bus', 'een vrachtwagen', 'een tractor', 'een motorfiets'] },
      { name: 'voertuig zonder motor', items: ['een fiets', 'een step', 'een tandem', 'een paard en kar'] }
    ],
    catAsk: 'Wat is een {cat}?'
  },
  {
    id: 'licht', hint: 'Lichten en kleuren in het verkeer vertellen je wat je moet doen.',
    mc: [
      { q: 'Het verkeerslicht springt op oranje. Wat doet een fietser?', a: 'stoppen als dat nog veilig kan', w: ['sneller rijden', 'doorrijden zonder te kijken', 'omdraaien'], visual: '🚦' },
      { q: 'Welke kleur heeft het verkeerslicht als je mag rijden?', a: 'groen', w: ['rood', 'oranje', 'blauw'], visual: '🚦' },
      { q: 'Waarom draag je een fluohesje?', a: 'zodat bestuurders je goed zien', w: ['omdat het warm is', 'omdat het regent', 'omdat het mooi is bij je schoenen'] },
      { q: 'Wanneer moeten de lichten van je fiets branden?', a: 'als het donker is of als je slecht ziet, zoals bij mist', w: ['alleen op zondag', 'nooit', 'alleen in de zomer'] }
    ],
    pairs: [
      { a: 'een rood verkeerslicht', b: 'stoppen en wachten' },
      { a: 'een groen verkeerslicht', b: 'rijden als het veilig is' },
      { a: 'een knipperend oranje licht', b: 'de voorrangsregels volgen, want het licht regelt het verkeer niet' },
      { a: 'een zwaailicht met sirene', b: 'opzij gaan voor de hulpdiensten' },
      { a: 'een reflector', b: 'licht terugkaatsen' },
      { a: 'fluo', b: 'opvallen bij daglicht' }
    ],
    ask: 'Wat betekent {a}?', rev: 'Wat hoort bij: {b}?', say: '{a}: {b}.',
    cats: [
      { name: 'goed te zien in het donker', items: ['een fluohesje met reflecterende strepen', 'reflectoren', 'brandende fietslichten', 'reflecterende banden'] },
      { name: 'slecht te zien in het donker', items: ['een donkere jas', 'een zwarte broek', 'een fiets zonder lichten', 'een donkerblauwe muts'] }
    ],
    catAsk: 'Wat is {cat}?'
  }
];

// ───────────────────────── Natuur ─────────────────────────
const NATUUR: Theme[] = [
  {
    id: 'dieren', hint: 'Denk aan het lichaam van het dier: haren, veren, schubben, poten.',
    mc: [
      { q: 'Hoeveel poten heeft een insect?', a: '6', w: ['4', '8', '2'], visual: '🐞' },
      { q: 'Hoeveel poten heeft een spin?', a: '8', w: ['6', '4', '10'], visual: '🕷️' },
      { q: 'Welk dier legt eieren?', a: 'de kip', w: ['de koe', 'het paard', 'de hond'] },
      { q: 'Hoe ademt een vis?', a: 'met kieuwen', w: ['met longen', 'met zijn vinnen', 'met zijn staart'], visual: '🐟' }
    ],
    pairs: [
      { a: 'koe', b: 'kalf' }, { a: 'paard', b: 'veulen' }, { a: 'schaap', b: 'lam' }, { a: 'varken', b: 'big' },
      { a: 'hond', b: 'pup' }, { a: 'kip', b: 'kuiken' }, { a: 'kikker', b: 'kikkervisje' }
    ],
    ask: 'Hoe heet het jong van een {a}?', rev: 'Van welk dier is een {b} het jong?', say: 'Het jong van een {a} is een {b}.',
    cats: [
      { name: 'zoogdier', items: ['de koe', 'de walvis', 'de vleermuis', 'het konijn', 'de dolfijn', 'de egel'] },
      { name: 'vogel', items: ['de merel', 'de pinguïn', 'de struisvogel', 'de uil', 'de mus', 'de zwaan'] },
      { name: 'insect', items: ['de bij', 'de mier', 'de vlinder', 'het lieveheersbeestje', 'de mug'] }
    ],
    catAsk: 'Welk dier is een {cat}?'
  },
  {
    id: 'planten', hint: 'Een plant heeft wortels, een stengel, bladeren en soms bloemen.',
    mc: [
      { q: 'Wat heeft een plant nodig om te groeien?', a: 'water, licht en lucht', w: ['alleen snoep', 'donker en droogte', 'alleen zand'], visual: '🌱' },
      { q: 'Welk deel van de plant neemt water op uit de grond?', a: 'de wortels', w: ['de bloemen', 'de bladeren', 'de vruchten'] },
      { q: 'Welke boom verliest in de herfst zijn bladeren?', a: 'de eik', w: ['de den', 'de spar', 'de taxus'], visual: '🍂' },
      { q: 'Welk dier brengt stuifmeel van bloem naar bloem?', a: 'de bij', w: ['de mol', 'de vis', 'de slak'], visual: '🐝' }
    ],
    pairs: [
      { a: 'de wortels', b: 'water uit de grond opnemen' },
      { a: 'de stengel', b: 'de bladeren en de bloemen omhoog houden' },
      { a: 'de bladeren', b: 'zonlicht opvangen' },
      { a: 'de bloem', b: 'insecten lokken' },
      { a: 'het zaadje', b: 'een nieuwe plant laten groeien' }
    ],
    ask: 'Wat is de taak van {a}?', rev: 'Welk deel van de plant zorgt voor: {b}?', say: 'De taak van {a}: {b}.',
    cats: [
      { name: 'loofboom', items: ['de eik', 'de beuk', 'de berk', 'de kastanje', 'de wilg', 'de linde'] },
      { name: 'naaldboom', items: ['de den', 'de spar', 'de taxus', 'de lork', 'de ceder'] }
    ],
    catAsk: 'Welke boom is een {cat}?'
  },
  {
    id: 'weer', hint: 'Denk aan wat je buiten ziet en voelt in elk seizoen.',
    mc: [
      { q: 'In welk seizoen vallen de bladeren van veel bomen?', a: 'de herfst', w: ['de lente', 'de zomer'], visual: '🍁' },
      { q: 'Wat gebeurt er met water bij 0 graden?', a: 'het bevriest', w: ['het kookt', 'het wordt warm', 'het verdwijnt'], visual: '🧊' },
      { q: 'Bij hoeveel graden kookt water?', a: '100 graden', w: ['10 graden', '50 graden', '0 graden'] },
      { q: 'Wat meet je met een thermometer?', a: 'de temperatuur', w: ['de wind', 'de tijd', 'de lengte'], visual: '🌡️' },
      { q: 'Wat zie je soms als de zon schijnt terwijl het regent?', a: 'een regenboog', w: ['sneeuw', 'hagel', 'mist'], visual: '🌈' }
    ],
    pairs: [
      { a: 'januari', b: 'winter' }, { a: 'februari', b: 'winter' }, { a: 'april', b: 'lente' }, { a: 'mei', b: 'lente' },
      { a: 'juli', b: 'zomer' }, { a: 'augustus', b: 'zomer' }, { a: 'oktober', b: 'herfst' }, { a: 'november', b: 'herfst' }
    ],
    ask: 'In welk seizoen valt {a}?', rev: 'Welke maand valt helemaal in de {b}?', say: '{a} valt in de {b}.',
    cats: [
      { name: 'soort neerslag', items: ['regen', 'sneeuw', 'hagel', 'motregen', 'ijzel'] },
      { name: 'soort wind', items: ['storm', 'bries', 'rukwind', 'orkaan'] }
    ],
    catAsk: 'Wat is een {cat}?'
  },
  {
    id: 'voeding', hint: 'Waar komt ons eten vandaan? Van een plant of van een dier?',
    mc: [
      { q: 'Waar groeien aardappelen?', a: 'onder de grond', w: ['aan een boom', 'in de zee', 'aan een struik in de lucht'], visual: '🥔' },
      { q: 'Waar maak je frietjes van?', a: 'aardappelen', w: ['appels', 'wortels', 'bonen'], visual: '🍟' },
      { q: 'Wat maakt een bij?', a: 'honing', w: ['melk', 'kaas', 'wol'], visual: '🍯' },
      { q: 'Waar maakt de bakker brood van?', a: 'meel van graan', w: ['suiker en zout alleen', 'melk en eieren alleen', 'aardappelen'], visual: '🍞' }
    ],
    pairs: [
      { a: 'wol', b: 'het schaap' }, { a: 'melk', b: 'de koe' }, { a: 'eieren', b: 'de kip', pl: true }, { a: 'honing', b: 'de bij' }, { a: 'appelsap', b: 'appels' }, { a: 'brood', b: 'graan' }
    ],
    ask: 'Waar {komt} {a} vandaan?', rev: 'Wat komt van {b}?', say: '{a} {komt} van {b}.',
    cats: [
      { name: 'groente', items: ['wortel', 'prei', 'spruitjes', 'bloemkool', 'spinazie', 'witloof'] },
      { name: 'fruit', items: ['appel', 'peer', 'kers', 'aardbei', 'pruim', 'banaan'] },
      { name: 'zuivel', items: ['melk', 'kaas', 'yoghurt', 'boter', 'platte kaas'] }
    ],
    catAsk: 'Wat is {cat}?'
  },
  {
    id: 'leven', hint: 'Denk aan waar het dier woont en wat het eet.',
    mc: [
      { q: 'Welk dier houdt een winterslaap?', a: 'de egel', w: ['de koe', 'de mus', 'het paard'], visual: '🦔' },
      { q: 'Wat eet een koe?', a: 'gras', w: ['vlees', 'vis', 'insecten'], visual: '🐄' },
      { q: 'Welke vogel vliegt in de herfst naar het warme zuiden?', a: 'de zwaluw', w: ['de mus', 'de duif', 'de ekster'] },
      { q: 'Hoe noem je een dier dat alleen planten eet?', a: 'een planteneter', w: ['een vleeseter', 'een alleseter'] }
    ],
    pairs: [
      // Geen nest/hol/burcht: veel dieren wonen in een nest of hol, dan is een 'Nee' bij 'Klopt het?' niet zeker.
      { a: 'bij', b: 'bijenkorf' }, { a: 'paard', b: 'stal' }, { a: 'spin', b: 'web' }, { a: 'hond', b: 'hondenhok' }
    ],
    ask: 'Waar woont een {a}?', rev: 'Welk dier woont in een {b}?', say: 'Een {a} woont in een {b}.',
    cats: [
      { name: 'planteneter', items: ['de koe', 'het konijn', 'het paard', 'het schaap', 'de giraf'] },
      { name: 'vleeseter', items: ['de leeuw', 'de wolf', 'de tijger', 'de haai', 'de uil'] }
    ],
    catAsk: 'Welk dier is een {cat}?'
  }
];

// ───────────────────────── Menselijk lichaam ─────────────────────────
const LICHAAM: Theme[] = [
  {
    id: 'zintuigen', hint: 'Je hebt vijf zintuigen: zien, horen, ruiken, proeven en voelen.',
    mc: [
      { q: 'Hoeveel zintuigen heb je?', a: '5', w: ['3', '7', '10'] },
      { q: 'Waarmee proef je zoet en zuur?', a: 'met je tong', w: ['met je oren', 'met je ellebogen', 'met je haren'], visual: '👅' },
      { q: 'Wat beschermt je ogen tegen stof?', a: 'je wimpers', w: ['je tenen', 'je knieën', 'je nagels'], visual: '👁️' }
    ],
    pairs: [
      { a: 'ogen', b: 'zien' }, { a: 'oren', b: 'horen' }, { a: 'neus', b: 'ruiken' }, { a: 'tong', b: 'proeven' }, { a: 'huid', b: 'voelen' }
    ],
    ask: 'Wat doe je met je {a}?', rev: 'Waarmee kun je {b}?', say: 'Met je {a} kun je {b}.',
    cats: [
      { name: 'een zintuig', items: ['je ogen', 'je oren', 'je neus', 'je tong', 'je huid'] },
      { name: 'geen zintuig', items: ['je knie', 'je elleboog', 'je navel', 'je teen', 'je haar'] }
    ],
    catAsk: 'Wat is {cat}?'
  },
  {
    id: 'skelet', hint: 'Je beenderen (botten) geven je lichaam stevigheid. Gewrichten laten je buigen.',
    mc: [
      { q: 'Hoe heten al je beenderen samen?', a: 'het skelet', w: ['de spieren', 'de huid', 'de longen'], visual: '🦴' },
      { q: 'Wat beschermt je hersenen?', a: 'je schedel', w: ['je knieschijf', 'je sleutelbeen', 'je wimpers'] },
      { q: 'Wat beschermen je ribben?', a: 'je hart en je longen', w: ['je tenen', 'je oren', 'je knieën'] },
      { q: 'Wat heb je nodig om te bewegen?', a: 'spieren', w: ['haar', 'nagels', 'wimpers'], visual: '💪' }
    ],
    pairs: [
      { a: 'knie', b: 'in je been' }, { a: 'elleboog', b: 'in je arm' }, { a: 'schedel', b: 'in je hoofd' }, { a: 'ribben', b: 'in je borst', pl: true }, { a: 'ruggengraat', b: 'in je rug' }
    ],
    ask: 'Waar {zit} je {a}?', rev: 'Wat zit {b}?', say: 'Je {a} {zit} {b}.',
    cats: [
      { name: 'gewricht', items: ['de knie', 'de elleboog', 'de schouder', 'de pols', 'de enkel', 'de heup'] },
      { name: 'bot', items: ['de schedel', 'een rib', 'het dijbeen', 'het sleutelbeen', 'het borstbeen'] }
    ],
    catAsk: 'Wat is een {cat}?'
  },
  {
    id: 'organen', hint: 'Binnen in je lichaam heeft elk orgaan een eigen taak.',
    mc: [
      { q: 'Waar gaat je eten naartoe na het doorslikken?', a: 'via je slokdarm naar je maag', w: ['naar je longen', 'naar je hersenen', 'naar je oren'] },
      { q: 'Wat gebeurt er met je hartslag als je hard loopt?', a: 'die gaat sneller', w: ['die stopt', 'die gaat trager'], visual: '❤️' },
      { q: 'Welke lucht adem je in om te leven?', a: 'lucht met zuurstof', w: ['alleen rook', 'water'] }
    ],
    pairs: [
      { a: 'je hart', b: 'bloed rondpompen' }, { a: 'je longen', b: 'zuurstof uit de lucht halen' }, { a: 'je maag', b: 'eten verteren' },
      { a: 'je hersenen', b: 'denken en je lichaam sturen' }, { a: 'je huid', b: 'je lichaam beschermen' }, { a: 'je nieren', b: 'plas maken' }
    ],
    ask: 'Wat is de taak van {a}?', rev: 'Wat zorgt voor: {b}?', say: 'De taak van {a}: {b}.',
    cats: [
      { name: 'binnen in je lichaam', items: ['je hart', 'je longen', 'je maag', 'je hersenen', 'je nieren'] },
      { name: 'aan de buitenkant van je lichaam', items: ['je neus', 'je navel', 'je nagels', 'je wenkbrauwen', 'je oorlel'] }
    ],
    catAsk: 'Wat zit {cat}?'
  },
  {
    id: 'gezond', hint: 'Gezond leven: goed eten, drinken, bewegen, slapen en je handen wassen.',
    mc: [
      { q: 'Hoeveel keer per dag poets je best je tanden?', a: '2 keer', w: ['1 keer per week', 'nooit', '1 keer per maand'], visual: '🪥' },
      { q: 'Wat drink je het best als je dorst hebt?', a: 'water', w: ['frisdrank', 'koffie', 'limonade met veel suiker'], visual: '💧' },
      { q: 'Waarom was je je handen voor het eten?', a: 'om vuil en bacteriën weg te wassen', w: ['om ze warm te maken', 'om ze te laten glanzen'], visual: '🧼' },
      { q: 'Je moet niezen. Wat doe je?', a: 'in je elleboog niezen', w: ['in je hand niezen en verder spelen', 'naar iemand toe niezen'] }
    ],
    pairs: [
      { a: 'tandarts', b: 'kijkt je tanden na' }, { a: 'huisarts', b: 'onderzoekt je als je ziek bent' }, { a: 'apotheker', b: 'geeft medicijnen mee' },
      { a: 'kinesist', b: 'helpt je spieren en gewrichten weer goed bewegen' }, { a: 'oogarts', b: 'kijkt je ogen na' }, { a: 'dierenarts', b: 'verzorgt zieke dieren' }
    ],
    ask: 'Wat doet een {a}?', rev: 'Wie {b}?', say: 'Een {a} {b}.',
    cats: [
      { name: 'een gezond tussendoortje', items: ['een appel', 'een worteltje', 'een banaan', 'een glas water', 'een peer'] },
      { name: 'een snoepje of snack', items: ['chips', 'een lolly', 'frisdrank', 'een chocoladereep', 'gummibeertjes'] }
    ],
    catAsk: 'Wat is {cat}?'
  },
  {
    id: 'lichaamsdelen', hint: 'Wijs het lichaamsdeel aan bij jezelf.',
    mc: [
      { q: 'Hoeveel melktanden heeft een kind?', a: '20', w: ['32', '10', '50'], visual: '🦷' },
      { q: 'Hoe heet het haar boven je ogen?', a: 'je wenkbrauwen', w: ['je wimpers', 'je snor', 'je pony'] },
      { q: 'Waar zit je kuit?', a: 'achteraan je onderbeen', w: ['op je hoofd', 'aan je arm', 'op je buik'] }
    ],
    pairs: [
      { a: 'kin', b: 'net onder je mond' }, { a: 'navel', b: 'midden op je buik' }, { a: 'hiel', b: 'achteraan je voet' }, { a: 'oorlel', b: 'onderaan je oor' }, { a: 'wenkbrauw', b: 'net boven je oog' }, { a: 'pols', b: 'tussen je hand en je onderarm' }
    ],
    ask: 'Waar zit je {a}?', rev: 'Wat zit {b}?', say: 'Je {a} zit {b}.',
    cats: [
      { name: 'aan je hoofd', items: ['je neus', 'je kin', 'je wang', 'je voorhoofd', 'je oorlel', 'je wenkbrauw'] },
      { name: 'aan je been', items: ['je knie', 'je kuit', 'je dij', 'je scheen', 'je enkel'] }
    ],
    catAsk: 'Wat zit {cat}?'
  }
];

// ───────────────────────── Tijd en ruimte ─────────────────────────
const TIJDRUIMTE: Theme[] = [
  {
    id: 'kalender', hint: 'Denk aan de kalender in de klas.',
    mc: [
      { q: 'Hoeveel dagen heeft een week?', a: '7', w: ['5', '10', '12'], visual: '📅' },
      { q: 'Hoeveel maanden heeft een jaar?', a: '12', w: ['10', '7', '52'] },
      { q: 'Welke maand heeft 28 of 29 dagen?', a: 'februari', w: ['maart', 'juli', 'december'] },
      { q: 'Hoeveel weken heeft een jaar ongeveer?', a: '52', w: ['12', '100', '30'] },
      { q: 'Hoeveel dagen heeft een jaar dat geen schrikkeljaar is?', a: '365', w: ['100', '300', '366'] }
    ],
    pairs: [
      { a: 'maandag', b: 'dinsdag' }, { a: 'dinsdag', b: 'woensdag' }, { a: 'woensdag', b: 'donderdag' }, { a: 'donderdag', b: 'vrijdag' },
      { a: 'vrijdag', b: 'zaterdag' }, { a: 'zaterdag', b: 'zondag' }, { a: 'zondag', b: 'maandag' }
    ],
    ask: 'Welke dag komt na {a}?', rev: 'Welke dag komt voor {b}?', say: 'Na {a} komt {b}.',
    cats: [
      { name: 'schooldag', items: ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag'] },
      { name: 'weekenddag', items: ['zaterdag', 'zondag'] }
    ],
    catAsk: 'Welke dag is een {cat}?'
  },
  {
    id: 'vroeger', hint: 'Vroeger, toen je overgrootouders klein waren, was veel anders.',
    mc: [
      { q: 'Waarop schreven kinderen lang geleden op school?', a: 'op een lei met een griffel', w: ['op een tablet', 'op een laptop', 'op een smartbord'] },
      { q: 'Hoe verlichtten mensen hun huis voor er elektriciteit was?', a: 'met kaarsen en olielampen', w: ['met ledlampen', 'met een gsm', 'met een zaklamp op batterijen'] },
      { q: 'Wie is het oudst?', a: 'je overgrootvader', w: ['je vader', 'je broer', 'je neefje'] },
      { q: 'Wat was er eerst op aarde?', a: 'de dinosaurussen', w: ['de auto’s', 'de gsm’s', 'de computers'], visual: '🦕' }
    ],
    pairs: [
      { a: 'een wasmachine', b: 'een wasbord' }, { a: 'een ledlamp', b: 'een olielamp' }, { a: 'een auto', b: 'paard en kar' },
      { a: 'een balpen', b: 'een ganzenveer' }, { a: 'een tablet', b: 'een lei' }, { a: 'een elektrische trein', b: 'een stoomtrein' }
    ],
    ask: 'Wat gebruikten mensen lang geleden in plaats van {a}?', rev: 'Wat gebruiken we nu in plaats van {b}?', say: 'Vroeger gebruikten mensen {b}, nu {a}.',
    cats: [
      { name: 'een voorwerp van vroeger', items: ['een lei', 'een olielamp', 'een wasbord', 'een stoomtrein', 'een ganzenveer'] },
      { name: 'een voorwerp van nu', items: ['een tablet', 'een smartphone', 'een elektrische auto', 'een ledlamp', 'een laptop'] }
    ],
    catAsk: 'Wat is {cat}?'
  },
  {
    id: 'tijdwoorden', hint: 'Vandaag is het midden. Wat was ervoor? Wat komt erna?',
    mc: [
      { q: 'Welk deel van de dag komt na de middag?', a: 'de namiddag', w: ['de voormiddag', 'de ochtend'] },
      { q: 'Hoeveel jaar is een eeuw?', a: '100 jaar', w: ['10 jaar', '1000 jaar', '50 jaar'] },
      { q: 'Wat doe je eerst op een schooldag?', a: 'opstaan', w: ['naar huis gaan', 'het middageten', 'gaan slapen'] }
    ],
    pairs: [
      { a: 'gisteren', b: 'de dag voor vandaag' }, { a: 'morgen', b: 'de dag na vandaag' }, { a: 'overmorgen', b: 'over twee dagen' },
      { a: 'eergisteren', b: 'twee dagen geleden' }, { a: 'vorige week', b: 'de week voor deze week' }, { a: 'volgend jaar', b: 'het jaar na dit jaar' }
    ],
    ask: 'Wat betekent {a}?', rev: 'Welk woord betekent: {b}?', say: '{a}: {b}.',
    cats: [
      { name: 'deel van de dag', items: ['de ochtend', 'de voormiddag', 'de middag', 'de namiddag', 'de avond', 'de nacht'] },
      { name: 'seizoen', items: ['de lente', 'de zomer', 'de herfst', 'de winter'] }
    ],
    catAsk: 'Wat is een {cat}?'
  },
  {
    id: 'kaart', hint: 'Op een kaart is het noorden bijna altijd boven.',
    mc: [
      { q: 'Naar welke richting wijst de naald van een kompas?', a: 'het noorden', w: ['het zuiden', 'het westen', 'het oosten'], visual: '🧭' },
      { q: 'Waar komt de zon op?', a: 'in het oosten', w: ['in het westen', 'in het noorden', 'in het zuiden'], visual: '🌅' },
      { q: 'Wat is een plattegrond?', a: 'een tekening van een plek, van bovenaf gezien', w: ['een foto van opzij', 'een lijst met namen', 'een liedje'] },
      { q: 'Wat vertelt de legende van een kaart?', a: 'wat de tekens op de kaart betekenen', w: ['wie de kaart tekende', 'hoe oud de kaart is', 'een sprookje'] }
    ],
    pairs: [
      { a: 'noord', b: 'zuid' }, { a: 'oost', b: 'west' }, { a: 'links', b: 'rechts' }, { a: 'boven', b: 'onder' }, { a: 'voor', b: 'achter' }, { a: 'binnen', b: 'buiten' }
    ],
    ask: 'Wat is het tegenovergestelde van {a}?', rev: 'Wat is het tegenovergestelde van {b}?', say: 'Het tegenovergestelde van {a} is {b}.',
    cats: [
      { name: 'een windrichting', items: ['noord', 'oost', 'zuid', 'west'] },
      { name: 'geen windrichting', items: ['links', 'rechts', 'naast', 'achter', 'tussen'] }
    ],
    catAsk: 'Welk woord is {cat}?'
  },
  {
    id: 'belgie', hint: 'Denk aan de kaart van België in de klas.',
    mc: [
      { q: 'Wat is de hoofdstad van België?', a: 'Brussel', w: ['Antwerpen', 'Gent', 'Brugge'], visual: '🇧🇪' },
      { q: 'Welke taal spreek je in Vlaanderen?', a: 'Nederlands', w: ['Frans', 'Duits', 'Engels'] },
      { q: 'Aan welke zee ligt België?', a: 'de Noordzee', w: ['de Middellandse Zee', 'de Zwarte Zee', 'de Rode Zee'], visual: '🌊' },
      { q: 'Welke drie talen zijn officiële talen in België?', a: 'Nederlands, Frans en Duits', w: ['Nederlands, Engels en Spaans', 'alleen Frans', 'Engels, Duits en Italiaans'] }
    ],
    pairs: [
      { a: 'Limburg', b: 'Hasselt' }, { a: 'Oost-Vlaanderen', b: 'Gent' }, { a: 'West-Vlaanderen', b: 'Brugge' }, { a: 'Vlaams-Brabant', b: 'Leuven' }, { a: 'Antwerpen', b: 'Antwerpen' }
    ],
    ask: 'Wat is de hoofdstad van de provincie {a}?', rev: 'Van welke provincie is {b} de hoofdstad?', say: '{b} is de hoofdstad van de provincie {a}.',
    cats: [
      { name: 'buurland van België', items: ['Nederland', 'Frankrijk', 'Duitsland', 'Luxemburg'] },
      { name: 'Vlaamse stad', items: ['Gent', 'Brugge', 'Leuven', 'Hasselt', 'Mechelen', 'Aalst'] }
    ],
    catAsk: 'Wat is een {cat}?'
  }
];

const topic = (id: string, title: string, themes: Theme[], intro: string, periods: Topic['periods']): Topic => ({
  id, subject: 'wo', title, goal: `bank-${id}`, grades: [2, 4], periods, needsReview: true, intro, levels: LEVELS_WO, templates: factTemplates(id, themes)
});

export const WO_VERKEER = topic('wo-verkeer', 'Verkeer', VERKEER, 'Veilig in het verkeer: borden, lichten, je fiets en oversteken. Zo gelden de regels in België.', [1, 3]);
export const WO_NATUUR = topic('wo-natuur', 'Natuur', NATUUR, 'Dieren, planten, het weer en waar ons eten vandaan komt.', [1, 3]);
export const WO_LICHAAM = topic('wo-lichaam', 'Mijn lichaam', LICHAAM, 'Je zintuigen, je skelet, je organen en gezond leven.', [1, 3]);
export const WO_TIJDRUIMTE = topic('wo-tijdruimte', 'Tijd en ruimte', TIJDRUIMTE, 'De kalender, vroeger en nu, windrichtingen en België.', [1, 3]);
