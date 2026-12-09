// Handmatige woordenlijsten voor het atelier. Eigen selectie van gewone woorden
// die kinderen van 6–9 jaar in Vlaanderen kennen. Elke voorbeeldzin bevat het
// woord letterlijk (getest). Status: concept, te controleren door een
// leerkracht of logopedist (zie LITERACY.md).

export interface BankWord {
  w: string;
  /** Beeldsteun (emoji). */
  e: string;
  /** Korte voorbeeldzin met het woord. */
  s: string;
}

const W = (w: string, e: string, s: string): BankWord => ({ w, e, s });

/** Korte woorden met één korte klank (mkm). */
export const SHORT_WORDS: BankWord[] = [
  W('kat', '🐱', 'De kat ligt in de zon.'), W('bal', '⚽', 'Ik schop de bal.'), W('vis', '🐟', 'De vis zwemt in de kom.'),
  W('pot', '🍯', 'In de pot zit honing.'), W('bus', '🚌', 'We nemen de bus.'), W('pen', '🖊️', 'Ik schrijf met een pen.'),
  W('zon', '☀️', 'De zon schijnt.'), W('bed', '🛏️', 'Mijn bed is zacht.'), W('mes', '🔪', 'Snij voorzichtig met het mes.'),
  W('pop', '🪆', 'De pop heeft een rok.'), W('mug', '🦟', 'Er zoemt een mug.'), W('tak', '🌿', 'De vogel zit op een tak.'),
  W('kam', '🪮', 'Mijn kam ligt in de badkamer.'), W('pan', '🍳', 'Papa bakt een ei in de pan.'), W('ster', '⭐', 'Ik zie een ster.'),
  W('bos', '🌳', 'We wandelen in het bos.'), W('hut', '🛖', 'We bouwen een hut.'), W('kar', '🛒', 'De kar is vol.')
];

/** Woorden met een lange klank in twee letters (aa, ee, oo, uu). */
export const LONG_WORDS: BankWord[] = [
  W('maan', '🌙', 'De maan is rond.'), W('boom', '🌳', 'De boom is groot.'), W('been', '🦵', 'Mijn been doet geen pijn meer.'),
  W('vuur', '🔥', 'Het vuur is heet.'), W('roos', '🌹', 'Oma plant een roos.'), W('raam', '🪟', 'Ik kijk door het raam.'),
  W('boot', '⛵', 'De boot vaart op zee.'), W('haan', '🐓', 'De haan kraait vroeg.'), W('muur', '🧱', 'De muur is wit.'),
  W('kaas', '🧀', 'Ik eet een boterham met kaas.'), W('peer', '🍐', 'De peer is zoet.'), W('schaap', '🐑', 'Het schaap zegt bè.'),
  W('zeep', '🧼', 'Was je handen met zeep.'), W('haas', '🐇', 'De haas loopt snel.')
];

/** Woorden met een tweeklank of klankgroep (voor meervoud en verkleinwoord). */
export const OTHER_WORDS: BankWord[] = [
  W('huis', '🏠', 'Ons huis heeft een rode deur.'), W('boek', '📕', 'Ik lees een boek.'), W('stoel', '🪑', 'Ga op de stoel zitten.'),
  W('deur', '🚪', 'Doe de deur dicht.'), W('schoen', '👟', 'Mijn schoen is nat.'), W('muis', '🐭', 'De muis eet kaas.'),
  W('trein', '🚆', 'De trein rijdt snel.'), W('tuin', '🏡', 'In de tuin staat een boom.'), W('hond', '🐶', 'De hond blaft.'),
  W('bloem', '🌼', 'De bloem is geel.'), W('ring', '💍', 'Mama draagt een ring.'), W('tent', '⛺', 'We slapen in een tent.'),
  W('bank', '🛋️', 'We zitten op de bank.'), W('neus', '👃', 'Mijn neus is koud.'), W('duif', '🕊️', 'De duif zit op het dak.'),
  W('brief', '✉️', 'Ik schrijf een brief.'), W('arm', '💪', 'Mijn arm is sterk.')
];

