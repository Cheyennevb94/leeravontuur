// Lezen en dictee: begrijpend lezen (eigen korte teksten met invulplekken),
// technisch lezen (rijm, klanken, woordbeeld) en dictee-woordlijsten.
//
// Begrijpend lezen: elke tekst is ZELF GESCHREVEN. Namen, dieren, kleuren, dagen
// … worden ingevuld; vragen gaan over wat letterlijk in de tekst staat, zodat de
// test kan nagaan dat het antwoord in de tekst staat en de afleiders niet.
import { check, fixed, inp, int, NAMES, ord, pick, sample, shuffle, T, yesNo, type Rand } from '../util';
import type { Draft, Level, Template, Topic } from '../types';
import { choose, grid, nOpts, ref, type Form, type Group } from './frame';
import { KLANK_DICTEE } from './klanken';

// ───────────────────────── Begrijpend lezen ─────────────────────────
//
// Taal: namen van dieren en dingen staan in de tekst altijd met het juiste
// lidwoord ({de:dier} → "de kat" / "het konijn") en het juiste betrekkelijk
// voornaamwoord ({die:dier} → "die" / "dat"). Kleuren staan enkel na "is"
// (de deur is geel), nooit als bijvoeglijk naamwoord vóór een zelfstandig
// naamwoord, zodat er geen buigingsfouten kunnen ontstaan. Plaatsen hebben hun
// eigen voorzetsel ({in:plaats} → "op het strand", "in de bib") en elk verhaal
// kiest enkel plaatsen, dieren en gerechten die in dat verhaal passen.
const DOM = {
  dier: ['kat', 'hond', 'konijn', 'cavia', 'hamster', 'schildpad', 'papegaai', 'goudvis'],
  kleur: ['rood', 'blauw', 'groen', 'geel', 'paars', 'oranje', 'roze', 'zwart'],
  dag: ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'],
  stad: ['Gent', 'Brugge', 'Antwerpen', 'Leuven', 'Hasselt', 'Mechelen', 'Kortrijk', 'Oostende', 'Genk', 'Aalst'],
  fruit: ['appels', 'peren', 'kersen', 'aardbeien', 'pruimen', 'frambozen'],
  eten: ['pannenkoeken', 'spaghetti', 'soep', 'frietjes', 'wafels', 'lasagne', 'stoofvlees'],
  sport: ['zwemmen', 'voetbal', 'dansen', 'turnen', 'judo', 'tennis', 'hockey'],
  plaats: ['het bos', 'het strand', 'het park', 'het zwembad', 'de speeltuin', 'de bib', 'de markt', 'de zoo'],
  ding: ['vlieger', 'bal', 'puzzel', 'tol', 'springtouw', 'knuffel', 'zaklamp'],
  instr: ['gitaar', 'piano', 'trommel', 'fluit', 'viool', 'xylofoon'],
  naam: NAMES
} as const;
type DomKey = keyof typeof DOM;
type Slot = DomKey | 'naam2' | 'n' | 'm';
type Vals = Record<Slot, string>;

/** Het-woorden onder de zelfstandige naamwoorden die in de teksten voorkomen; al de rest is een de-woord. */
const HET_WOORDEN = new Set(['konijn', 'springtouw', 'nijlpaard', 'paard', 'schaap', 'hert']);
/** Voorzetsel per plaats: je bent IN het bos, maar OP het strand en OP de markt. */
const VOORZETSEL: Record<string, 'in' | 'op'> = {
  'het bos': 'in', 'het strand': 'op', 'het park': 'in', 'het zwembad': 'in', 'de speeltuin': 'in', 'de bib': 'in', 'de markt': 'op', 'de zoo': 'in', 'de tuin': 'in'
};
const lidwoord = (w: string) => (HET_WOORDEN.has(w) ? 'het' : 'de');
const capF = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Vormen van een waarde: {de:x} "de kat", {De:x} "De kat", {die:x} "die"/"dat", {in:x} "op het strand". */
function form(kind: string | undefined, val: string): string {
  switch (kind) {
    case 'de': return `${lidwoord(val)} ${val}`;
    case 'De': return capF(`${lidwoord(val)} ${val}`);
    case 'die': return HET_WOORDEN.has(val) ? 'dat' : 'die';
    case 'in': return `${VOORZETSEL[val] ?? 'in'} ${val}`;
    default: return val;
  }
}

interface Story {
  id: string;
  t: string;
  /**
   * [vraag, slot, uitspraak voor waar/niet waar met {X} of {de:X}, vorm van de keuzes].
   * De vorm (bv. '{in:X}') bepaalt hoe het antwoord en de afleiders getoond worden.
   */
  q: [string, Slot, string, string?][];
  /** Vraag naar een getal in de tekst. */
  num?: [string, 'n' | 'm'];
  /** Rekenvraag over de tekst: [vraag, uitdrukking met {n} en {m}] (n > m). */
  sum?: [string, string];
  /** Stukjes uit de tekst in de juiste volgorde. */
  ev: string[];
  /** Eigen keuzelijsten voor dit verhaal (enkel wat in het verhaal past). */
  dom?: Partial<Record<DomKey, readonly string[]>>;
  /** Bereik voor {n} (standaard 4-9). */
  nRange?: [number, number];
}
const S = (id: string, t: string, q: Story['q'], ev: string[], num?: Story['num'], sum?: Story['sum'], extra?: Pick<Story, 'dom' | 'nRange'>): Story => ({ id, t, q, ev, ...(num ? { num } : {}), ...(sum ? { sum } : {}), ...(extra ?? {}) });

