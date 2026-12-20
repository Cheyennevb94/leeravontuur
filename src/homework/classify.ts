// Schoolvak en onderwerp van huiswerk herkennen, per blad én per opdracht.
// Regel: als de herkenning twijfelt, zeggen we 'onbekend' en laten we het kind
// of de ouder kiezen. Nederlands is NOOIT de standaard bij twijfel.
import { findMathTasks, type MathTask } from './mathParse';
import type { HwSubject } from './types';

export type HwArea = 'rekenen' | 'meetkunde' | 'nederlands' | 'spelling' | 'dictee' | 'begrijpend-lezen' | 'wo' | 'arabisch' | 'overig' | 'onbekend';

export const AREA_LABEL: Record<HwArea, string> = {
  rekenen: 'Rekenen',
  meetkunde: 'Meetkunde',
  nederlands: 'Nederlands (taal)',
  spelling: 'Spelling',
  dictee: 'Dictee',
  'begrijpend-lezen': 'Begrijpend lezen',
  wo: 'Wereldoriëntatie',
  arabisch: 'Arabisch',
  overig: 'Ander schoolvak',
  onbekend: 'Weet ik nog niet'
};
export const AREAS: HwArea[] = ['rekenen', 'meetkunde', 'nederlands', 'spelling', 'dictee', 'begrijpend-lezen', 'wo', 'arabisch', 'overig'];

/** Grof vak voor opslag, statistiek en de AI-dienst (bestaand contract). */
export function areaToSubject(a: HwArea): HwSubject {
  switch (a) {
    case 'rekenen': case 'meetkunde': return 'rekenen';
    case 'nederlands': case 'spelling': case 'dictee': case 'begrijpend-lezen': return 'nederlands';
    case 'wo': return 'wo';
    case 'arabisch': return 'arabisch';
    default: return 'onbekend';
  }
}
export function isMathArea(a: HwArea | undefined): boolean {
  return a === 'rekenen' || a === 'meetkunde';
}

const ARABIC_ALL = /[\u0600-\u06FF]/g;

