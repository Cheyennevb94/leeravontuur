// Demo zonder account: enkel verzonnen voorbeeldgegevens, enkel in het geheugen.
// Niets hiervan komt in IndexedDB, localStorage of de cloud. Geen echte kinderen.
import { DEFAULT_LOOK, type AvatarLook } from '../domain/avatar';
import type { Grade } from '../domain/types';

export const DEMO_LABEL = 'Voorbeeld met fictieve gegevens';

/** Fictieve voorbeeldkinderen voor de welkomstpagina en de demo. */
export const DEMO_LOOKS: { name: string; look: AvatarLook }[] = [
  { name: 'Robin', look: { ...DEFAULT_LOOK, skin: 2, hair: 'krullen', hairColor: 4, top: 'hoodie', topColor: 3, accessories: ['rugzak'] } },
  { name: 'Amira', look: { ...DEFAULT_LOOK, skin: 6, hair: 'hoofddoek', scarfColor: 6, dress: 'jurk', dressColor: 1, eyes: 'lachend' } },
  { name: 'Lou', look: { ...DEFAULT_LOOK, skin: 9, hair: 'afro', hairColor: 0, top: 'trui', topColor: 8, accessories: ['leesbril'] } }
];

export const DEMO_CHILD = { name: 'Robin', grade: 3 as Grade };

/** Kort, origineel leesverhaal (zelf geschreven voor de demo). */
export const DEMO_STORY = {
  title: 'Het verloren sleuteltje',
  text: 'Noor zoekt haar sleuteltje. Het ligt niet op de tafel en niet onder de mat. Dan hoort ze een zacht gerinkel. De kat speelt met iets dat blinkt. "Daar is het!" lacht Noor. Ze geeft de kat een aai en hangt het sleuteltje aan een haakje.',
  questions: [
    { q: 'Wat zoekt Noor?', options: ['haar muts', 'haar sleuteltje', 'de kat'], answer: 'haar sleuteltje' },
    { q: 'Wie speelt met het sleuteltje?', options: ['de hond', 'de kat', 'Noor'], answer: 'de kat' },
    { q: 'Waar hangt Noor het sleuteltje?', options: ['aan een haakje', 'onder de mat', 'op de tafel'], answer: 'aan een haakje' }
  ]
};

/** Leesoefening voor de vergelijking met en zonder ondersteuning. */
export const SUPPORT_TEXT = 'De kleine vos wandelt door het bos. Hij vindt een rode appel onder een boom. Samen met de egel deelt hij de appel. Wat een lekkere middag!';

export interface SpellItem { kind: 'klank' | 'lettergreep' | 'ei-ij'; prompt: string; word: string; options: string[]; answer: string; tip: string }
export const SPELL_ITEMS: SpellItem[] = [
  { kind: 'ei-ij', prompt: 'De tr…n rijdt naar Gent.', word: 'trein', options: ['ei', 'ij'], answer: 'ei', tip: 'Trein schrijf je met de korte ei. Denk aan: “een trein met een ei”.' },
  { kind: 'ei-ij', prompt: 'Ik f…ts naar school.', word: 'fiets', options: ['ie', 'ei'], answer: 'ie', tip: 'Je hoort een lange ie: f-ie-ts.' },
  { kind: 'ei-ij', prompt: 'Het is mooi w…r vandaag.', word: 'weer', options: ['ee', 'e'], answer: 'ee', tip: 'Een lange klank aan het einde van een klankgroep: ee.' },
  { kind: 'lettergreep', prompt: 'Hoeveel klankgroepen heeft “boterham”?', word: 'boterham', options: ['2', '3', '4'], answer: '3', tip: 'Klap mee: bo-ter-ham. Dat zijn 3 klappen.' },
  { kind: 'klank', prompt: 'Welke klank hoor je vooraan in “schoen”?', word: 'schoen', options: ['sch', 'sk', 'zw'], answer: 'sch', tip: 'Schoen, school, schaap: ze beginnen allemaal met sch.' },
  { kind: 'ei-ij', prompt: 'Het is een mooie d…k aan zee.', word: 'dijk', options: ['ei', 'ij'], answer: 'ij', tip: 'Dijk schrijf je met de lange ij. Die woorden leer je vanbuiten.' }
];