/** Plaatsen per soort verhaal. */
const P_PICKNICK = ['het bos', 'het strand', 'het park', 'de tuin'];
const P_SPELEN = ['het bos', 'het strand', 'het park', 'het zwembad', 'de speeltuin', 'de tuin'];
const P_KOUD = ['het bos', 'het park', 'de speeltuin', 'de bib', 'de markt', 'de zoo'];
const P_FIETS = ['het bos', 'het strand', 'het park', 'het zwembad', 'de speeltuin', 'de zoo'];
/** Dieren die je buiten onderweg ziet en dieren in de zoo. */
const D_BUITEN = ['koe', 'paard', 'schaap', 'eend', 'reiger', 'haas', 'geit', 'zwaan'];
const D_ZOO = ['leeuw', 'giraf', 'zebra', 'aap', 'pinguïn', 'ijsbeer', 'tijger', 'nijlpaard'];
/** Huisdieren die geluid maken in de gang. */
const D_GANG = ['kat', 'hond', 'konijn', 'cavia', 'hamster', 'papegaai'];

const STORIES: Story[] = [
  S('jarig', '{naam} is jarig op {dag}. Er komen {n} vriendjes naar het feest. Papa maakt {eten}. Het grootste cadeau is {kleur}. Daarin zit een {ding}.',
    [['Wanneer is {naam} jarig?', 'dag', '{naam} is jarig op {X}.'], ['Wat maakt papa?', 'eten', 'Papa maakt {X}.'], ['Welke kleur heeft het grootste cadeau?', 'kleur', 'Het grootste cadeau is {X}.'], ['Wat zit er in het grootste cadeau?', 'ding', 'In het grootste cadeau zit een {X}.']],
    ['is jarig', 'Papa maakt', 'Het grootste cadeau'], ['Hoeveel vriendjes komen er naar het feest?', 'n']),
  S('dierenwinkel', '{naam} gaat met oma naar de dierenwinkel in {stad}. Daar koopt {naam} voer voor {de:dier}. Het voer kost {n} euro. Op de terugweg eten ze samen een ijsje.',
    [['In welke stad is de dierenwinkel?', 'stad', 'De dierenwinkel is in {X}.'], ['Voor welk dier koopt {naam} voer?', 'dier', '{naam} koopt voer voor {de:X}.']],
    ['naar de dierenwinkel', 'koopt', 'eten ze samen'], ['Hoeveel euro kost het voer?', 'n']),
  S('zwemles', 'Elke {dag} heeft {naam} zwemles. Vandaag zwemt {naam} {n} baantjes zonder te stoppen. De badmuts van {naam} is {kleur}. Na de les drinkt {naam} warme chocomelk.',
    [['Op welke dag heeft {naam} zwemles?', 'dag', '{naam} heeft zwemles op {X}.'], ['Welke kleur heeft de badmuts?', 'kleur', 'De badmuts is {X}.']],
    ['heeft {naam} zwemles', 'zonder te stoppen', 'warme chocomelk'], ['Hoeveel baantjes zwemt {naam} zonder te stoppen?', 'n']),
  S('moestuin', 'In de moestuin van {naam} groeien {fruit}. Vandaag plukt {naam} er {n}. {naam} geeft er {m} aan de buur. De buur heet {naam2}. {naam2} is heel blij.',
    [['Wat groeit er in de moestuin?', 'fruit', 'In de moestuin groeien {X}.'], ['Hoe heet de buur?', 'naam2', 'De buur heet {X}.']],
    ['In de moestuin', 'aan de buur', 'heel blij'], ['Hoeveel plukt {naam} er vandaag?', 'n'], ['Hoeveel houdt {naam} er zelf over?', '{n}-{m}']),
  S('uitstap', 'De klas van {naam} gaat op uitstap naar {plaats}. De bus vertrekt om {n} uur. De leerkracht, {naam2}, heeft een vlag bij. De vlag is {kleur}, zodat niemand verloren loopt.',
    [['Waar gaat de klas naartoe?', 'plaats', 'De klas gaat naar {X}.'], ['Hoe heet de leerkracht?', 'naam2', 'De leerkracht heet {X}.'], ['Welke kleur heeft de vlag?', 'kleur', 'De vlag is {X}.']],
    ['gaat op uitstap', 'De bus vertrekt', 'niemand verloren loopt'], ['Om hoe laat vertrekt de bus?', 'n'], undefined, { nRange: [8, 9] }),
  S('regendag', 'Het regent de hele {dag}. {naam} en {naam2} kunnen niet buiten spelen. Ze bouwen een kamp onder de tafel. Daarna spelen ze met {de:ding}.',
    [['Welke dag regent het?', 'dag', 'Het regent op {X}.'], ['Met wie speelt {naam}?', 'naam2', '{naam} speelt met {X}.'], ['Waarmee spelen ze na het kamp?', 'ding', 'Ze spelen met {de:X}.']],
    ['Het regent', 'bouwen een kamp', 'Daarna spelen ze']),
  S('bib', 'Op {dag} gaat {naam} naar de bib. {naam} leent {n} boeken. Eén boek gaat over een {dier} {die:dier} kan praten. Dat boek leest {naam} eerst.',
    [['Wanneer gaat {naam} naar de bib?', 'dag', '{naam} gaat op {X} naar de bib.'], ['Over welk dier gaat één boek?', 'dier', 'Eén boek gaat over een {X}.']],
    ['naar de bib', 'boeken', 'leest'], ['Hoeveel boeken leent {naam}?', 'n']),
  S('muziek', '{naam} speelt {instr}. Elke {dag} gaat {naam} naar de muziekschool. De leraar heet {naam2}. Op het slotfeest speelt {naam} {n} liedjes.',
    [['Welk instrument speelt {naam}?', 'instr', '{naam} speelt {X}.'], ['Op welke dag gaat {naam} naar de muziekschool?', 'dag', '{naam} gaat op {X} naar de muziekschool.'], ['Hoe heet de leraar?', 'naam2', 'De leraar heet {X}.']],
    ['{naam} speelt {instr}', 'naar de muziekschool', 'Op het slotfeest'], ['Hoeveel liedjes speelt {naam} op het slotfeest?', 'n']),
  S('sportdag', 'Op de sportdag kiest {naam} voor {sport}. {naam2} kiest iets anders. Om vier uur eten alle kinderen {eten}. {naam} wint {n} medailles.',
    [['Welke sport kiest {naam}?', 'sport', '{naam} kiest voor {X}.'], ['Wat eten de kinderen om vier uur?', 'eten', 'De kinderen eten {X}.']],
    ['Op de sportdag', 'Om vier uur', 'medailles'], ['Hoeveel medailles wint {naam}?', 'n'], undefined, { dom: { eten: ['pannenkoeken', 'wafels', 'appels', 'boterhammen', 'koekjes'] } }),
  S('verhuis', '{naam} verhuist naar {stad}. De voordeur van het nieuwe huis is {kleur}. Er is een tuin met {n} bomen. {De:dier} van {naam} vindt de tuin fantastisch.',
    [['Naar welke stad verhuist {naam}?', 'stad', '{naam} verhuist naar {X}.'], ['Welk dier heeft {naam}?', 'dier', '{naam} heeft een {X}.'], ['Welke kleur heeft de voordeur?', 'kleur', 'De voordeur is {X}.']],
    ['verhuist naar', 'nieuwe huis', 'fantastisch'], ['Hoeveel bomen staan er in de tuin?', 'n'], undefined, { dom: { dier: ['kat', 'hond', 'konijn', 'cavia', 'schildpad'] } }),
  S('markt', 'Op zaterdag gaat {naam} met papa naar de markt in {stad}. Ze kopen {fruit} en vis. {naam} draagt de zware tas. Thuis maakt papa {eten}.',
    [['In welke stad is de markt?', 'stad', 'De markt is in {X}.'], ['Welk fruit kopen ze?', 'fruit', 'Ze kopen {X}.'], ['Wat maakt papa thuis?', 'eten', 'Papa maakt {X}.']],
    ['naar de markt', 'draagt de zware tas', 'Thuis maakt papa']),
  S('kwijt', '{naam} is {de:ding} kwijt. {naam} zoekt onder het bed en in de kast. Dan hoort {naam} {de:dier} in de gang. Daar ligt {de:ding}.',
    [['Wat is {naam} kwijt?', 'ding', '{naam} is {de:X} kwijt.'], ['Welk dier hoort {naam} in de gang?', 'dier', '{naam} hoort {de:X} in de gang.']],
    ['kwijt', 'onder het bed', 'in de gang'], undefined, undefined, { dom: { dier: D_GANG } }),
  S('picknick', '{naam} en {naam2} gaan picknicken {in:plaats}. In de mand zitten {n} boterhammen en {fruit}. Een mier kruipt over het kleed. Ze lachen er hard om.',
    [['Waar gaan ze picknicken?', 'plaats', 'Ze picknicken {in:X}.', '{in:X}'], ['Welk fruit zit in de mand?', 'fruit', 'In de mand zitten {X}.'], ['Met wie gaat {naam} picknicken?', 'naam2', '{naam} picknickt met {X}.']],
    ['gaan picknicken', 'boterhammen', 'Een mier'], ['Hoeveel boterhammen zitten er in de mand?', 'n'], undefined, { dom: { plaats: P_PICKNICK } }),
  S('kamp', 'De scouts slapen in tenten. De tent van {naam} is {kleur}. Er slapen {n} kinderen in die tent. ’s Avonds zingen ze liedjes bij het kampvuur.',
    [['Welke kleur heeft de tent van {naam}?', 'kleur', 'De tent van {naam} is {X}.']],
    ['slapen in tenten', 'De tent van', 'zingen ze liedjes'], ['Hoeveel kinderen slapen er in de tent?', 'n']),
  S('oma', 'Elke {dag} gaat {naam} na school naar oma. Oma woont in {stad}. Samen bakken ze {eten}. Oma heeft een {dier} {die:dier} {naam2} heet.',
    [['Waar woont oma?', 'stad', 'Oma woont in {X}.'], ['Wat bakken ze samen?', 'eten', 'Ze bakken {X}.'], ['Hoe heet het dier van oma?', 'naam2', 'Het dier van oma heet {X}.']],
    ['na school naar oma', 'Samen bakken ze', 'Oma heeft'], undefined, undefined, { dom: { eten: ['pannenkoeken', 'wafels', 'koekjes', 'een taart', 'brood'] } }),
  S('fietstocht', '{naam} maakt een fietstocht met de klas. Ze fietsen {n} kilometer naar {plaats}. Onderweg zien ze een {dier}. Iedereen draagt een fluohesje.',
    [['Waar fietsen ze naartoe?', 'plaats', 'Ze fietsen naar {X}.'], ['Welk dier zien ze onderweg?', 'dier', 'Onderweg zien ze een {X}.']],
    ['fietstocht', 'Onderweg', 'fluohesje'], ['Hoeveel kilometer fietsen ze?', 'n'], undefined, { dom: { plaats: P_FIETS, dier: D_BUITEN } }),
  S('toneel', 'De klas speelt toneel. {naam} is de koning en {naam2} is de draak. De mantel van de koning is {kleur}. Er komen {n} ouders kijken.',
    [['Wie is de koning?', 'naam', '{X} is de koning.'], ['Wie is de draak?', 'naam2', '{X} is de draak.'], ['Welke kleur heeft de mantel van de koning?', 'kleur', 'De mantel is {X}.']],
    ['speelt toneel', 'De mantel', 'ouders kijken'], ['Hoeveel ouders komen er kijken?', 'n']),
  S('ziek', '{naam} is ziek en blijft thuis. {naam2} brengt het huiswerk. {naam} krijgt soep en kijkt naar een film over een {dier}. Op {dag} gaat {naam} weer naar school.',
    [['Wie brengt het huiswerk?', 'naam2', '{X} brengt het huiswerk.'], ['Over welk dier gaat de film?', 'dier', 'De film gaat over een {X}.'], ['Wanneer gaat {naam} weer naar school?', 'dag', '{naam} gaat op {X} weer naar school.']],
    ['blijft thuis', 'brengt het huiswerk', 'weer naar school']),
  S('zee', 'In de vakantie gaat {naam} naar zee in Oostende. {naam} bouwt een zandkasteel met {n} torens. Het emmertje van {naam} is {kleur}. {naam} zoekt ook schelpen.',
    [['Welke kleur heeft het emmertje?', 'kleur', 'Het emmertje is {X}.']],
    ['naar zee', 'zandkasteel', 'schelpen'], ['Hoeveel torens heeft het zandkasteel?', 'n']),
  S('voetbal', 'Op {dag} speelt de ploeg van {naam} een match. Ze winnen met {n} tegen {m}. {naam2} scoort het mooiste doelpunt. Daarna drinken ze limonade.',
    [['Wanneer speelt de ploeg een match?', 'dag', 'De match is op {X}.'], ['Wie scoort het mooiste doelpunt?', 'naam2', '{X} scoort het mooiste doelpunt.']],
    ['een match', 'het mooiste doelpunt', 'drinken ze limonade'], ['Hoeveel doelpunten maakt de ploeg van {naam}?', 'n'], ['Hoeveel doelpunten zijn er samen gemaakt?', '{n}+{m}']),
  S('dierenarts', '{De:dier} van {naam} eet niet meer. Ze gaan naar de dierenarts in {stad}. De dierenarts heet {naam2}. Na {n} dagen eet {de:dier} weer.',
    [['Welk dier is er niet goed?', 'dier', '{De:X} eet niet meer.'], ['Waar is de dierenarts?', 'stad', 'De dierenarts is in {X}.'], ['Hoe heet de dierenarts?', 'naam2', 'De dierenarts heet {X}.']],
    ['eet niet meer', 'naar de dierenarts', 'Na {n} dagen'], ['Na hoeveel dagen eet het dier weer?', 'n']),
  S('kleren', 'De trui van {naam} is {kleur}. Het is koud buiten. {naam} neemt ook een muts en twee handschoenen mee. Dan gaat {naam} naar {plaats}.',
    [['Welke kleur heeft de trui?', 'kleur', 'De trui is {X}.'], ['Waar gaat {naam} naartoe?', 'plaats', '{naam} gaat naar {X}.']],
    ['Het is koud', 'neemt ook een muts', 'Dan gaat'], undefined, undefined, { dom: { plaats: P_KOUD } }),
  S('tekenen', '{naam} tekent een {dier}. Het dier op de tekening is helemaal {kleur}. {naam2} vindt de tekening grappig. Juf hangt de tekening op in de klas. Er hangen nu {n} tekeningen.',
    [['Welk dier tekent {naam}?', 'dier', '{naam} tekent een {X}.'], ['Wie vindt de tekening grappig?', 'naam2', '{X} vindt de tekening grappig.'], ['Welke kleur heeft het dier op de tekening?', 'kleur', 'Het dier op de tekening is {X}.']],
    ['tekent', 'grappig', 'hangt de tekening op'], ['Hoeveel tekeningen hangen er nu?', 'n']),
  S('trein', '{naam} neemt de trein naar {stad}. De trein vertrekt om {n} uur. In de trein leest {naam} een strip. In {stad} wacht {naam2} op het perron.',
    [['Naar welke stad gaat de trein?', 'stad', 'De trein gaat naar {X}.'], ['Wie wacht op het perron?', 'naam2', '{X} wacht op het perron.']],
    ['neemt de trein', 'leest', 'wacht'], ['Om hoe laat vertrekt de trein?', 'n']),
  S('sneeuw', 'Het sneeuwt! {naam} en {naam2} maken een sneeuwman. De sneeuwman krijgt een wortel als neus en een sjaal. De sjaal is {kleur}. Na {n} minuten zijn hun handen koud.',
    [['Met wie maakt {naam} een sneeuwman?', 'naam2', '{naam} maakt een sneeuwman met {X}.'], ['Welke kleur heeft de sjaal?', 'kleur', 'De sjaal is {X}.']],
    ['Het sneeuwt', 'als neus', 'handen koud'], ['Na hoeveel minuten zijn hun handen koud?', 'n']),
  S('kermis', 'Op de kermis rijdt {naam} {n} keer met de botsauto’s. {naam} wint een {ding} bij de eendjesvisserij. Daarna eten ze {eten}. Het was een fijne dag.',
    [['Wat wint {naam}?', 'ding', '{naam} wint een {X}.'], ['Wat eten ze daarna?', 'eten', 'Ze eten {X}.']],
    ['botsauto’s', 'eendjesvisserij', 'fijne dag'], ['Hoeveel keer rijdt {naam} met de botsauto’s?', 'n'], undefined, { dom: { eten: ['frietjes', 'wafels', 'smoutebollen', 'suikerspin', 'pannenkoeken'] } }),
  S('huisdier', '{naam} wil al lang een huisdier. Op {dag} komt er een {dier} in huis. Het dier krijgt de naam {naam2}. {naam} zorgt elke dag goed voor het dier.',
    [['Welk dier komt er in huis?', 'dier', 'Er komt een {X} in huis.'], ['Wanneer komt het dier?', 'dag', 'Het dier komt op {X}.'], ['Welke naam krijgt het dier?', 'naam2', 'Het dier heet {X}.']],
    ['wil al lang', 'komt er een', 'zorgt elke dag']),
  S('sportclub', 'Elke {dag} gaat {naam} naar de club. Daar doet {naam} aan {sport}. De trainer heet {naam2}. Na de training is {naam} moe maar blij.',
    [['Welke sport doet {naam}?', 'sport', '{naam} doet aan {X}.'], ['Op welke dag gaat {naam} naar de club?', 'dag', '{naam} gaat op {X} naar de club.'], ['Hoe heet de trainer?', 'naam2', 'De trainer heet {X}.']],
    ['naar de club', 'De trainer', 'moe maar blij']),
  S('schoolfeest', 'Op het schoolfeest verkoopt de klas van {naam} wafels. Ze verkopen er {n}. {naam2} staat aan de kassa. Met het geld kopen ze een {ding} voor de speelplaats.',
    [['Wie staat aan de kassa?', 'naam2', '{X} staat aan de kassa.'], ['Wat kopen ze met het geld?', 'ding', 'Ze kopen een {X}.']],
    ['verkoopt de klas', 'aan de kassa', 'Met het geld'], ['Hoeveel wafels verkopen ze?', 'n'], undefined, { dom: { ding: ['bal', 'springtouw', 'hoepel', 'basketbalring', 'tafeltennistafel'] }, nRange: [20, 60] }),
  S('boomhut', '{naam} en {naam2} bouwen een boomhut. Ze gebruiken {n} planken en veel spijkers. Ze verven de deur {kleur}. In de boomhut lezen ze stripboeken.',
    [['Met wie bouwt {naam} de boomhut?', 'naam2', '{naam} bouwt de boomhut met {X}.'], ['Welke kleur verven ze de deur?', 'kleur', 'Ze verven de deur {X}.']],
    ['bouwen een boomhut', 'Ze verven', 'lezen ze stripboeken'], ['Hoeveel planken gebruiken ze?', 'n']),
  S('logeren', '{naam} logeert bij {naam2} in {stad}. ’s Avonds eten ze {eten}. Ze slapen op een matras op de grond. De volgende ochtend spelen ze {in:plaats}.',
    [['Bij wie logeert {naam}?', 'naam2', '{naam} logeert bij {X}.'], ['In welke stad woont {naam2}?', 'stad', '{naam2} woont in {X}.'], ['Wat eten ze ’s avonds?', 'eten', 'Ze eten {X}.'], ['Waar spelen ze de volgende ochtend?', 'plaats', 'Ze spelen {in:X}.', '{in:X}']],
    ['logeert bij', 'matras op de grond', 'De volgende ochtend'], undefined, undefined, { dom: { plaats: P_SPELEN } }),
  S('zoo', 'De klas gaat naar de zoo. {naam} vindt {de:dier} het leukst. {naam2} wil vooral de olifanten zien. In de zoo wonen {n} olifanten.',
    [['Welk dier vindt {naam} het leukst?', 'dier', '{naam} vindt {de:X} het leukst.'], ['Wie wil vooral de olifanten zien?', 'naam2', '{X} wil de olifanten zien.']],
    ['naar de zoo', 'het leukst', 'In de zoo wonen'], ['Hoeveel olifanten wonen er in de zoo?', 'n'], undefined, { dom: { dier: D_ZOO } }),
  S('spaarpot', '{naam} heeft {n} euro in de spaarpot. Oma geeft er nog {m} euro bij. {naam} wil een {ding} kopen. De spaarpot is {kleur}.',
    [['Wat wil {naam} kopen?', 'ding', '{naam} wil een {X} kopen.'], ['Welke kleur heeft de spaarpot?', 'kleur', 'De spaarpot is {X}.']],
    ['in de spaarpot', 'Oma geeft', 'wil een'], ['Hoeveel euro zat er eerst in de spaarpot?', 'n'], ['Hoeveel euro heeft {naam} nu?', '{n}+{m}'])
];