// Woorden die écht iets zeggen over het vak. Lidwoorden en voegwoorden tellen NIET mee:
// die staan in elke opdrachtzin (ook "Reken de sommen uit").
const W = {
  rekenen: ['wiskunde', 'rekenen', 'reken', 'bereken', 'som', 'sommen', 'tel', 'tellen', 'optellen', 'aftrekken', 'vermenigvuldig', 'vermenigvuldigen', 'deel', 'delen', 'deling', 'deeltafel', 'deeltafels', 'tafel', 'tafels', 'maal', 'keer', 'gedeeld', 'plus', 'min', 'getal', 'getallen', 'cijfer', 'cijfers', 'cijferen', 'tiental', 'tientallen', 'eenheden', 'honderdtal', 'honderdtallen', 'duizendtal', 'getallenlijn', 'splits', 'splitsen', 'brug', 'rest', 'uitkomst', 'dubbel', 'helft', 'verschil', 'breuk', 'breuken', 'teller', 'noemer', 'kwart', 'euro', 'cent', 'geld', 'betaal', 'kost', 'kosten', 'wisselgeld', 'teruggeven', 'klok', 'kloklezen', 'uur', 'minuten', 'minuut', 'tijdsduur', 'kalender', 'cm', 'mm', 'dm', 'km', 'meter', 'kg', 'gram', 'liter', 'cl', 'ml', 'meten', 'meet', 'lengte', 'gewicht', 'inhoud', 'weegt', 'tabel', 'grafiek', 'staafgrafiek', 'vraagstuk', 'vraagstukken', 'rekenverhaal', 'hoeveel', 'afronden', 'schatten', 'oneven', 'even', 'grootste', 'kleinste', 'ordenen'],
  meetkunde: ['meetkunde', 'driehoek', 'driehoeken', 'vierkant', 'vierkanten', 'rechthoek', 'rechthoeken', 'cirkel', 'cirkels', 'vierhoek', 'veelhoek', 'zeshoek', 'hoek', 'hoeken', 'rechte', 'scherpe', 'stompe', 'evenwijdig', 'loodrecht', 'symmetrie', 'symmetrisch', 'symmetrieas', 'spiegelbeeld', 'spiegel', 'figuur', 'figuren', 'vlakke', 'kubus', 'balk', 'bol', 'cilinder', 'piramide', 'kegel', 'omtrek', 'oppervlakte', 'zijde', 'zijden', 'lijn', 'lijnen', 'lijnstuk', 'ruitjespapier', 'teken', 'kompas', 'geodriehoek'],
  spelling: ['spelling', 'spel', 'verkleinwoord', 'verkleinwoorden', 'meervoud', 'meervouden', 'enkelvoud', 'klinker', 'klinkers', 'medeklinker', 'medeklinkers', 'klankgroep', 'klankgroepen', 'lettergreep', 'lettergrepen', 'hoofdletter', 'hoofdletters', 'leesteken', 'leestekens', 'tweeklank', 'ei', 'ij', 'au', 'ou', 'eindletter', 'verlengen', 'luistergroep', 'regelwoord', 'regelwoorden', 'weetwoord', 'weetwoorden', 'alfabet', 'alfabetisch', 'punt', 'komma', 'vraagteken'],
  dictee: ['dictee', 'woordendictee', 'zinnendictee', 'dicteewoorden', 'woordpakket', 'woordenlijst'],
  lezen: ['lees', 'tekst', 'leestekst', 'verhaal', 'beantwoord', 'antwoord', 'vragen', 'vraag', 'waarom', 'titel', 'alinea', 'personage', 'personages', 'hoofdpersoon', 'gebeurt', 'gebeurde', 'begrijpend', 'zin', 'zinnen', 'juist', 'fout', 'onderstreep', 'omcirkel'],
  nederlands: ['taal', 'nederlands', 'woordsoort', 'woordsoorten', 'werkwoord', 'werkwoorden', 'naamwoord', 'zelfstandig', 'bijvoeglijk', 'lidwoord', 'lidwoorden', 'onderwerp', 'persoonsvorm', 'zinsdeel', 'zinsdelen', 'tegenstelling', 'tegenstellingen', 'synoniem', 'rijm', 'rijmwoord', 'rijmwoorden', 'woordenschat', 'betekenis', 'verleden', 'tegenwoordige', 'tijd', 'vervoeg', 'samenstelling', 'samenstellingen', 'uitdrukking', 'spreekwoord'],
  wo: ['wo', 'wereldoriëntatie', 'wereldorientatie', 'dier', 'dieren', 'plant', 'planten', 'boom', 'bomen', 'seizoen', 'seizoenen', 'lente', 'zomer', 'herfst', 'winter', 'weer', 'water', 'lichaam', 'gezond', 'gezondheid', 'voeding', 'tanden', 'skelet', 'spieren', 'hart', 'longen', 'zintuig', 'zintuigen', 'verkeer', 'fiets', 'fietshelm', 'zebrapad', 'voetpad', 'verkeersbord', 'verkeersborden', 'kaart', 'plattegrond', 'vroeger', 'tijdlijn', 'geschiedenis', 'natuur', 'milieu', 'afval', 'sorteren', 'gemeente', 'belgië', 'vlaanderen', 'provincie', 'beroep', 'beroepen', 'familie', 'stamboom', 'materiaal', 'materialen', 'magneet', 'energie', 'insect', 'insecten', 'vogel', 'vogels', 'zoogdier', 'kriebelbeestjes', 'aarde', 'zon', 'maan', 'planeet']
};

const SET = Object.fromEntries(Object.entries(W).map(([k, v]) => [k, new Set(v)])) as Record<keyof typeof W, Set<string>>;