/** Woorden van meer lettergrepen die op -el, -er, -em, -en of -je eindigen (meervoud -s). */
export const S_PLURAL_WORDS: BankWord[] = [
  W('tafel', '🍽️', 'De tafel is gedekt.'), W('vogel', '🐦', 'De vogel fluit.'), W('emmer', '🪣', 'De emmer is vol water.'),
  W('bezem', '🧹', 'Veeg de vloer met de bezem.'), W('kussen', '🛏️', 'Mijn kussen is zacht.'), W('meisje', '👧', 'Het meisje lacht.'),
  W('bakker', '🥖', 'De bakker bakt brood.'), W('appel', '🍎', 'Ik eet een appel.'), W('lepel', '🥄', 'Ik eet soep met een lepel.')
];

/** ei / ij (woorden waar het beeld of de zin de juiste schrijfwijze duidelijk maakt). */
export const EI_IJ: BankWord[] = [
  W('ijs', '🍦', 'In de zomer eet ik graag ijs.'), W('ei', '🥚', 'Ik eet een ei.'), W('trein', '🚆', 'De trein rijdt snel.'),
  W('pijl', '➡️', 'Volg de pijl.'), W('geit', '🐐', 'De geit eet gras.'), W('rijst', '🍚', 'We eten rijst.'),
  W('klein', '🐜', 'Een mier is klein.'), W('vijf', '🖐️', 'Ik heb vijf vingers aan mijn hand.'), W('tijger', '🐯', 'De tijger heeft strepen.'),
  W('plein', '🛝', 'Op het plein spelen kinderen.'), W('ijzer', '🧲', 'Een magneet trekt ijzer aan.'), W('reis', '🧳', 'We gaan op reis.'),
  W('zeilboot', '⛵', 'De zeilboot vaart op het meer.'), W('spijker', '🔨', 'Papa slaat een spijker in de muur.'), W('eiland', '🏝️', 'Het eiland ligt in de zee.'),
  W('schrijven', '✍️', 'Ik leer schrijven.'), W('weide', '🐄', 'De koeien staan in de weide.'), W('rijden', '🚗', 'We rijden naar oma.')
];

/** au / ou (en auw / ouw). */
export const AU_OU: BankWord[] = [
  W('koud', '🥶', 'In de winter is het koud.'), W('saus', '🥫', 'Wil je saus op je frietjes?'), W('goud', '🪙', 'De ring is van goud.'),
  W('hout', '🪵', 'De tafel is van hout.'), W('pauw', '🦚', 'De pauw heeft mooie veren.'), W('blauw', '🔵', 'De lucht is blauw.'),
  W('touw', '🪢', 'We springen over het touw.'), W('auto', '🚗', 'De auto staat in de garage.'), W('zout', '🧂', 'Doe een beetje zout in de soep.'),
  W('vrouw', '👩', 'De vrouw draagt een hoed.'), W('kauwgom', '🫧', 'Kauwgom hoort in de vuilbak.'), W('oud', '👴', 'Mijn opa is oud.'),
  W('flauw', '😴', 'Die grap is flauw.'), W('mouw', '👕', 'Mijn mouw is nat.'), W('kous', '🧦', 'Ik trek een kous aan.'),
  W('klauw', '🐾', 'De kat heeft een scherpe klauw.')
];

/** eu / ui / oe. */
export const EU_UI_OE: BankWord[] = [
  W('deur', '🚪', 'Doe de deur dicht.'), W('huis', '🏠', 'Ons huis is warm.'), W('boek', '📕', 'Ik lees een boek.'),
  W('neus', '👃', 'Mijn neus is koud.'), W('muis', '🐭', 'De muis eet kaas.'), W('koe', '🐄', 'De koe geeft melk.'),
  W('reus', '🧌', 'De reus is heel groot.'), W('duim', '👍', 'Steek je duim op.'), W('schoen', '👟', 'Mijn schoen is nat.'),
  W('kleur', '🎨', 'Welke kleur heeft jouw fiets?'), W('fluit', '🪈', 'Ik speel op een fluit.'), W('bloem', '🌼', 'De bloem is geel.'),
  W('keuken', '🍳', 'Mama kookt in de keuken.'), W('ui', '🧅', 'Een ui maakt mijn ogen nat.'), W('hoed', '🎩', 'De goochelaar draagt een hoed.'),
  W('sleutel', '🔑', 'De sleutel past in het slot.'), W('buik', '🫃', 'Mijn buik is vol.'), W('stoel', '🪑', 'Ga op de stoel zitten.')
];