const domFor = (st: Story, k: DomKey): readonly string[] => st.dom?.[k] ?? DOM[k];
function fillVals(r: Rand, st: Story): Vals {
  const [naam, naam2] = sample(r, DOM.naam, 2);
  const [lo, hi] = st.nRange ?? [4, 9];
  const n = int(r, lo, hi);
  const m = int(r, 2, Math.min(n - 1, 9));
  const v: Partial<Vals> = { naam, naam2, n: String(n), m: String(m) };
  for (const k of ['dier', 'kleur', 'dag', 'stad', 'fruit', 'eten', 'sport', 'plaats', 'ding', 'instr'] as const) v[k] = pick(r, domFor(st, k));
  return v as Vals;
}
/** Vul {slot}, {de:slot}, {De:slot}, {die:slot} en {in:slot} in. */
const fillT = (t: string, v: Vals) => t.replace(/\{(?:(\w+):)?(\w+)\}/g, (x, kind: string | undefined, k: string) => (v[k as Slot] === undefined ? x : form(kind, v[k as Slot])));
/** Vul {X} (en {de:X} …) in met een waarde. */
const fillX = (t: string, val: string) => t.replace(/\{(?:(\w+):)?X\}/g, (_x, kind: string | undefined) => form(kind, val));
const domOf = (st: Story, s: Slot): readonly string[] => (s === 'naam2' ? DOM.naam : s === 'n' || s === 'm' ? ['2', '3', '4', '5', '6', '7', '8', '9'] : domFor(st, s));
const H_LEES = 'Lees de tekst nog eens. Zoek het stukje waar het antwoord staat.';