/** Titels zoals "Rekenen – week 12" of "Spelling" bovenaan het blad tellen zwaar. */
const HEADINGS: [RegExp, HwArea][] = [
  [/^\s*(wiskunde|rekenen|reken\w*|getallen\w*|bewerkingen|kloklezen|klok|tafels?|deeltafels?|breuken|vraagstukken|cijferen|hoofdrekenen|geld\w*|metend rekenen)\b/im, 'rekenen'],
  [/^\s*(meetkunde|meten en metend rekenen|meten)\b/im, 'meetkunde'],
  [/^\s*(spelling|spellen)\b/im, 'spelling'],
  [/^\s*(dictee|woordendictee)\b/im, 'dictee'],
  [/^\s*(begrijpend lezen|lezen|leesblad|leestekst)\b/im, 'begrijpend-lezen'],
  [/^\s*(taal|nederlands|taalbeschouwing|grammatica|woordenschat)\b/im, 'nederlands'],
  [/^\s*(w\.?o\.?|wereldori[eë]ntatie|natuur|verkeer|mens en maatschappij|wetenschap en techniek)\b/im, 'wo'],
  [/^\s*(frans|français|godsdienst|muzische|lichamelijke opvoeding|turnen|engels)\b/im, 'overig']
];

export interface AreaGuess {
  area: HwArea;
  /** 0..1 */
  confidence: number;
  scores: Record<Exclude<HwArea, 'onbekend'>, number>;
  /** Andere vakken die duidelijk ook op het blad staan (gemengd werkblad). */
  also: HwArea[];
  mathTasks: number;
}

export function classifyText(text: string): AreaGuess {
  const t = text.toLowerCase();
  const words = t.match(/[a-zà-ÿ]+/g) ?? [];
  const arabicChars = (text.match(ARABIC_ALL) ?? []).length;
  const latinChars = (text.match(/[a-zA-Zà-ÿ]/g) ?? []).length;
  const tasks = findMathTasks(text);
  const digits = (t.match(/\d/g) ?? []).length;
  const symbols = (t.match(/[+=×÷<>]|\d\s*[x:\-]\s*\d/g) ?? []).length;
  const count = (k: keyof typeof W) => words.filter((w) => SET[k].has(w)).length;

  const s: AreaGuess['scores'] = { rekenen: 0, meetkunde: 0, nederlands: 0, spelling: 0, dictee: 0, 'begrijpend-lezen': 0, wo: 0, arabisch: 0, overig: 0 };
  s.arabisch = arabicChars > 0 ? (arabicChars / Math.max(1, arabicChars + latinChars)) * 12 : 0;
  const realTasks = tasks.filter((x) => x.type !== 'vraagstuk').length;
  s.rekenen = realTasks * 3 + (tasks.some((x) => x.type === 'vraagstuk') ? 4 : 0) + symbols * 0.8 + Math.min(digits, 60) * 0.12 + count('rekenen') * 1.5;
  if (/hoe laat (is|was|wordt) het|hoeveel (kost|euro|cent|minuten|uur)/.test(t)) s.rekenen += 3;
  s.meetkunde = count('meetkunde') * 2 + tasks.filter((x) => x.type === 'omtrek').length * 3;
  s.spelling = count('spelling') * 2 + (t.match(/\b[a-z]*(?:_{1,}|\.{2,}|…)[a-z]+\b|\b[a-z]+(?:_{1,}|\.{2,}|…)[a-z]*\b/g) ?? []).length * 0.8 + (/(\bei\b.*\bij\b|\bau\b.*\bou\b|\bd\b.*\bt\b|\bg\b.*\bch\b)/.test(t) ? 3 : 0);
  s.dictee = count('dictee') * 4;
  // Woordenlijst: veel regels met één woord, zonder cijfers.
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  const oneWord = lines.filter((l) => /^[\p{L}-]{2,20}$/u.test(l)).length;
  if (lines.length >= 6 && oneWord / lines.length > 0.6 && digits < 6) s.dictee += 4;
  const longLines = lines.filter((l) => l.length > 60).length;
  const questions = (t.match(/\?/g) ?? []).length;
  s['begrijpend-lezen'] = count('lezen') * 0.7 + (longLines >= 3 && questions >= 1 ? 4 : 0) + (/lees (de|het|eerst de) (tekst|verhaal)/.test(t) ? 4 : 0);
  s.nederlands = count('nederlands') * 1.6;
  s.wo = count('wo') * 1.6;

  let heading: HwArea | null = null;
  for (const [re, area] of HEADINGS) if (re.test(text.split(/\n/).slice(0, 4).join('\n'))) { s[area as Exclude<HwArea, 'onbekend'>] += 6; heading ??= area; }

  // Een vraagstuk bevat veel woorden: tel getallen in een verhaal toch als rekenen.
  if (tasks.some((x) => x.type === 'vraagstuk')) s['begrijpend-lezen'] *= 0.5;
  // Meetkunde hoort bij wiskunde: samen sterk tegen taal.
  if (s.meetkunde > 0 && s.meetkunde >= s.rekenen * 0.6) s.meetkunde += s.rekenen * 0.3;

  const entries = (Object.entries(s) as [Exclude<HwArea, 'onbekend'>, number][]).sort((a, b) => b[1] - a[1]);
  const [best, second] = entries;
  const total = entries.reduce((x, e) => x + e[1], 0);
  const share = heading === best[0] ? 0.7 : 0.45; // titel bovenaan = sterk bewijs voor één vak
  const also = entries.slice(1).filter(([a, v]) => v >= 4 && v >= best[1] * share && !(isMathArea(a) && isMathArea(best[0]))).map(([a]) => a);
  if (best[1] < 2) return { area: 'onbekend', confidence: 0, scores: s, also: [], mathTasks: tasks.length };
  const margin = (best[1] - second[1]) / Math.max(1, total);
  return { area: best[0], confidence: Math.min(1, 0.35 + margin + Math.min(0.3, best[1] / 40)), scores: s, also, mathTasks: tasks.length };
}