/** b / d (spiegelletters). */
export const B_D: BankWord[] = [
  W('bal', '⚽', 'Ik schop de bal.'), W('dak', '🏠', 'De kat zit op het dak.'), W('boom', '🌳', 'De boom is groot.'),
  W('deur', '🚪', 'Doe de deur dicht.'), W('bed', '🛏️', 'Mijn bed is zacht.'), W('das', '🧣', 'Ik draag een das.'),
  W('boek', '📕', 'Ik lees een boek.'), W('duif', '🕊️', 'De duif zit op het dak.'), W('banaan', '🍌', 'De banaan is geel.'),
  W('doos', '📦', 'De doos is leeg.'), W('bloem', '🌼', 'De bloem is geel.'), W('hond', '🐶', 'De hond blaft.'),
  W('brood', '🍞', 'De bakker bakt brood.'), W('draak', '🐉', 'De draak spuwt vuur.'), W('bad', '🛁', 'Ik zit in bad.'),
  W('kabouter', '🧙', 'De kabouter woont in het bos.'), W('ladder', '🪜', 'Papa klimt op de ladder.'), W('robot', '🤖', 'De robot kan praten.')
];

/** Woorden voor lettergrepen (1 tot 4 lettergrepen); `syl` is nagekeken. */
export const SYLLABLE_WORDS: { w: string; e: string; syl: string[] }[] = [
  { w: 'kat', e: '🐱', syl: ['kat'] }, { w: 'boom', e: '🌳', syl: ['boom'] }, { w: 'huis', e: '🏠', syl: ['huis'] }, { w: 'fiets', e: '🚲', syl: ['fiets'] },
  { w: 'tafel', e: '🍽️', syl: ['ta', 'fel'] }, { w: 'vogel', e: '🐦', syl: ['vo', 'gel'] }, { w: 'appel', e: '🍎', syl: ['ap', 'pel'] }, { w: 'konijn', e: '🐰', syl: ['ko', 'nijn'] },
  { w: 'bakker', e: '🥖', syl: ['bak', 'ker'] }, { w: 'winter', e: '⛄', syl: ['win', 'ter'] }, { w: 'zomer', e: '🏖️', syl: ['zo', 'mer'] }, { w: 'lepel', e: '🥄', syl: ['le', 'pel'] },
  { w: 'banaan', e: '🍌', syl: ['ba', 'naan'] }, { w: 'tomaat', e: '🍅', syl: ['to', 'maat'] }, { w: 'raket', e: '🚀', syl: ['ra', 'ket'] }, { w: 'sleutel', e: '🔑', syl: ['sleu', 'tel'] },
  { w: 'olifant', e: '🐘', syl: ['o', 'li', 'fant'] }, { w: 'boterham', e: '🥪', syl: ['bo', 'ter', 'ham'] }, { w: 'kabouter', e: '🧙', syl: ['ka', 'bou', 'ter'] }, { w: 'tekening', e: '🖍️', syl: ['te', 'ke', 'ning'] },
  { w: 'paraplu', e: '☂️', syl: ['pa', 'ra', 'plu'] }, { w: 'pinguïn', e: '🐧', syl: ['pin', 'gu', 'ïn'] }, { w: 'giraf', e: '🦒', syl: ['gi', 'raf'] }, { w: 'kikker', e: '🐸', syl: ['kik', 'ker'] },
  { w: 'dinosaurus', e: '🦕', syl: ['di', 'no', 'sau', 'rus'] }, { w: 'televisie', e: '📺', syl: ['te', 'le', 'vi', 'sie'] }, { w: 'helikopter', e: '🚁', syl: ['he', 'li', 'kop', 'ter'] }, { w: 'watermeloen', e: '🍉', syl: ['wa', 'ter', 'me', 'loen'] },
  { w: 'chocolade', e: '🍫', syl: ['cho', 'co', 'la', 'de'] }, { w: 'krokodil', e: '🐊', syl: ['kro', 'ko', 'dil'] }
];