function storyT(st: Story): Template {
  return T(st.id, (r: Rand, L: Level): Draft => {
    const v = fillVals(r, st);
    const text = fillT(st.t, v);
    const used = new Set(Object.values(v));
    const kinds = ['lit', 'lit', 'waar', 'volg', ...(st.num ? ['num'] : []), ...(st.sum ? ['sum'] : [])];
    const kind = pick(r, kinds);
    const x = (explain: string) => ({ hint: H_LEES, explain, visual: text });
    if (kind === 'volg') {
      const ev = st.ev.map((e) => fillT(e, v));
      return { q: ord(r, 'Wat gebeurt eerst? Leg de stukjes in de volgorde van de tekst.', ev, x(`Juiste volgorde: ${ev.join(' → ')}.`)), check: ref('volg') };
    }
    if (kind === 'num' && st.num) {
      const val = v[st.num[1]];
      return { q: inp(fillT(st.num[0], v), val, x(`In de tekst staat ${val}.`)), check: check(val) };
    }
    if (kind === 'sum' && st.sum) {
      const expr = fillT(st.sum[1], v);
      const val = expr.includes('+') ? Number(v.n) + Number(v.m) : Number(v.n) - Number(v.m);
      return { q: inp(fillT(st.sum[0], v), val, x(`${expr.replace('+', ' + ').replace('-', ' − ')} = ${val}.`)), check: check(expr) };
    }
    const [qq, slot, say, optForm = '{X}'] = pick(r, st.q);
    const ans = v[slot];
    const pool = domOf(st, slot).filter((d) => !used.has(d) && !text.toLowerCase().includes(d.toLowerCase()));
    const sayFor = (val: string) => fillX(fillT(say, v), val);
    if (kind === 'waar') {
      const ok = r() < 0.5;
      const val = ok ? ans : pick(r, pool);
      return { q: yesNo(`Klopt het? ${sayFor(val)}`, ok, x(sayFor(ans))), check: ref(`litja:${val}`) };
    }
    return { q: choose(r, L, fillT(qq, v), fillX(optForm, ans), shuffle(r, pool).map((d) => fillX(optForm, d)), x(sayFor(ans))), check: ref('lit') };
  });
}