/** Fictieve cijfers voor het voorbeeld-ouderdashboard. */
export const DEMO_DASHBOARD = {
  weekMinutes: [
    { label: 'maandag', short: 'ma', value: 12 },
    { label: 'dinsdag', short: 'di', value: 8 },
    { label: 'woensdag', short: 'wo', value: 15 },
    { label: 'donderdag', short: 'do', value: 0 },
    { label: 'vrijdag', short: 'vr', value: 10 },
    { label: 'zaterdag', short: 'za', value: 6 },
    { label: 'zondag', short: 'zo', value: 0 }
  ],
  attempts: [
    { label: 'Rekenen', values: [62, 20, 10, 8] },
    { label: 'Nederlands', values: [55, 25, 12, 8] },
    { label: 'Wereldoriëntatie', values: [70, 18, 6, 6] }
  ],
  report: [
    { label: 'Rekenen', begin: 68, eind: 76 },
    { label: 'Nederlands', begin: 61, eind: 70 },
    { label: 'Wereldoriëntatie', begin: 74, eind: 78 }
  ],
  plan: [
    { day: 'maandag', task: 'Tafel van 4 met groepjes (10 minuten)' },
    { day: 'woensdag', task: 'Lezen: kort verhaal met lettergrepen (10 minuten)' },
    { day: 'vrijdag', task: 'Spelling ei en ij, als spelletje (8 minuten)' }
  ],
  support: ['Grotere letters', 'Lettergrepen in kleur', 'Voorlezen staat aan']
};

/** Arabische letters voor de demo: enkel losse letters, nooit Koranttekst. */
export const DEMO_ARABIC = [
  { ch: 'ا', name: 'alif', sound: 'a', uitleg: 'Een rechte streep van boven naar beneden. Verbindt niet met de letter erna.' },
  { ch: 'ب', name: 'baa', sound: 'b', uitleg: 'Een bootje met één punt eronder. Zoals de b in “bal”.' },
  { ch: 'ت', name: 'taa', sound: 't', uitleg: 'Hetzelfde bootje, maar met twee punten erboven. Zoals de t in “tas”.' },
  { ch: 'م', name: 'miem', sound: 'm', uitleg: 'Een rondje met een staartje. Zoals de m in “maan”.' }
];

// Herontwerp 13/12: vaste figuren om de drie avatarstijlen eerlijk te vergelijken.
/** Eén vast figuur om de stijlen eerlijk te vergelijken. */
export const COMPARE_LOOK: AvatarLook = {
  ...DEFAULT_LOOK, skin: 6, hair: 'vlechten', hairLength: 'midden', hairColor: 0, eyes: 'glans', eyeColor: 0,
  top: 'trui', topColor: 4, bottom: 'broek', bottomColor: 10, shoes: 'sneakers', shoeColor: 2, accessories: ['rugzak']
};

/** Variatie: huidtinten, krullen, afro, hoofddoek, paardenstaart. */
export const VARIANTS: { name: string; look: AvatarLook }[] = [
  { name: 'Lou: krullen, lichte huid', look: { ...COMPARE_LOOK, skin: 1, hair: 'krullen', hairColor: 4, eyeColor: 3, accessories: [] } },
  { name: 'Amira: hoofddoek', look: { ...COMPARE_LOOK, skin: 7, hair: 'hoofddoek', scarfColor: 6, eyes: 'wimpers', accessories: [] } },
  { name: 'Noah: afro, donkere huid', look: { ...COMPARE_LOOK, skin: 10, hair: 'afro', hairColor: 0, topColor: 3, accessories: [] } },
  { name: 'Mila: paardenstaart', look: { ...COMPARE_LOOK, skin: 3, hair: 'paardenstaart', hairColor: 5, eyeColor: 4, bottom: 'rokje', bottomColor: 6, accessories: [] } }
];