/** Moeilijke woorden per niveau, met een berekende foute schrijfwijze. */
export const HARD_WORDS: { level: 1 | 2 | 3 | 4 | 5; group: string; rule: string; from: string; to: string; words: BankWord[] }[] = [
  { level: 1, group: 'ng / nk', rule: 'Je hoort ng en schrijft ng. Hoor je nk, dan schrijf je nk.', from: 'ng', to: 'nk', words: [W('ring', '💍', 'Mama draagt een ring.'), W('slang', '🐍', 'De slang sist.'), W('koning', '🤴', 'De koning draagt een kroon.'), W('vinger', '☝️', 'Ik wijs met mijn vinger.')] },
  { level: 2, group: 'sch', rule: 'Vooraan schrijf je sch: s-ch.', from: 'sch', to: 'sg', words: [W('school', '🏫', 'Ik ga graag naar school.'), W('schip', '🚢', 'Het schip vaart op zee.'), W('schaap', '🐑', 'Het schaap zegt bè.'), W('schoen', '👟', 'Mijn schoen is nat.')] },
  { level: 3, group: 'cht', rule: 'Na een korte klank hoor je cht: nacht, licht.', from: 'cht', to: 'gt', words: [W('nacht', '🌃', 'In de nacht slaap ik.'), W('licht', '💡', 'Doe het licht aan.'), W('lucht', '☁️', 'De lucht is blauw.'), W('acht', '8️⃣', 'Ik ben acht jaar.')] },
  { level: 4, group: 'eeuw / ieuw / uw', rule: 'Achter ee, ie en u schrijf je een w: meeuw, nieuw, duw.', from: 'uw', to: 'u', words: [W('meeuw', '🐦', 'De meeuw vliegt boven de zee.'), W('nieuw', '✨', 'Ik heb een nieuw boek.'), W('sneeuw', '❄️', 'De sneeuw is wit.'), W('leeuw', '🦁', 'De leeuw brult.')] },
  { level: 5, group: 'aai / ooi / oei', rule: 'Aan het einde schrijf je aai, ooi of oei, met een i.', from: 'i', to: 'j', words: [W('haai', '🦈', 'De haai zwemt in de zee.'), W('mooi', '🌈', 'De regenboog is mooi.'), W('kraai', '🐦‍⬛', 'De kraai is zwart.'), W('prooi', '🦅', 'De arend zoekt een prooi.')] }
];

/** Woorden voor technisch lezen (wisselrijen: één ding verandert per woord). */
export const READING_ROWS: { level: 1 | 2 | 3 | 4 | 5; title: string; rows: string[][] }[] = [
  { level: 1, title: 'Korte woorden', rows: [['kat', 'mat', 'zat', 'pat'], ['vis', 'mis', 'pis', 'lis'].slice(0, 2).concat(['bus', 'mus']), ['pen', 'ben', 'ken', 'ren']] },
  { level: 2, title: 'Lange klanken', rows: [['maan', 'baan', 'haan', 'laan'], ['boom', 'room', 'zoom', 'doom'].slice(0, 3), ['vuur', 'muur', 'zuur', 'duur']] },
  { level: 3, title: 'Klankgroepen', rows: [['boek', 'koek', 'hoek', 'zoek'], ['huis', 'muis', 'luis', 'thuis'], ['deur', 'geur', 'kleur', 'zeur']] },
  { level: 4, title: 'Medeklinkers samen', rows: [['straat', 'struik', 'strook', 'streep'], ['bloem', 'blauw', 'blad', 'blok'], ['spring', 'sprong', 'spreek', 'sprei']] },
  { level: 5, title: 'Langere woorden', rows: [['tafel', 'lepel', 'vogel', 'zomer'], ['bakker', 'kikker', 'emmer', 'ladder'], ['olifant', 'boterham', 'kabouter', 'krokodil']] }
];