/**
 * Vak van één opdracht. Een opdracht met een rekentaak is altijd wiskunde.
 * Een korte opdracht zonder duidelijke signalen erft het vak van het blad.
 */
export function classifyExercise(text: string, sheet: AreaGuess): { area: HwArea; task?: MathTask } {
  const tasks = findMathTasks(text);
  if (tasks.length) {
    const geo = /omtrek|oppervlakte|driehoek|vierkant|rechthoek|cirkel|hoek|symmetr/i.test(text);
    return { area: geo ? 'meetkunde' : 'rekenen', task: tasks[0] };
  }
  const own = classifyText(text);
  if (own.area !== 'onbekend' && own.confidence >= 0.5) return { area: own.area };
  // Korte opdracht met één duidelijk signaal ("Reken uit.", "Schrijf het meervoud"): dat signaal wint.
  const ranked = (Object.entries(own.scores) as [HwArea, number][]).sort((a, b) => b[1] - a[1]);
  // Duidelijk blad met één vak (bv. dictee): een zwak signaal in één regel ("boom") verandert dat niet.
  if (sheet.area !== 'onbekend' && sheet.confidence >= 0.6 && sheet.also.length === 0 && ranked[0][1] < 4) return { area: sheet.area };
  if (ranked[0][1] >= 1.4 && ranked[0][1] > ranked[1][1] * 1.5) return { area: ranked[0][0] };
  if (sheet.area !== 'onbekend') return { area: sheet.area };
  return { area: own.area };
}

