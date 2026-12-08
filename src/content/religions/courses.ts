// Levensbeschouwelijke vakken in het Vlaamse lager onderwijs.
//
// Bronnen (gecontroleerd op 2026-12-08):
// - Officieel onderwijs moet de keuze aanbieden tussen katholieke, orthodoxe,
//   protestantse, anglicaanse, joodse of islamitische godsdienst en
//   niet-confessionele zedenleer; ouders kiezen schriftelijk, of vragen een
//   vrijstelling: https://www.vlaanderen.be/onderwijs-en-vorming/organisatie-van-het-onderwijs/officieel-en-vrij-onderwijs-onderwijsnetten-en-koepels
// - Officiële namen van de vakken: keuzeformulier stedelijk onderwijs Gent
//   https://scholen.stad.gent/sites/default/files/document_files/Keuzeformulier%20LBV.pdf
// - Per vak de inspectie/erkende instantie: https://www.vlaanderen.be/onderwijsinspectie/inspectie-levensbeschouwelijke-vakken/adresgegevens-levensbeschouwelijke-inspectie
//
// Let op: over een hervorming van de levensbeschouwelijke vakken wordt politiek
// gedebatteerd (regeerakkoord 2024). Controleer deze lijst bij elke release.
//
// De gekozen levensbeschouwing is een gevoelig gegeven (AVG art. 9): enkel lokaal
// bewaren, niet synchroniseren, niet in rapporten of AI-verzoeken opnemen.

export type SchoolCourseId = 'katholiek' | 'protestants' | 'orthodox' | 'anglicaans' | 'islam' | 'israelitisch' | 'zedenleer';

/** Wat de ouder kan instellen: een vak, een vrijstelling, of (nog) niets. */
export type CourseChoice = SchoolCourseId | 'vrijstelling' | 'onbekend';

/** Levensbeschouwing waar een kaartje over gaat (ook buiten de schoolvakken). */
export type Worldview = 'christendom' | 'islam' | 'jodendom' | 'vrijzinnig-humanisme' | 'hindoeisme' | 'boeddhisme' | 'sikhisme' | 'algemeen';

export interface CourseSource {
  label: string;
  url: string;
  checked: string; // ISO-datum waarop de link gecontroleerd werd
}

export interface SchoolCourse {
  id: SchoolCourseId;
  /** Officiële naam zoals op keuzeformulieren. */
  name: string;
  /** Kindvriendelijke korte naam. */
  short: string;
  worldview: Worldview;
  /** Korte, neutrale omschrijving voor ouders. */
  description: string;
  /** Islamitische inhoud zit achter een ouderschakelaar (zie RELIGIONS.md). */
  needsIslamToggle: boolean;
  sources: CourseSource[];
}

const CHECKED = '2026-12-08';
const INSPECTIE = 'https://www.vlaanderen.be/onderwijsinspectie/inspectie-levensbeschouwelijke-vakken/adresgegevens-levensbeschouwelijke-inspectie';
const KEUZE: CourseSource = {
  label: 'Vlaanderen.be: officieel en vrij onderwijs (keuze levensbeschouwelijk vak)',
  url: 'https://www.vlaanderen.be/onderwijs-en-vorming/organisatie-van-het-onderwijs/officieel-en-vrij-onderwijs-onderwijsnetten-en-koepels',
  checked: CHECKED
};
const insp = (label: string, slug: string): CourseSource => ({ label: `Onderwijsinspectie: ${label}`, url: `${INSPECTIE}/${slug}`, checked: CHECKED });

export const SCHOOL_COURSES: readonly SchoolCourse[] = [
  {
    id: 'katholiek',
    name: 'Rooms-katholieke godsdienst',
    short: 'Katholieke godsdienst',
    worldview: 'christendom',
    description: 'Vak over het christelijk geloof zoals de rooms-katholieke Kerk het beleeft. In katholieke scholen volgen alle leerlingen dit vak; in het officieel onderwijs is het één van de keuzevakken.',
    needsIslamToggle: false,
    sources: [KEUZE, insp('rooms-katholieke godsdienst', 'adresgegevens-rooms-katholieke-godsdienst')]
  },
  {
    id: 'protestants',
    name: 'Protestants-evangelische godsdienst',
    short: 'Protestantse godsdienst',
    worldview: 'christendom',
    description: 'Vak over het christelijk geloof zoals protestantse en evangelische kerken het beleven.',
    needsIslamToggle: false,
    sources: [KEUZE, insp('protestants-evangelische godsdienst', 'adresgegevens-protestants-evangelische-godsdienst')]
  },
  {
    id: 'orthodox',
    name: 'Orthodoxe godsdienst',
    short: 'Orthodoxe godsdienst',
    worldview: 'christendom',
    description: 'Vak over het christelijk geloof zoals de orthodoxe kerken het beleven.',
    needsIslamToggle: false,
    sources: [KEUZE, insp('orthodoxe godsdienst', 'adresgegevens-orthodoxe-godsdienst')]
  },
  {
    id: 'anglicaans',
    name: 'Anglicaanse godsdienst',
    short: 'Anglicaanse godsdienst',
    worldview: 'christendom',
    description: 'Vak over het christelijk geloof zoals de anglicaanse kerken het beleven.',
    needsIslamToggle: false,
    sources: [KEUZE, insp('anglicaanse godsdienst', 'adresgegevens-anglicaanse-godsdienst')]
  },
  {
    id: 'islam',
    name: 'Islamitische godsdienst',
    short: 'Islamitische godsdienst',
    worldview: 'islam',
    description: 'Vak over de islam: geloof, feesten en leven samen met anderen.',
    needsIslamToggle: true,
    sources: [KEUZE, insp('islamitische godsdienst', 'adresgegevens-islamitische-godsdienst')]
  },
  {
    id: 'israelitisch',
    name: 'Israëlitische godsdienst',
    short: 'Joodse godsdienst',
    worldview: 'jodendom',
    description: 'Vak over het jodendom: geloof, feesten en tradities.',
    needsIslamToggle: false,
    sources: [KEUZE, insp('Israëlitische godsdienst', 'adresgegevens-israelitische-godsdienst')]
  },
  {
    id: 'zedenleer',
    name: 'Niet-confessionele zedenleer',
    short: 'Zedenleer',
    worldview: 'vrijzinnig-humanisme',
    description: 'Vak vanuit het vrijzinnig humanisme: zelf nadenken over wat goed is, zonder te vertrekken van een godsdienst.',
    needsIslamToggle: false,
    sources: [KEUZE, insp('niet-confessionele zedenleer', 'adresgegevens-niet-confessionele-zedenleer')]
  }
];

export const CHOICE_LABEL: Record<CourseChoice, string> = {
  ...(Object.fromEntries(SCHOOL_COURSES.map((c) => [c.id, c.name])) as Record<SchoolCourseId, string>),
  vrijstelling: 'Vrijstelling (geen levensbeschouwelijk vak)',
  onbekend: 'Niet ingesteld'
};

export function courseById(id: CourseChoice | null | undefined): SchoolCourse | undefined {
  return SCHOOL_COURSES.find((c) => c.id === id);
}