/** Zinnen voor zinsbouw (woordkaartjes). Hoofdletter vooraan en punt achteraan maken de volgorde eenduidig. */
export const SENTENCES: { level: 1 | 2 | 3 | 4 | 5; s: string }[] = [
  { level: 1, s: 'De kat slaapt.' }, { level: 1, s: 'Ik lees graag.' }, { level: 1, s: 'De zon schijnt.' }, { level: 1, s: 'Papa kookt soep.' },
  { level: 2, s: 'De hond speelt met de bal.' }, { level: 2, s: 'Ik eet een appel.' }, { level: 2, s: 'Oma drinkt een tas thee.' }, { level: 2, s: 'De vogel zit op een tak.' },
  { level: 3, s: 'Na school speel ik in de tuin.' }, { level: 3, s: 'Mijn zus fietst naar de bakker.' }, { level: 3, s: 'De juf leest een mooi verhaal voor.' }, { level: 3, s: 'In de winter valt er sneeuw.' },
  { level: 4, s: 'Waar heb jij je nieuwe jas gekocht?' }, { level: 4, s: 'Wij bouwen een hut van takken in het bos.' }, { level: 4, s: 'De meester vraagt wie er wil helpen.' }, { level: 4, s: 'Morgen gaan we met de trein naar zee.' },
  { level: 5, s: 'Omdat het regent, nemen we een paraplu mee.' }, { level: 5, s: 'Als het regent, springt de kikker in de plas.' }, { level: 5, s: 'Als ik groot ben, wil ik dieren verzorgen.' }, { level: 5, s: 'Na het eten poetsen we onze tanden.' }
];