export const BEGRIJPEND: Topic = {
  id: 'nl-begrijpend-lezen', subject: 'nederlands', title: 'Begrijpend lezen', goal: 'bank-nl-begrijpend-lezen', grades: [2, 4], periods: [1, 3], needsReview: true,
  intro: 'Lees de korte tekst goed. Daarna beantwoord je een vraag. Je mag de tekst altijd opnieuw lezen.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'ook volgorde en rekenen met de tekst', 5: 'alle vraagsoorten' },
  templates: STORIES.map(storyT)
};

// ───────────────────────── Technisch lezen ─────────────────────────
/** Rijmfamilies: woorden met dezelfde klinker en eindklank. */
export const RHYMES: string[][] = [
  ['maan', 'baan', 'haan', 'kraan', 'zwaan', 'laan'], ['boek', 'koek', 'hoek', 'doek'], ['huis', 'muis', 'luis', 'kruis'], ['kat', 'mat', 'rat', 'nat', 'vat'],
  ['kip', 'wip', 'schip', 'lip'], ['sok', 'rok', 'klok', 'blok', 'hok', 'stok'], ['ring', 'ding', 'kring', 'zing'], ['beer', 'peer', 'veer', 'meer', 'keer'],
  ['boom', 'room', 'stoom', 'zoom'], ['hand', 'zand', 'band', 'mand', 'rand', 'tand', 'land'], ['aap', 'schaap', 'raap'], ['voet', 'groet', 'roet', 'snoet'],
  ['buik', 'struik', 'duik', 'kruik'], ['lijn', 'pijn', 'fijn', 'mijn', 'schijn'], ['bol', 'mol', 'tol', 'hol', 'rol'], ['fles', 'les', 'mes', 'zes'],
  ['doos', 'roos', 'boos'], ['neus', 'reus', 'keus'], ['pet', 'net', 'zet', 'vet'], ['bus', 'kus', 'mus', 'zus'],
  ['dak', 'zak', 'tak', 'vak', 'lak'], ['vis', 'mis', 'fris'], ['pen', 'ren', 'hen', 'ben'], ['zon', 'ton', 'bon', 'kon']
];
const rime = (w: string) => (w.match(/[aeiouy]+[^aeiouy]*$/) ?? [''])[0];
const onsetOf = (w: string) => (w.match(/^[^aeiouy]*/) ?? [''])[0];
const ALL_RHYME = RHYMES.flat();

