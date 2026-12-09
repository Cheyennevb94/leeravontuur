// Korte leesteksten voor begrijpend en herhaald lezen. Zelf geschreven, kort,
// Vlaams, zonder merknamen. Letterlijke vragen: het antwoord staat woordelijk in
// de tekst (getest). Afleidvragen: het antwoord volgt uit de tekst; afleiders
// zijn zeker fout. Status: concept, te controleren door een leerkracht of logopedist.

export interface ReadQuestion {
  q: string;
  answer: string;
  wrong: [string, string];
  /** 'letterlijk' = staat zo in de tekst; 'afleiden' = zelf nadenken. */
  kind: 'letterlijk' | 'afleiden';
}

export interface ReadText {
  id: string;
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  emoji: string;
  lines: string[];
  questions: ReadQuestion[];
}

export const TEXTS: ReadText[] = [
  {
    id: 'kat-mia', level: 1, title: 'De kat van Mia', emoji: '🐱',
    lines: ['Mia heeft een kat.', 'De kat is zwart.', 'De kat slaapt op het bed.'],
    questions: [
      { q: 'Welke kleur heeft de kat?', answer: 'zwart', wrong: ['wit', 'rood'], kind: 'letterlijk' },
      { q: 'Waar slaapt de kat?', answer: 'op het bed', wrong: ['in de tuin', 'op de bank'], kind: 'letterlijk' }
    ]
  },
  {
    id: 'bal-sem', level: 1, title: 'Sem en de bal', emoji: '⚽',
    lines: ['Sem heeft een bal.', 'Hij schopt de bal.', 'De bal rolt in de sloot.'],
    questions: [
      { q: 'Wat heeft Sem?', answer: 'een bal', wrong: ['een fiets', 'een boek'], kind: 'letterlijk' },
      { q: 'Waar rolt de bal naartoe?', answer: 'in de sloot', wrong: ['in het huis', 'op het dak'], kind: 'letterlijk' }
    ]
  },
  {
    id: 'markt', level: 2, title: 'Naar de markt', emoji: '🧺',
    lines: ['Op zaterdag gaat Lotte met oma naar de markt.', 'Ze kopen appels en een groot brood.', 'Oma betaalt bij de bakker.'],
    questions: [
      { q: 'Met wie gaat Lotte naar de markt?', answer: 'met oma', wrong: ['met de juf', 'met haar broer'], kind: 'letterlijk' },
      { q: 'Wat kopen ze?', answer: 'appels en een groot brood', wrong: ['vis en kaas', 'een nieuwe jas'], kind: 'letterlijk' },
      { q: 'Op welke dag gaan ze?', answer: 'zaterdag', wrong: ['maandag', 'woensdag'], kind: 'letterlijk' }
    ]
  },
  {
    id: 'regen', level: 2, title: 'Regen', emoji: '🌧️',
    lines: ['Het regent hard.', 'Noor trekt haar laarzen aan.', 'Ze springt in elke plas en lacht.'],
    questions: [
      { q: 'Wat trekt Noor aan?', answer: 'haar laarzen', wrong: ['haar pyjama', 'haar zwempak'], kind: 'letterlijk' },
      { q: 'Hoe voelt Noor zich?', answer: 'blij', wrong: ['boos', 'bang'], kind: 'afleiden' }
    ]
  },
  {
    id: 'hut', level: 3, title: 'De hut in het bos', emoji: '🛖',
    lines: ['Na school gaan Bram en Yasmina naar het bos.', 'Eerst zoeken ze lange takken.', 'Daarna bouwen ze er een hut mee.', 'Als het donker wordt, gaan ze naar huis.'],
    questions: [
      { q: 'Wat doen ze eerst?', answer: 'lange takken zoeken', wrong: ['een hut bouwen', 'naar huis gaan'], kind: 'afleiden' },
      { q: 'Wanneer gaan ze naar huis?', answer: 'als het donker wordt', wrong: ['na het middageten', 'voor school'], kind: 'letterlijk' },
      { q: 'Waar bouwen ze de hut?', answer: 'in het bos', wrong: ['op school', 'in de keuken'], kind: 'afleiden' }
    ]
  },
  {
    id: 'egel', level: 3, title: 'Een egel in de tuin', emoji: '🦔',
    lines: ['In de herfst ziet Lucas een egel in de tuin.', 'De egel zoekt bladeren voor zijn nest.', 'In de winter slaapt hij heel lang.', 'Lucas laat een hoopje bladeren liggen.'],
    questions: [
      { q: 'Wat zoekt de egel?', answer: 'bladeren voor zijn nest', wrong: ['een bal om mee te spelen', 'een tas met eten'], kind: 'letterlijk' },
      { q: 'Waarom laat Lucas bladeren liggen?', answer: 'om de egel te helpen', wrong: ['omdat hij moe is', 'om een vuur te maken'], kind: 'afleiden' }
    ]
  },
  {
    id: 'zwembad', level: 4, title: 'Voor het eerst in het diepe', emoji: '🏊',
    lines: ['Vandaag mag Ines voor het eerst in het diepe zwemmen.', 'Haar buik kriebelt een beetje, want het water is heel diep.', 'De redder knikt vriendelijk naar haar.', 'Ines haalt diep adem en springt.', 'Als ze weer boven komt, steekt ze trots haar duim op.'],
    questions: [
      { q: 'Waarom kriebelt de buik van Ines?', answer: 'het water is heel diep', wrong: ['ze heeft honger', 'ze heeft te veel gegeten'], kind: 'letterlijk' },
      { q: 'Wat doet Ines nadat ze diep adem haalt?', answer: 'ze springt', wrong: ['ze gaat naar huis', 'ze roept de redder'], kind: 'afleiden' },
      { q: 'Hoe voelt Ines zich op het einde?', answer: 'trots', wrong: ['verdrietig', 'boos'], kind: 'letterlijk' }
    ]
  },
  {
    id: 'moestuin', level: 4, title: 'De moestuin van de klas', emoji: '🥕',
    lines: ['De klas van meester Tom heeft een moestuin.', 'In de lente zaaien de kinderen wortels en radijsjes.', 'Elke dag giet iemand anders water op de planten.', 'Na zes weken zijn de radijsjes klaar.', 'De wortels hebben meer tijd nodig.'],
    questions: [
      { q: 'Wat zaaien de kinderen?', answer: 'wortels en radijsjes', wrong: ['bloemen en gras', 'appels en peren'], kind: 'letterlijk' },
      { q: 'Wat is het eerst klaar?', answer: 'de radijsjes', wrong: ['de wortels', 'de appels'], kind: 'afleiden' }
    ]
  },
  {
    id: 'verloren', level: 5, title: 'De verloren knuffel', emoji: '🧸',
    lines: ['Na de uitstap naar de zoo merkt Amir dat zijn knuffel weg is.', 'Hij denkt goed na: op de bus had hij hem nog vast.', 'Samen met juf Sara belt hij naar het busbedrijf.', 'De volgende dag ligt de knuffel netjes op zijn bank in de klas.', 'Amir maakt een tekening om de chauffeur te bedanken.'],
    questions: [
      { q: 'Waar had Amir zijn knuffel nog?', answer: 'op de bus', wrong: ['in de zoo', 'in het zwembad'], kind: 'letterlijk' },
      { q: 'Wie belt Amir samen met de juf?', answer: 'het busbedrijf', wrong: ['de zoo', 'zijn opa'], kind: 'afleiden' },
      { q: 'Waarom maakt Amir een tekening?', answer: 'om de chauffeur te bedanken', wrong: ['omdat hij zich verveelt', 'voor de dieren in de zoo'], kind: 'letterlijk' }
    ]
  },
  {
    id: 'sterren', level: 5, title: 'Sterren kijken', emoji: '🔭',
    lines: ['Op een heldere avond neemt papa Lina mee naar buiten.', 'Ze leggen een deken in het gras en kijken omhoog.', 'Papa wijst zeven sterren aan die samen op een steelpan lijken.', 'Lina tekent de steelpan in haar schrift.', 'Omdat het koud wordt, drinken ze nog warme chocomelk binnen.'],
    questions: [
      { q: 'Waarop lijken de zeven sterren?', answer: 'een steelpan', wrong: ['een kat', 'een boom'], kind: 'letterlijk' },
      { q: 'Waarom gaan ze naar binnen?', answer: 'het wordt koud', wrong: ['het begint te regenen', 'de sterren zijn weg'], kind: 'afleiden' }
    ]
  }
];

export const textsForLevel = (level: number) => TEXTS.filter((t) => t.level === level);
