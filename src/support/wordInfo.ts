// Kleine lokale woordenlijst voor aantikbare woorden: korte uitleg in eenvoudig
// Vlaams en een emoji als prent. Zelf geschreven, geen externe bron, geen AI.
// Onbekend woord → de app spreekt het uit en toont de lettergrepen.

export interface WordInfo { uitleg: string; emoji: string }

const WORDS: Record<string, WordInfo> = {
  boterham: { uitleg: 'Een snee brood, vaak met beleg erop.', emoji: '🥪' },
  brooddoos: { uitleg: 'Een doos waarin je je boterhammen meeneemt.', emoji: '🍱' },
  boekentas: { uitleg: 'De tas waarmee je je boeken naar school draagt.', emoji: '🎒' },
  juf: { uitleg: 'Een leerkracht die een vrouw is.', emoji: '👩‍🏫' },
  meester: { uitleg: 'Een leerkracht die een man is.', emoji: '👨‍🏫' },
  speelplaats: { uitleg: 'De plek op school waar je speelt tijdens de speeltijd.', emoji: '🛝' },
  speeltijd: { uitleg: 'De pauze op school om te spelen.', emoji: '⚽' },
  leerjaar: { uitleg: 'De klas waarin je zit, bijvoorbeeld het derde leerjaar.', emoji: '🏫' },
  rekenen: { uitleg: 'Werken met getallen: optellen, aftrekken en meer.', emoji: '➕' },
  getal: { uitleg: 'Een teken voor hoeveel iets is, zoals 7 of 25.', emoji: '🔢' },
  som: { uitleg: 'Een rekenopdracht, zoals 3 + 4.', emoji: '🧮' },
  verschil: { uitleg: 'Hoeveel iets meer of minder is dan iets anders.', emoji: '↔️' },
  helft: { uitleg: 'Eén van twee even grote delen.', emoji: '🌓' },
  kwart: { uitleg: 'Eén van vier even grote delen.', emoji: '🍕' },
  breuk: { uitleg: 'Een deel van een geheel, zoals een half of een kwart.', emoji: '🍰' },
  euro: { uitleg: 'Het geld dat we in België gebruiken.', emoji: '💶' },
  klok: { uitleg: 'Daarop lees je hoe laat het is.', emoji: '🕒' },
  uur: { uitleg: 'Zestig minuten.', emoji: '⏰' },
  minuut: { uitleg: 'Zestig seconden. Een korte tijd.', emoji: '⏱️' },
  maaltafel: { uitleg: 'Een rij sommen met maal, zoals 1 × 3, 2 × 3, 3 × 3.', emoji: '✖️' },
  lettergreep: { uitleg: 'Een stukje van een woord dat je in één klap zegt: bo-ter-ham.', emoji: '👏' },
  zin: { uitleg: 'Een groep woorden die samen iets vertellen. Een zin eindigt met een punt.', emoji: '✏️' },
  woord: { uitleg: 'Een groepje letters dat iets betekent.', emoji: '🔤' },
  tekst: { uitleg: 'Een paar zinnen die samen een verhaal of uitleg vormen.', emoji: '📄' },
  verhaal: { uitleg: 'Een tekst waarin iets gebeurt, met een begin en een einde.', emoji: '📖' },
  bibliotheek: { uitleg: 'Een plek waar je gratis boeken kunt lenen.', emoji: '📚' },
  bos: { uitleg: 'Een plek met heel veel bomen.', emoji: '🌳' },
  egel: { uitleg: 'Een klein dier met stekels op zijn rug.', emoji: '🦔' },
  vos: { uitleg: 'Een wild dier met een rode vacht en een dikke staart.', emoji: '🦊' },
  uil: { uitleg: 'Een vogel die vooral \'s nachts wakker is.', emoji: '🦉' },
  vlinder: { uitleg: 'Een insect met mooie, gekleurde vleugels.', emoji: '🦋' },
  regenboog: { uitleg: 'Een boog met kleuren in de lucht, na regen en zon.', emoji: '🌈' },
  seizoen: { uitleg: 'Een deel van het jaar: lente, zomer, herfst of winter.', emoji: '🍂' },
  herfst: { uitleg: 'Het seizoen waarin de bladeren vallen.', emoji: '🍁' },
  winter: { uitleg: 'Het koudste seizoen.', emoji: '❄️' },
  lente: { uitleg: 'Het seizoen waarin bloemen weer groeien.', emoji: '🌷' },
  zomer: { uitleg: 'Het warmste seizoen.', emoji: '☀️' },
  fiets: { uitleg: 'Een voertuig met twee wielen en trappers.', emoji: '🚲' },
  zebrapad: { uitleg: 'Witte strepen op de straat waar je veilig oversteekt.', emoji: '🦓' },
  gemeente: { uitleg: 'Een dorp of stad met een eigen bestuur.', emoji: '🏘️' },
  markt: { uitleg: 'Een plein met kraampjes waar je dingen koopt.', emoji: '🧺' },
  kermis: { uitleg: 'Een feest met attracties zoals de botsauto\'s.', emoji: '🎠' },
  pannenkoek: { uitleg: 'Een dun, rond gebakje uit de pan.', emoji: '🥞' },
  frietjes: { uitleg: 'Gebakken reepjes aardappel.', emoji: '🍟' },
  ontbijt: { uitleg: 'Het eten van de ochtend.', emoji: '🥣' },
  vriend: { uitleg: 'Iemand die je graag ziet en met wie je speelt.', emoji: '🤝' },
  samen: { uitleg: 'Met elkaar, niet alleen.', emoji: '👫' },
  moedig: { uitleg: 'Je durft iets, ook al is het spannend.', emoji: '🦁' },
  nieuwsgierig: { uitleg: 'Je wilt graag iets weten of ontdekken.', emoji: '🔍' },
  ontdekken: { uitleg: 'Iets vinden of leren wat je nog niet kende.', emoji: '🧭' },
  avontuur: { uitleg: 'Een spannende tocht of belevenis.', emoji: '🗺️' }
};

/** Kale vorm van een woord (zonder leestekens, kleine letters). */
export function bareWord(token: string): string {
  return token.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
}

/** Uitleg uit de lokale lijst, ook voor een eenvoudig meervoud (-en, -s). */
export function wordInfo(token: string): WordInfo | null {
  const w = bareWord(token);
  if (!w) return null;
  if (Object.hasOwn(WORDS, w)) return WORDS[w];
  for (const suf of ['en', 's', "'s"]) {
    const stem = w.endsWith(suf) ? w.slice(0, -suf.length) : '';
    if (stem && Object.hasOwn(WORDS, stem)) return WORDS[stem];
  }
  return null;
}

export const KNOWN_WORD_COUNT = Object.keys(WORDS).length;