const TL_FORMS: Form<string[]>[] = [
  { id: 'hoor', make: (r, fam, _p, L) => { const w = pick(r, fam); return { q: choose(r, L, 'Luister. Welk woord hoor je?', w, shuffle(r, fam), { hint: 'Kijk goed naar de eerste letters.', explain: `Je hoorde ${w}.`, speak: w, visual: '🔊' }), check: ref('speak') }; } },
  { id: 'rijm', make: (r, fam, pool, L) => { const [w, a] = sample(r, fam, 2); const ds = shuffle(r, pool.filter((f) => rime(f[0]) !== rime(w)).flat()); return { q: choose(r, L, `Welk woord rijmt op ${w}?`, a, ds, { hint: 'Rijmen: het einde klinkt hetzelfde.', explain: `${w} en ${a} rijmen: -${rime(w)}.` }), check: ref(`rijm:${w}`) }; } },
  { id: 'nietrijm', make: (r, fam, pool, L) => { const good = sample(r, fam, Math.min(fam.length, Math.max(2, nOpts(L) - 1))); const bad = pick(r, pool.filter((f) => rime(f[0]) !== rime(fam[0])).flat()); const opts = shuffle(r, [bad, ...good]); return { q: fixed(`Welk woord rijmt NIET?  ${opts.join(' · ')}`, bad, opts, { hint: 'Zeg de woorden hardop. Luister naar het einde.', explain: `${good.join(', ')} rijmen. ${bad} niet.` }), check: ref('nietrijm') }; } },
  { id: 'begin', make: (r, fam, pool, L) => { const flat = pool.flat().filter((w) => onsetOf(w) !== ''); const cands = flat.filter((w) => flat.some((o) => o !== w && onsetOf(o) === onsetOf(w))); const w = cands.find((c) => fam.includes(c)) ?? pick(r, cands); const a = pick(r, cands.filter((o) => o !== w && onsetOf(o) === onsetOf(w))); const ds = shuffle(r, flat.filter((o) => o[0] !== w[0])); return { q: choose(r, L, `Welk woord begint met dezelfde klank als ${w}?`, a, ds, { hint: 'Luister naar het begin van het woord.', explain: `${w} en ${a} beginnen met ${onsetOf(w)}.` }), check: ref(`begin:${w}`) }; } },
  { id: 'langst', make: (r, fam, pool, L) => { for (let i = 0; i < 20; i++) { const opts = sample(r, [...new Set([...fam, ...pool.flat()])], nOpts(L)); const mx = Math.max(...opts.map((o) => o.length)); if (opts.filter((o) => o.length === mx).length === 1) { const a = opts.find((o) => o.length === mx)!; return { q: fixed('Welk woord is het langst? Tel de letters.', a, opts, { hint: 'Tel de letters van elk woord.', explain: `${a} heeft ${a.length} letters.` }), check: ref('maxlen') }; } } const a = 'schaap'; const o2 = shuffle(r, ['schaap', 'kat']); return { q: fixed('Welk woord is het langst? Tel de letters.', a, o2, { hint: 'Tel de letters van elk woord.', explain: `${a} heeft ${a.length} letters.` }), check: ref('maxlen') }; } },
  { id: 'letters', make: (r, fam) => { const w = pick(r, fam.filter((x) => !x.includes('ij')).length ? fam.filter((x) => !x.includes('ij')) : ['maan']); return { q: inp(`Hoeveel letters heeft het woord ${w}?`, Array.from(w).length, { hint: 'Wijs elke letter aan en tel.', explain: `${w.split('').join('-')}: ${w.length} letters.` }), check: ref(`len:${w}`) }; } },
  { id: 'abc', make: (r, fam, pool) => { const ws = sample(r, [...new Set([...fam, ...pool.flat()])], 4); const sorted = [...ws].sort((a, b) => a.localeCompare(b, 'nl')); return { q: ord(r, 'Zet de woorden in de volgorde van het alfabet.', sorted, { hint: 'Kijk naar de eerste letter. Is die gelijk? Kijk dan naar de tweede.', explain: sorted.join(', ') }), check: ref('alfa') }; } },
  { id: 'wissel', make: (r, fam0, pool, L) => { const fams = [fam0, ...pool].filter((f) => f.filter((w) => onsetOf(w).length === 1).length >= 2); const fam = fams.includes(fam0) ? fam0 : pick(r, fams); const singles = fam.filter((w) => onsetOf(w).length === 1); const [w, t] = sample(r, singles, 2); const l = onsetOf(t); const ds = shuffle(r, [...fam.filter((x) => x !== t && x !== w), ...pool.flat().filter((x) => !fam.includes(x))]); return { q: choose(r, L, `Verander de ${onsetOf(w)} van ${w} in een ${l}. Welk woord lees je?`, t, ds, { hint: 'Vervang alleen de eerste letter.', explain: `${w} → ${t}.` }), check: ref(`wissel:${w}|${l}`) }; } }
];
const deal = <E,>(ids: string[], list: readonly E[]): Group<E>[] => ids.map((id, i) => ({ id, items: list.filter((_, k) => k % ids.length === i) }));