/** Woordenschat: betekenis, synoniem of tegenstelling. Twee afleiders die zeker fout zijn. */
export const VOCAB: { level: 1 | 2 | 3 | 4 | 5; word: string; e: string; q: string; answer: string; wrong: [string, string] }[] = [
  { level: 1, word: 'kraan', e: '🚰', q: 'Wat is een kraan?', answer: 'daar komt water uit', wrong: ['een soort fruit', 'een dier in het bos'] },
  { level: 1, word: 'boterham', e: '🥪', q: 'Wat is een boterham?', answer: 'een sneetje brood', wrong: ['een soort schoen', 'een speeltuig'] },
  { level: 1, word: 'jas', e: '🧥', q: 'Wat is een jas?', answer: 'die trek je aan als het koud is', wrong: ['daar eet je soep mee', 'daar slaap je in'] },
  { level: 1, word: 'juf', e: '👩‍🏫', q: 'Wie is de juf?', answer: 'een leerkracht op school', wrong: ['een dier op de boerderij', 'een soort taart'] },
  { level: 2, word: 'groot', e: '🐘', q: 'Wat is het tegenovergestelde van groot?', answer: 'klein', wrong: ['lang', 'zwaar'] },
  { level: 2, word: 'warm', e: '☀️', q: 'Wat is het tegenovergestelde van warm?', answer: 'koud', wrong: ['heet', 'zonnig'] },
  { level: 2, word: 'blij', e: '😊', q: 'Welk woord betekent ongeveer hetzelfde als blij?', answer: 'vrolijk', wrong: ['boos', 'moe'] },
  { level: 2, word: 'snel', e: '🐆', q: 'Welk woord betekent ongeveer hetzelfde als snel?', answer: 'vlug', wrong: ['traag', 'stil'] },
  { level: 3, word: 'brandweer', e: '🚒', q: 'Wat doet de brandweer?', answer: 'een brand blussen', wrong: ['brood bakken', 'brieven brengen'] },
  { level: 3, word: 'bibliotheek', e: '📚', q: 'Wat doe je in de bibliotheek?', answer: 'boeken lenen', wrong: ['zwemmen', 'groenten kopen'] },
  { level: 3, word: 'fluisteren', e: '🤫', q: 'Wat is fluisteren?', answer: 'heel zacht praten', wrong: ['heel hard roepen', 'snel lopen'] },
  { level: 3, word: 'nat', e: '💧', q: 'Wat is het tegenovergestelde van nat?', answer: 'droog', wrong: ['koud', 'vuil'] },
  { level: 4, word: 'nieuwsgierig', e: '🔍', q: 'Wat betekent nieuwsgierig?', answer: 'graag iets willen weten', wrong: ['heel veel honger hebben', 'snel moe zijn'] },
  { level: 4, word: 'verlegen', e: '🙈', q: 'Wat betekent verlegen?', answer: 'een beetje bang om iets te zeggen', wrong: ['heel sterk', 'heel luid'] },
  { level: 4, word: 'oogst', e: '🌾', q: 'Wat is de oogst?', answer: 'wat de boer van het veld haalt', wrong: ['een soort vogel', 'een feest op school'] },
  { level: 4, word: 'beginnen', e: '🏁', q: 'Wat is het tegenovergestelde van beginnen?', answer: 'stoppen', wrong: ['starten', 'lopen'] },
  { level: 5, word: 'geduld', e: '⏳', q: 'Wat betekent geduld hebben?', answer: 'rustig kunnen wachten', wrong: ['heel snel boos worden', 'altijd winnen'] },
  { level: 5, word: 'eerlijk', e: '🤝', q: 'Wat betekent eerlijk?', answer: 'de waarheid zeggen', wrong: ['heel vroeg opstaan', 'veel geld hebben'] },
  { level: 5, word: 'verzamelen', e: '🗂️', q: 'Wat betekent verzamelen?', answer: 'dingen bij elkaar brengen', wrong: ['dingen weggooien', 'dingen kapotmaken'] },
  { level: 5, word: 'moedig', e: '🦸', q: 'Welk woord betekent ongeveer hetzelfde als moedig?', answer: 'dapper', wrong: ['bang', 'lui'] }
];

/** -ig / -lijk. */
export const IG_LIJK: BankWord[] = [
  W('gelukkig', '😊', 'Ik ben gelukkig.'), W('prettig', '🙂', 'Het is een prettig weekend.'), W('gezellig', '🫖', 'Het is gezellig bij oma.'),
  W('grappig', '🤡', 'De clown is grappig.'), W('zonnig', '☀️', 'Het is zonnig weer.'), W('lastig', '🧩', 'Die puzzel is lastig.'),
  W('vrolijk', '😄', 'De vogel zingt vrolijk.'), W('moeilijk', '🧗', 'Die som is moeilijk.'), W('eerlijk', '🤝', 'We delen eerlijk.'),
  W('heerlijk', '😋', 'De taart is heerlijk.'), W('gevaarlijk', '⚠️', 'De straat oversteken kan gevaarlijk zijn.'), W('vriendelijk', '👋', 'De buurvrouw is vriendelijk.')
];

/** Werkwoorden voor d/t (enkel vanaf het 4de leerjaar). */
export const DT_VERBS: { inf: string; sentence: string }[] = [
  { inf: 'vinden', sentence: '___ een schelp op het strand.' }, { inf: 'rijden', sentence: '___ met de fiets naar school.' },
  { inf: 'worden', sentence: '___ morgen negen jaar.' }, { inf: 'houden', sentence: '___ van pannenkoeken.' },
  { inf: 'antwoorden', sentence: '___ op de vraag van de juf.' }, { inf: 'branden', sentence: '___ een kaarsje aan.' },
  { inf: 'zitten', sentence: '___ op de bank.' }, { inf: 'praten', sentence: '___ met de buurman.' },
  { inf: 'lopen', sentence: '___ naar de bakker.' }, { inf: 'lezen', sentence: '___ een strip.' }
];