/** Onderwerp binnen het vak (voor uitleg, statistiek en vergelijkbare oefeningen). */
export function topicOf(area: HwArea, text: string, task?: MathTask): string {
  const t = text.toLowerCase();
  if (task) {
    switch (task.type) {
      case 'bewerking':
        if (task.unit === '€') return 'geldrekenen';
        if (task.unit && /^(mm|cm|dm|m|km)$/.test(task.unit)) return 'lengtematen';
        if (task.unit && /^(g|kg)$/.test(task.unit)) return 'gewichtsmaten';
        if (task.unit && /^(ml|cl|dl|l)$/.test(task.unit)) return 'inhoudsmaten';
        if (task.unknown !== 'c') return task.op === 'x' || task.op === ':' ? 'tafels en deeltafels (ontbrekend getal)' : 'optellen en aftrekken (ontbrekend getal)';
        if (task.op === 'x') return (task.a ?? 0) <= 10 && (task.b ?? 0) <= 10 ? 'tafels' : 'vermenigvuldigen';
        if (task.op === ':') return (task.b ?? 0) <= 10 && (task.a ?? 0) <= 100 ? 'deeltafels' : 'delen';
        return Math.max(task.a ?? 0, task.b ?? 0) >= 100 ? 'optellen en aftrekken tot 1000' : 'optellen en aftrekken tot 100';
      case 'cijferen': return 'cijferen';
      case 'deel-van': return 'breuken';
      case 'klok': return 'kloklezen';
      case 'omtrek': return 'omtrek';
      case 'vergelijk': return 'getallenkennis (vergelijken)';
      case 'vraagstuk': return 'vraagstukken';
    }
  }
  if (area === 'meetkunde') return /symmetr|spiegel/.test(t) ? 'symmetrie' : /omtrek/.test(t) ? 'omtrek' : /vierhoek|driehoek|veelhoek|figuur|figuren|vierkant|rechthoek|cirkel/.test(t) ? 'vlakke figuren' : /hoek/.test(t) ? 'hoeken' : 'vlakke figuren';
  if (area === 'rekenen') {
    if (/klok|hoe laat|uur\b/.test(t)) return 'kloklezen';
    if (/breuk|helft|kwart|\d\/\d/.test(t)) return 'breuken';
    if (/€|euro|cent|geld|betaal|kost/.test(t)) return 'geldrekenen';
    if (/tabel|grafiek/.test(t)) return 'tabellen en grafieken';
    if (/kalender|maand|week|dagen|tijdsduur/.test(t)) return 'kalender en tijdsduur';
    if (/\b(cm|mm|dm|km|meter)\b/.test(t)) return 'lengtematen';
    if (/\b(kg|gram|weegt)\b/.test(t)) return 'gewichtsmaten';
    if (/\b(liter|cl|ml|dl)\b/.test(t)) return 'inhoudsmaten';
    if (/getallenlijn/.test(t)) return 'getallenlijn';
    if (/hoeveel|vraagstuk/.test(t)) return 'vraagstukken';
    return 'getallenkennis';
  }
  if (area === 'spelling') {
    if (/verklein/.test(t)) return 'verkleinwoorden';
    if (/meervoud/.test(t)) return 'meervoud';
    if (/\bei\b|\bij\b/.test(t)) return 'ei of ij';
    if (/\bau\b|\bou\b/.test(t)) return 'au of ou';
    if (/\bd\b.*\bt\b|eindletter/.test(t)) return 'd of t op het einde';
    if (/\bg\b.*\bch\b/.test(t)) return 'g of ch';
    if (/hoofdletter|leesteken/.test(t)) return 'hoofdletters en leestekens';
    if (/klankgroep|lettergreep/.test(t)) return 'klankgroepen en lettergrepen';
    return 'spelling';
  }
  if (area === 'nederlands') {
    if (/werkwoord|naamwoord|lidwoord|woordsoort|bijvoeglijk/.test(t)) return 'woordsoorten';
    if (/onderwerp|persoonsvorm|zinsde/.test(t)) return 'zinsdelen';
    if (/rijm/.test(t)) return 'rijmen';
    if (/betekenis|tegenstelling|synoniem|woordenschat/.test(t)) return 'woordenschat';
    return 'taal';
  }
  if (area === 'wo') {
    if (/verkeer|fiets|zebrapad|voetpad|bord/.test(t)) return 'verkeer';
    if (/lichaam|tanden|skelet|spier|hart|long|zintuig|gezond|voeding/.test(t)) return 'menselijk lichaam';
    if (/dier|plant|boom|seizoen|natuur|insect|vogel/.test(t)) return 'natuur';
    if (/vroeger|tijdlijn|geschiedenis|stamboom/.test(t)) return 'tijd';
    if (/kaart|plattegrond|gemeente|provincie|belgi/.test(t)) return 'ruimte';
    return 'wereldoriëntatie';
  }
  if (area === 'dictee') return 'dictee';
  if (area === 'begrijpend-lezen') return 'begrijpend lezen';
  if (area === 'arabisch') return 'Arabische letters en klinkertekens';
  return 'opdracht';
}