export const TECHNISCH: Topic = {
  id: 'nl-technisch-lezen', subject: 'nederlands', title: 'Technisch lezen', goal: 'bank-nl-technisch-lezen', grades: [2, 3], periods: [1, 3], needsReview: true,
  intro: 'Woorden vlot en juist lezen: luisteren, rijmen, letters tellen en woorden die op elkaar lijken.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'meer woorden', 5: 'alle woorden' },
  templates: grid(deal(['a', 'b', 'c', 'd'], RHYMES), TL_FORMS)
};

// ───────────────────────── Dictee ─────────────────────────
export interface DW { w: string; f: string; e: string }
const dw = (w: string, f: string, e: string): DW => ({ w, f, e });
const EXTRA_DICTEE: Group<DW>[] = [
  { id: 'sch', items: [dw('school', 'sgool', '🏫'), dw('schoen', 'sgoen', '👟'), dw('schaap', 'sgaap', '🐑'), dw('schip', 'sgip', '🚢'), dw('schaar', 'sgaar', '✂️'), dw('schrift', 'sgrift', '📓'), dw('schommel', 'sgommel', '🛝'), dw('schelp', 'sgelp', '🐚'), dw('schaduw', 'sgaduw', '🌳'), dw('schilder', 'sgilder', '🎨')] },
  { id: 'ie', items: [dw('fiets', 'fits', '🚲'), dw('dier', 'dir', '🐾'), dw('brief', 'brif', '✉️'), dw('vlieg', 'vlig', '🪰'), dw('spiegel', 'spigel', '🪞'), dw('ziek', 'zik', '🤒'), dw('riem', 'rim', '🪢'), dw('vliegtuig', 'vligtuig', '✈️'), dw('knie', 'kni', '🦵'), dw('papier', 'papir', '📄')] },
  { id: 'eu-ui-oe', items: [dw('neus', 'nues', '👃'), dw('deur', 'duer', '🚪'), dw('muis', 'mois', '🐭'), dw('huis', 'hois', '🏠'), dw('boek', 'bouk', '📕'), dw('stoel', 'stoul', '🪑'), dw('kleur', 'kluer', '🎨'), dw('trui', 'troi', '🧶'), dw('duim', 'doim', '👍'), dw('fruit', 'froit', '🍇'), dw('reus', 'rues', '🧌')] }
];
export const DICTEE_GROUPS: Group<DW>[] = [...KLANK_DICTEE, ...EXTRA_DICTEE];
const H_DIC = 'Zeg het woord zacht na. Denk aan de regel en kijk of het woordbeeld klopt.';
const DIC_FORMS: Form<DW>[] = [
  { id: 'typ', make: (_r, x) => ({ q: inp('Luister en schrijf het woord.', x.w, { hint: H_DIC, explain: `Je schrijft: ${x.w}.`, speak: x.w, visual: '🔊' }, 'text'), check: ref('known') }) },
  { id: 'kies', make: (r, x) => ({ q: { kind: 'listen', prompt: 'Luister. Welk woord is juist geschreven?', answer: x.w, options: shuffle(r, [x.w, x.f]), hint: H_DIC, explain: `Je schrijft: ${x.w}.`, speak: x.w, visual: '🔊' }, check: ref('known') }) },
  { id: 'prent', make: (_r, x) => ({ q: inp(`Schrijf het woord bij de prent. Luister goed.`, x.w, { hint: H_DIC, explain: `Je schrijft: ${x.w}.`, speak: x.w, visual: x.e }, 'text'), check: ref('known') }) },
  { id: 'fout', make: (r, x, pool, L) => ({ q: choose(r, L, 'Welk woord is FOUT geschreven?', x.f, sample(r, pool.filter((p) => p.w !== x.w), nOpts(L) - 1).map((p) => p.w), { hint: H_DIC, explain: `${x.f} is fout. Je schrijft ${x.w}.` }), check: ref('unknown') }) },
  { id: 'abc', make: (r, x, pool) => { const ws = [...new Set([x.w, ...sample(r, pool, 4).map((p) => p.w)])].slice(0, 4); const sorted = [...ws].sort((a, b) => a.localeCompare(b, 'nl')); return { q: ord(r, 'Zet de dicteewoorden in de volgorde van het alfabet.', sorted, { hint: 'Kijk naar de eerste letter, dan naar de tweede.', explain: sorted.join(', ') }), check: ref('alfa') }; } },
  { id: 'verbeter', make: (_r, x) => ({ q: inp(`Dit woord is fout geschreven: ${x.f}. Schrijf het juist.`, x.w, { hint: H_DIC, explain: `Je schrijft: ${x.w}.`, visual: x.e }, 'text'), check: ref('known') }) }
];
export const DICTEE: Topic = {
  id: 'nl-dictee', subject: 'nederlands', title: 'Dictee-woorden', goal: 'bank-nl-dictee', grades: [2, 4], periods: [1, 3], needsReview: true,
  intro: 'Dictee: luister naar het woord, zeg het zacht na en schrijf het. Denk aan de regel die je kent.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'meer woorden', 5: 'alle woordlijsten' },
  templates: grid(DICTEE_GROUPS, DIC_FORMS)
};
export const DICTEE_WORDS: string[] = DICTEE_GROUPS.flatMap((g) => g.items.map((i) => i.w));
export const RHYME_WORDS: string[] = ALL_RHYME;
