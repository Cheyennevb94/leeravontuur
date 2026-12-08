// Fase 7: schoolrapporten lezen en analyseren voor de ouder.
// Pure logica (geen netwerk, geen AI, geen opslag): OCR-tekst omzetten naar
// rapportregels, scores normaliseren, analyse (sterk / aandacht / evolutie)
// en een oefenvoorstel met bestaande oefenonderwerpen (PREP_TOPICS).
//
// Uitgangspunten:
// - Niets verzinnen: wat niet herkend wordt, komt in `unparsed` en de ouder
//   kijkt alles na vóór er iets bewaard wordt.
// - Geen totaal- of gemiddelde scores (misleidend over vakken heen).
// - Geen specifieke zwakte afleiden uit enkel een algemene vakscore: dan
//   stellen we een korte verkenning voor, geen gerichte "zwakte".
// - Godsdienst / zedenleer / levensbeschouwing is gevoelig: nooit in een
//   oefenvoorstel, en `stripSensitive` haalt die regels weg vóór iets het
//   toestel zou verlaten (dat gebeurt vandaag nergens).
// - Positieve taal, geen diagnoses, geen vergelijking met andere kinderen.
import type { OcrWord } from './types';
import { PREP_TOPICS, tablesFromTitle } from './testPrep';

export type ReportSubject =
  | 'wiskunde'
  | 'nederlands'
  | 'spelling'
  | 'lezen'
  | 'wo'
  | 'frans'
  | 'muzisch'
  | 'lo'
  | 'levensbeschouwing'
  | 'houding'
  | 'ander';

export const REPORT_SUBJECT_NAMES: Record<ReportSubject, string> = {
  wiskunde: 'Wiskunde',
  nederlands: 'Nederlands',
  spelling: 'Spelling',
  lezen: 'Lezen',
  wo: 'Wereldoriëntatie',
  frans: 'Frans',
  muzisch: 'Muzische vorming',
  lo: 'Lichamelijke opvoeding',
  levensbeschouwing: 'Godsdienst / zedenleer',
  houding: 'Houding en leren leren',
  ander: 'Ander'
};

/** Vakken die nooit naar sync of AI mogen en niet in een oefenvoorstel komen. */
export const SENSITIVE_SUBJECTS: ReadonlySet<ReportSubject> = new Set(['levensbeschouwing']);

/** Hoe de score op het rapport staat. */
export type ReportScale = 'punten' | 'procent' | 'zg' | 'letters' | 'plusmin' | 'competentie' | 'geen';

/** Positieve, niet-oordelende niveaus (enkel voor de ouder). */
export type Band = 'sterk' | 'goed' | 'groeit' | 'aandacht';

export interface ReportLine {
  id: string;
  subject: ReportSubject;
  /** Onderdeel zoals op het rapport (bv. "Getallenkennis"), leeg = algemene vakscore. */
  part: string;
  scale: ReportScale;
  score?: number; // bij punten/procent
  max?: number; // bij punten
  /** Beoordeling bij een niet-numerieke schaal, genormaliseerd (ZG, G, V, O, A..D, ++ .. --). */
  mark?: string;
  comment?: string;
  /** Letterlijke tekst uit de herkenning (om te vergelijken met de foto). */
  raw: string;
  /** true = herkenning twijfelachtig; de ouder moet extra goed kijken. */
  unsure: boolean;
  /** Waarom de herkenning onzeker is (voor de ouder), bv. "meerdere scores op deze regel". */
  why?: string;
  /** Door de ouder bevestigd of gecorrigeerd. */
  confirmed: boolean;
}

export interface ParsedReport {
  lines: ReportLine[];
  period?: string;
  teacherComment: string;
  /** Regels die we niet konden plaatsen: de ouder beslist. */
  unparsed: string[];
}

// ---------------------------------------------------------------------------
// Vakken herkennen
// ---------------------------------------------------------------------------

const SUBJECT_KEYS: [ReportSubject, RegExp][] = [
  ['levensbeschouwing', /\b(godsdienst|zedenleer|levensbeschouwing|religie|islam|katholiek\w*|protestant\w*|orthodox\w*|niet[- ]confessionele|rk\s*godsdienst|ncz)\b/i],
  ['spelling', /\b(spelling|dictee|schrijven van woorden)\b/i],
  ['lezen', /\b(technisch lezen|begrijpend lezen|lezen|leesniveau|avi)\b/i],
  ['frans', /\b(frans|français|francais)\b/i],
  ['wo', /\b(w\.?o\.?|wereldori[eë]ntatie|mens en maatschappij|natuur en techniek|wetenschappen)\b/i],
  ['muzisch', /\b(muzische?|muzo|muzikale|beeld|drama|muziek|media|beweging en dans)\b/i],
  ['lo', /\b(l\.?o\.?|lichamelijke opvoeding|turnen|gym|zwemmen|bewegingsopvoeding)\b/i],
  ['houding', /\b(houding|leren leren|sociale vaardigheden|zelfstandigheid|inzet|gedrag)\b/i],
  ['wiskunde', /\b(wiskunde|rekenen|getallenkennis|bewerkingen|hoofdrekenen|cijferen|meten|metend rekenen|meetkunde|vraagstukken|breuken|tafels?|maaltafels?|deeltafels?|kloklezen|klok|geld|toepassingen|strategie[eë]n)\b/i],
  ['nederlands', /\b(nederlands|taal|taalbeschouwing|spreken|luisteren|stellen|woordenschat|grammatica|schrijven)\b/i]
];

/** Woorden die een kopregel van een vak zijn (geen onderdeel). */
const HEAD_WORDS: Partial<Record<ReportSubject, RegExp>> = {
  wiskunde: /^(wiskunde|rekenen)$/i,
  nederlands: /^(nederlands|taal)$/i,
  wo: /^(w\.?o\.?|wereldori[eë]ntatie)$/i,
  frans: /^(frans)$/i,
  muzisch: /^(muzische vorming|muzo|muzisch)$/i,
  lo: /^(l\.?o\.?|lichamelijke opvoeding|bewegingsopvoeding)$/i,
  levensbeschouwing: /^(godsdienst|zedenleer|levensbeschouwing|rk godsdienst|islam|islamitische godsdienst)$/i,
  spelling: /^(spelling)$/i,
  lezen: /^(lezen)$/i,
  houding: /^(houding|leren leren)$/i
};

export function detectSubject(label: string): ReportSubject | null {
  for (const [s, re] of SUBJECT_KEYS) if (re.test(label)) return s;
  return null;
}

// ---------------------------------------------------------------------------
// Scores herkennen
// ---------------------------------------------------------------------------

/** Typische OCR-verwarringen in getallen: l/I → 1, O/o → 0, S → 5, B → 8. */
function fixDigits(s: string): { n: number; fixed: boolean } {
  const cleaned = s.replace(/[lI|]/g, '1').replace(/[Oo]/g, '0').replace(/S/g, '5').replace(/B/g, '8').replace(',', '.');
  return { n: Number(cleaned), fixed: cleaned !== s.replace(',', '.') };
}

const NUM = String.raw`[\dlIOoSB|]{1,3}(?:[.,]\d{1,2})?`;
// Niet voorafgegaan of gevolgd door een letter, cijfer of "/" (dus geen datum als 20/12/2026).
const RE_POINTS = new RegExp(String.raw`(?<![\w.,/])(${NUM})\s*(?:\/|op|van)\s*(${NUM})(?![\w%/])`, 'i');
const RE_PERCENT = new RegExp(String.raw`(?<![\w.,])(${NUM})\s*(?:%|procent\b)`, 'i');
const RE_ZG_WORDS = /\b(zeer goed|goed|voldoende|onvoldoende|uitstekend|zwak)\b\s*[.!]?\s*$/i;
const RE_ZG = /(?:^|\s|[:.])(ZG|ZW|G|V|O|ZV|AV|OV)\s*$/;
const RE_LETTER = /(?:^|\s|[:.])([ABCD])\s*$/;
// Competenties en woordbeoordelingen ("beheerst", "werkpunt", "in ontwikkeling" …).
const RE_COMP = /(?:^|[\s:.(-])(zeer goed beheerst|ruim beheerst|gedeeltelijk beheerst|nog niet beheerst|niet beheerst|beheerst|in ontwikkeling|in groei|groeiend|nog niet bereikt|niet bereikt|bereikt|werkpunt|aandachtspunt|nog niet|bijna)\s*[.!)]?\s*$/i;
const COMP_NORM: Record<string, string> = {
  'zeer goed beheerst': 'sterk', 'ruim beheerst': 'sterk',
  beheerst: 'beheerst', bereikt: 'beheerst',
  'gedeeltelijk beheerst': 'groeit', 'in ontwikkeling': 'groeit', 'in groei': 'groeit', groeiend: 'groeit', bijna: 'groeit',
  'nog niet beheerst': 'nog niet', 'niet beheerst': 'nog niet', 'nog niet bereikt': 'nog niet', 'niet bereikt': 'nog niet', 'nog niet': 'nog niet',
  werkpunt: 'werkpunt', aandachtspunt: 'werkpunt'
};
/** Competentieschaal: plaats op 4 (werkpunt en "nog niet" staan op dezelfde plaats). */
export const COMP_RANK: Record<string, number> = { 'nog niet': 1, werkpunt: 1, groeit: 2, beheerst: 3, sterk: 4 };
export const COMP_MARKS = ['sterk', 'beheerst', 'groeit', 'werkpunt', 'nog niet'];
const RE_PLUSMIN = /(?:^|\s|[:.])(\+\s?\+|\+\s?\/\s?-|\+\s?-|±|-\s?-|\+|-|–|−)\s*$/;

const ZG_WORDS: Record<string, string> = { 'zeer goed': 'ZG', uitstekend: 'ZG', goed: 'G', voldoende: 'V', onvoldoende: 'O', zwak: 'O' };
const ZG_ALIASES: Record<string, string> = { ZG: 'ZG', G: 'G', V: 'V', O: 'O', ZW: 'O', OV: 'O', ZV: 'V', AV: 'V' };

export interface ScoreMatch {
  scale: ReportScale;
  score?: number;
  max?: number;
  mark?: string;
  index: number; // positie in de regel
  length: number;
  unsure: boolean;
}

/** Zoekt één score in een regel. Geeft null als er geen herkenbare score staat. */
export function matchScore(line: string): ScoreMatch | null {
  const p = RE_POINTS.exec(line);
  if (p) {
    const a = fixDigits(p[1]);
    const b = fixDigits(p[2]);
    if (Number.isFinite(a.n) && Number.isFinite(b.n) && b.n > 0) {
      const unsure = a.fixed || b.fixed || a.n > b.n;
      return { scale: 'punten', score: a.n, max: b.n, index: p.index, length: p[0].length, unsure };
    }
  }
  const pc = RE_PERCENT.exec(line);
  if (pc) {
    const a = fixDigits(pc[1]);
    if (Number.isFinite(a.n)) return { scale: 'procent', score: a.n, index: pc.index, length: pc[0].length, unsure: a.fixed || a.n > 100 };
  }
  const cp = RE_COMP.exec(line);
  if (cp) {
    const idx = cp.index + cp[0].toLowerCase().indexOf(cp[1].toLowerCase());
    if (idx > 0) return { scale: 'competentie', mark: COMP_NORM[cp[1].toLowerCase()], index: idx, length: cp[1].length, unsure: false };
  }
  const zw = RE_ZG_WORDS.exec(line);
  if (zw) return { scale: 'zg', mark: ZG_WORDS[zw[1].toLowerCase()], index: zw.index, length: zw[0].length, unsure: false };
  const zg = RE_ZG.exec(line);
  if (zg) {
    const idx = zg.index + zg[0].indexOf(zg[1]);
    // Eén losse letter op het einde: enkel ZG-schaal als er tekst vóór staat.
    if (idx > 0) return { scale: 'zg', mark: ZG_ALIASES[zg[1]], index: idx, length: zg[1].length, unsure: zg[1] === 'O' || zg[1] === 'V' };
  }
  const le = RE_LETTER.exec(line);
  if (le) {
    const idx = le.index + le[0].indexOf(le[1]);
    if (idx > 0) return { scale: 'letters', mark: le[1], index: idx, length: 1, unsure: true };
  }
  const pm = RE_PLUSMIN.exec(line);
  if (pm) {
    const idx = pm.index + pm[0].indexOf(pm[1]);
    if (idx > 0) return { scale: 'plusmin', mark: normPlusMin(pm[1]), index: idx, length: pm[1].length, unsure: pm[1].length === 1 };
  }
  return null;
}

function normPlusMin(s: string): string {
  const t = s.replace(/\s/g, '').replace(/[–−]/g, '-');
  if (t === '++') return '++';
  if (t === '+/-' || t === '+-' || t === '±') return '+/-';
  if (t === '--') return '--';
  return t === '+' ? '+' : '-';
}

// ---------------------------------------------------------------------------
// Normaliseren
// ---------------------------------------------------------------------------

/** Procent (0-100) als de schaal numeriek is, anders null. Afgerond op 1 decimaal. */
export function toPercent(l: Pick<ReportLine, 'scale' | 'score' | 'max'>): number | null {
  if (l.scale === 'punten' && l.score !== undefined && l.max && l.max > 0 && l.score >= 0 && l.score <= l.max) return Math.round((l.score / l.max) * 1000) / 10;
  if (l.scale === 'procent' && l.score !== undefined && l.score >= 0 && l.score <= 100) return Math.round(l.score * 10) / 10;
  return null;
}

const RANKS: Record<'zg' | 'letters' | 'plusmin', string[]> = {
  zg: ['O', 'V', 'G', 'ZG'],
  letters: ['D', 'C', 'B', 'A'],
  plusmin: ['--', '-', '+/-', '+', '++']
};

/** Plaats op een niet-numerieke schaal: { rank: 1..of, of } of null. */
export function toRank(l: Pick<ReportLine, 'scale' | 'mark'>): { rank: number; of: number } | null {
  if (l.scale === 'competentie') { const r = COMP_RANK[l.mark ?? '']; return r ? { rank: r, of: 4 } : null; }
  if (l.scale !== 'zg' && l.scale !== 'letters' && l.scale !== 'plusmin') return null;
  const list = RANKS[l.scale];
  const i = list.indexOf(l.mark ?? '');
  return i < 0 ? null : { rank: i + 1, of: list.length };
}

export function bandOf(l: Pick<ReportLine, 'scale' | 'score' | 'max' | 'mark'>): Band | null {
  const pct = toPercent(l);
  if (pct !== null) return pct >= 85 ? 'sterk' : pct >= 70 ? 'goed' : pct >= 55 ? 'groeit' : 'aandacht';
  const m = l.mark;
  if (l.scale === 'zg') return m === 'ZG' ? 'sterk' : m === 'G' ? 'goed' : m === 'V' ? 'groeit' : m === 'O' ? 'aandacht' : null;
  if (l.scale === 'letters') return m === 'A' ? 'sterk' : m === 'B' ? 'goed' : m === 'C' ? 'groeit' : m === 'D' ? 'aandacht' : null;
  if (l.scale === 'plusmin') return m === '++' ? 'sterk' : m === '+' ? 'goed' : m === '+/-' ? 'groeit' : m === '-' || m === '--' ? 'aandacht' : null;
  if (l.scale === 'competentie') return m === 'sterk' ? 'sterk' : m === 'beheerst' ? 'goed' : m === 'groeit' ? 'groeit' : m === 'werkpunt' || m === 'nog niet' ? 'aandacht' : null;
  return null;
}

/** Leesbare weergave van de score zoals op het rapport. */
export function scoreText(l: Pick<ReportLine, 'scale' | 'score' | 'max' | 'mark'>): string {
  const n = (x?: number) => (x === undefined ? '?' : String(x).replace('.', ','));
  if (l.scale === 'punten') return `${n(l.score)}/${n(l.max)}`;
  if (l.scale === 'procent') return `${n(l.score)}%`;
  if (l.scale === 'zg') return ({ ZG: 'zeer goed', G: 'goed', V: 'voldoende', O: 'onvoldoende' } as Record<string, string>)[l.mark ?? ''] ?? (l.mark || '?');
  if (l.scale === 'competentie') return ({ sterk: 'sterk beheerst', beheerst: 'beheerst', groeit: 'in ontwikkeling', werkpunt: 'werkpunt', 'nog niet': 'nog niet beheerst' } as Record<string, string>)[l.mark ?? ''] ?? (l.mark || '?');
  if (l.scale === 'geen') return '—';
  return l.mark || '?';
}

export const lineLabel = (l: Pick<ReportLine, 'subject' | 'part'>) => (l.part ? `${REPORT_SUBJECT_NAMES[l.subject]} – ${l.part}` : REPORT_SUBJECT_NAMES[l.subject]);

/** Is deze regel volledig en logisch (zonder dat we iets raden)? */
export function lineProblem(l: ReportLine): string | null {
  if (l.scale === 'punten') {
    if (l.score === undefined || l.max === undefined || !Number.isFinite(l.score) || !Number.isFinite(l.max)) return 'Vul score en maximum in.';
    if (l.max <= 0) return 'Het maximum moet groter zijn dan 0.';
    if (l.score < 0 || l.score > l.max) return 'De score is groter dan het maximum.';
  }
  if (l.scale === 'procent' && (l.score === undefined || l.score < 0 || l.score > 100)) return 'Een percentage ligt tussen 0 en 100.';
  if ((l.scale === 'zg' || l.scale === 'letters' || l.scale === 'plusmin' || l.scale === 'competentie') && !toRank(l)) return 'Kies een beoordeling.';
  return null;
}

// ---------------------------------------------------------------------------
// OCR-tekst → rapportregels
// ---------------------------------------------------------------------------

const RE_PERIOD = /\b(rapport|periode|trimester|semester|kerstrapport|paasrapport|eindrapport|tussentijds|herfst|kerst|pasen|krokus|eind(?:e)? (?:van het )?schooljaar)\b/i;
const RE_COMMENT_HEAD = /^(opmerking(?:en)?|woordje van de (?:juf|meester|leerkracht)|commentaar|evaluatie|beste\b|lieve\b)/i;
const RE_TOTAL = /\b(totaal|gemiddelde|eindtotaal|klasgemiddelde|klasgem)\b/i;

function cleanLabel(s: string): string {
  return s.replace(/[.·…_]{2,}/g, ' ').replace(/[:|\t]+/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[-–•*\s]+|[-–:\s]+$/g, '').trim();
}

let seq = 0;
const nextId = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`;

/**
 * Zet OCR- of PDF-tekst om naar rapportregels. Twijfel → `unsure`;
 * onbekend → `unparsed`. Klasgemiddelden en totalen worden bewust niet
 * overgenomen (geen vergelijking met andere kinderen, geen totaalcijfer).
 */
export function parseReportText(text: string, words: OcrWord[] = [], makeId: () => string = nextId): ParsedReport {
  const lowConf = new Set(words.filter((w) => w.conf < 60).map((w) => w.text.trim()).filter(Boolean));
  const lines: ReportLine[] = [];
  const unparsed: string[] = [];
  const comments: string[] = [];
  let period: string | undefined;
  let current: ReportSubject | null = null;
  let inComment = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const raw = rawLine.trim();
    if (!raw) { inComment = false; continue; }
    if (RE_TOTAL.test(raw)) { unparsed.push(raw); continue; }
    const m = matchScore(raw);
    if (!m) {
      if (!period && RE_PERIOD.test(raw) && raw.length <= 60) { period = cleanLabel(raw); continue; }
      const label = cleanLabel(raw);
      const s = detectSubject(label);
      if (s && label.length <= 40 && !RE_COMMENT_HEAD.test(label)) { current = s; inComment = false; continue; }
      if (RE_COMMENT_HEAD.test(label)) {
        inComment = true;
        const rest = label.replace(RE_COMMENT_HEAD, '').replace(/^[\s:,-]+/, '');
        if (rest) comments.push(rest);
        continue;
      }
      if (inComment || (label.length > 30 && /[a-z]{3,}/i.test(label) && /[.!]$/.test(label))) { comments.push(label); continue; }
      unparsed.push(raw);
      continue;
    }
    const inCommentBefore: boolean = inComment;
    inComment = false;
    const before = cleanLabel(raw.slice(0, m.index));
    const after = cleanLabel(raw.slice(m.index + m.length));
    if (!before && !current) { unparsed.push(raw); continue; }
    // Een lange zin is een opmerking, ook als er "goed" of een getal in staat.
    // Uitzondering: een competentie ("Ik kan vlot optellen tot 100 … beheerst").
    const competence = RE_COMPETENCE_START.test(before) && wordCount(before) <= 16;
    // "Hij kan het nog niet." is een opmerking, geen beoordeling.
    if (/^(hij|zij|ze|je|jij|u|het|dat|dit|er)\b/i.test(before) && m.scale !== 'punten' && m.scale !== 'procent') { comments.push(cleanLabel(raw)); continue; }
    if ((wordCount(before) > 6 && !competence) || (inCommentBefore && m.scale !== 'punten' && m.scale !== 'procent' && !competence)) { comments.push(cleanLabel(raw)); inComment = inCommentBefore; continue; }
    // Een losse letter of +/- na één woordje zoals "W.O" is geen beoordeling.
    if ((m.scale === 'zg' || m.scale === 'letters' || m.scale === 'plusmin') && (before.match(/\p{L}/gu) ?? []).length < 3 && !detectSubject(before)) { unparsed.push(raw); continue; }
    // Past het label bij het huidige vak (bv. "Lezen van de klok" onder wiskunde)? Dan blijft het daar.
    const own: ReportSubject | null = !before ? null : current && subjectRe(current).test(before) ? current : detectSubject(before);
    let subject: ReportSubject;
    let part: string;
    if (own) {
      const isHead = !!HEAD_WORDS[own]?.test(before);
      subject = own;
      part = isHead ? '' : partFrom(before, own);
      // Spelling en lezen onder de kop Nederlands veranderen de kop niet.
      if (isHead && !(current === 'nederlands' && (own === 'spelling' || own === 'lezen'))) current = own;
    } else if (current) {
      subject = current;
      part = before;
    } else {
      subject = 'ander';
      part = before;
    }
    const tokens = raw.split(/\s+/);
    // Twee scores op één regel (bv. kolommen per periode): we nemen enkel de eerste en zeggen het eerlijk.
    const second = after ? matchScore(after) : null;
    const multi = !!second && (second.scale === 'punten' || second.scale === 'procent');
    const why = multi ? 'Er staan meerdere scores op deze regel; enkel de eerste is overgenomen.'
      : tokens.some((t) => lowConf.has(t)) ? 'Slecht leesbaar op de foto.'
      : subject === 'ander' ? 'Vak niet herkend.'
      : m.unsure ? (m.scale === 'punten' && (m.score ?? 0) > (m.max ?? 0) ? 'De score is groter dan het maximum.' : 'Cijfers of letters mogelijk verkeerd gelezen.')
      : undefined;
    const unsure = !!why;
    const lineComment = multi ? undefined : after ? after.slice(0, 200) : undefined;
    lines.push({ id: makeId(), subject, part: part.slice(0, 80), scale: m.scale, score: m.score, max: m.max, mark: m.mark, comment: lineComment, raw, unsure, why, confirmed: false });
  }
  return { lines, period, teacherComment: comments.join(' ').slice(0, 1000), unparsed };
}

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;
/** Een competentie begint meestal zo: "Ik kan …", "Kan …", "Kent …". */
const RE_COMPETENCE_START = /^(ik kan|ik ken|ik weet|kan|kent|weet|leest|schrijft|rekent|herkent|gebruikt|past)\b/i;
const subjectRe = (s: ReportSubject) => SUBJECT_KEYS.find(([k]) => k === s)![1];

/** "Wiskunde - breuken" of "Wiskunde breuken" → "breuken"; "Spelling" → "" (vak zelf). */
function partFrom(label: string, s: ReportSubject): string {
  if (HEAD_WORDS[s]?.test(label)) return '';
  const head = HEAD_WORDS[s];
  if (head) {
    const w = label.split(/\s+/);
    for (const n of [2, 1]) {
      if (w.length > n && head.test(w.slice(0, n).join(' '))) return w.slice(n).join(' ').replace(/^[-–]\s*/, '').trim();
    }
  }
  // Een onderdeel als "Getallenkennis" onder wiskunde.
  return label;
}

/** Een lege regel om handmatig in te vullen. */
export function emptyLine(subject: ReportSubject = 'wiskunde', makeId: () => string = nextId): ReportLine {
  return { id: makeId(), subject, part: '', scale: 'punten', raw: '', unsure: false, confirmed: true };
}

// ---------------------------------------------------------------------------
// Bewaard rapport en analyse
// ---------------------------------------------------------------------------

export type PlanStatus = 'voorgesteld' | 'goedgekeurd' | 'aangepast' | 'geweigerd';

export interface SchoolReport {
  id: string;
  childId: string;
  title: string;
  /** Periode zoals op het rapport (bv. "Kerstrapport"). */
  period: string;
  /** Datum van het rapport (YYYY-MM-DD), voor volgorde en evolutie. */
  date: string;
  lines: ReportLine[];
  /** Letterlijke opmerking van de leerkracht (enkel lokaal). */
  teacherComment: string;
  source: 'scan' | 'pdf' | 'manueel';
  /** Gemiddeld OCR-vertrouwen, ter info (geen foto wordt bewaard). */
  ocrConfidence?: number;
  plan?: { status: PlanStatus; topics: string[]; minutesPerWeek: number; decidedAt: string };
  createdAt: string;
  updatedAt: string;
}

export interface Finding { lineId: string; label: string; score: string; band: Band; text: string }
export interface Trend { label: string; from: string; to: string; direction: 'beter' | 'stabiel' | 'lager'; text: string }
export interface Recommendation {
  topic: string; // sleutel uit PREP_TOPICS
  label: string;
  /** gericht = onderdeel of opmerking noemt het; verkennen = enkel een algemene vakscore. */
  kind: 'gericht' | 'verkennen';
  reason: string;
  tables?: number[];
}
export interface ReportAnalysis {
  strengths: Finding[];
  attention: Finding[];
  trends: Trend[];
  recommendations: Recommendation[];
  /** Regels zonder bruikbare score (enkel getoond, niet geanalyseerd). */
  notAnalysed: string[];
  notes: string[];
}

/** Trefwoorden in onderdelen of opmerkingen → bestaande oefenonderwerpen. */
const TOPIC_KEYWORDS: [RegExp, string][] = [
  [/breuk|helft|kwart/i, 'rekenen:breuken'],
  [/deeltafel|delen|gedeeld/i, 'rekenen:deeltafels'],
  [/tafel|vermenigvuldig|maal/i, 'rekenen:tafels'],
  [/getallenkennis|getallen|getallenlijn|tientallen|honderdtallen|ordenen/i, 'rekenen:getallen'],
  [/hoofdrekenen/i, 'rekenen:hoofdrekenen'],
  [/cijferen/i, 'rekenen:cijferen'],
  [/bewerking|optellen|aftrekken|plus|min\b|brug/i, 'rekenen:plusmin'],
  [/klok|\buur\b|tijd lezen/i, 'rekenen:klok'],
  [/kalender|datum|maanden/i, 'rekenen:kalender'],
  [/geld|euro|betalen/i, 'rekenen:geld'],
  [/wegen|gewicht|kilogram/i, 'rekenen:wegen'],
  [/meten|metend|lengte|inhoud|liter|meter/i, 'rekenen:meten'],
  [/meetkunde|vormen|figuren|ruimtelijk/i, 'rekenen:meetkunde'],
  [/vraagstuk|toepassing|redactie|probleemoplossen/i, 'rekenen:vraagstukken'],
  [/logisch|strategie/i, 'rekenen:logisch'],
  [/begrijpend lezen|begrijpen/i, 'nederlands:begrijpend'],
  [/technisch lezen|vlot lezen|\bavi\b|leestempo|\blezen\b(?! van de klok)/i, 'nederlands:technisch'],
  [/dictee/i, 'nederlands:dictee'],
  [/spelling|schrijven van woorden|werkwoordspelling/i, 'nederlands:spelling'],
  [/woordenschat|woorden kennen/i, 'nederlands:woordenschat'],
  [/zinsbouw|zinnen maken/i, 'nederlands:zinsbouw'],
  [/grammatica|taalbeschouwing|woordsoorten/i, 'nederlands:grammatica'],
  [/verkeer/i, 'wo:verkeer'],
  [/dieren|planten/i, 'wo:dieren'],
  [/natuur|milieu/i, 'wo:natuur'],
  [/lichaam/i, 'wo:lichaam'],
  [/gezond/i, 'wo:gezondheid'],
  [/geschiedenis|vroeger|tijdlijn/i, 'wo:tijd'],
  [/aardrijkskunde|ruimte|kaart/i, 'wo:ruimte'],
  [/techniek/i, 'wo:techniek'],
  [/maatschappij/i, 'wo:maatschappij'],
  [/seizoen|weer/i, 'wo:seizoenen']
];

/** Verkenning bij enkel een algemene vakscore: een mix van basisonderwerpen. */
const EXPLORE: Partial<Record<ReportSubject, string[]>> = {
  wiskunde: ['rekenen:getallen', 'rekenen:plusmin', 'rekenen:tafels'],
  nederlands: ['nederlands:technisch', 'nederlands:spelling', 'nederlands:woordenschat'],
  spelling: ['nederlands:spelling'],
  lezen: ['nederlands:technisch', 'nederlands:begrijpend'],
  wo: ['wo:natuur', 'wo:verkeer']
};

const KNOWN_TOPICS = new Map(PREP_TOPICS.map((t) => [t.key, t.label]));
export const isKnownTopic = (k: string) => KNOWN_TOPICS.has(k);
export const topicLabel = (k: string) => KNOWN_TOPICS.get(k) ?? k;

export function topicsFor(text: string): string[] {
  const out: string[] = [];
  for (const [re, key] of TOPIC_KEYWORDS) if (re.test(text) && KNOWN_TOPICS.has(key) && !out.includes(key)) out.push(key);
  // "deeltafels" bevat "tafel": geen dubbele maaltafels als enkel delen bedoeld is.
  if (out.includes('rekenen:deeltafels') && out.includes('rekenen:tafels') && !/maal|vermenigvuldig|\btafels? van\b/i.test(text.replace(/deeltafels?/gi, ''))) out.splice(out.indexOf('rekenen:tafels'), 1);
  return out;
}

const STRONG_TEXT: Record<'sterk' | 'goed', string> = { sterk: 'Dit gaat heel goed.', goed: 'Dit gaat goed.' };
const ATTENTION_TEXT: Record<'groeit' | 'aandacht', string> = { groeit: 'Hier groeit je kind nog. Wat extra oefenen kan helpen.', aandacht: 'Hier kan rustig extra oefenen helpen. Bespreek het gerust met de leerkracht.' };

/** Sleutel om dezelfde regel in twee rapporten te herkennen. */
const lineKey = (l: ReportLine) => `${l.subject}|${l.part.trim().toLowerCase().replace(/\s+/g, ' ')}`;

/**
 * Analyse van één (door de ouder nagekeken) rapport, optioneel met het vorige
 * rapport voor de evolutie. Geen gemiddelden, geen diagnoses.
 */
export function analyzeReport(report: Pick<SchoolReport, 'lines' | 'teacherComment'>, previous?: Pick<SchoolReport, 'lines' | 'period' | 'date'>): ReportAnalysis {
  const strengths: Finding[] = [];
  const attention: Finding[] = [];
  const notAnalysed: string[] = [];
  const notes: string[] = [];
  for (const l of report.lines) {
    const b = lineProblem(l) ? null : bandOf(l);
    if (!b) { notAnalysed.push(lineLabel(l)); continue; }
    const f = { lineId: l.id, label: lineLabel(l), score: scoreText(l) };
    if (b === 'sterk' || b === 'goed') strengths.push({ ...f, band: b, text: STRONG_TEXT[b] });
    else attention.push({ ...f, band: b, text: ATTENTION_TEXT[b] });
  }
  const order: Record<Band, number> = { sterk: 0, goed: 1, groeit: 2, aandacht: 3 };
  strengths.sort((a, b) => order[a.band] - order[b.band]);
  attention.sort((a, b) => order[b.band] - order[a.band]);

  // Evolutie: enkel dezelfde regel met een vergelijkbare schaal.
  const trends: Trend[] = [];
  if (previous) {
    const prev = new Map(previous.lines.filter((l) => !lineProblem(l)).map((l) => [lineKey(l), l]));
    let skipped = 0;
    for (const l of report.lines) {
      if (lineProblem(l)) continue;
      const p = prev.get(lineKey(l));
      if (!p) continue;
      const a = toPercent(p), b = toPercent(l);
      let dir: Trend['direction'] | null = null;
      if (a !== null && b !== null) dir = b - a >= 5 ? 'beter' : a - b >= 5 ? 'lager' : 'stabiel';
      else if (p.scale === l.scale && toRank(p) && toRank(l)) {
        const d = toRank(l)!.rank - toRank(p)!.rank;
        dir = d > 0 ? 'beter' : d < 0 ? 'lager' : 'stabiel';
      } else { skipped++; continue; }
      const label = lineLabel(l);
      const text = dir === 'beter' ? `${label}: van ${scoreText(p)} naar ${scoreText(l)}. Mooie groei!`
        : dir === 'stabiel' ? `${label}: ongeveer hetzelfde als vorige keer (${scoreText(p)} → ${scoreText(l)}).`
        : `${label}: van ${scoreText(p)} naar ${scoreText(l)}. Een beetje extra aandacht kan helpen.`;
      trends.push({ label, from: scoreText(p), to: scoreText(l), direction: dir, text });
    }
    if (skipped) notes.push(`${skipped} onderdeel/onderdelen niet vergeleken: de beoordelingsschaal was anders dan op het vorige rapport.`);
  }

  // Oefenvoorstel.
  const recs: Recommendation[] = [];
  const add = (r: Recommendation) => {
    const ex = recs.find((x) => x.topic === r.topic);
    if (!ex) recs.push(r);
    else if (r.kind === 'gericht' && ex.kind === 'verkennen') Object.assign(ex, r);
    else if (r.tables?.length) ex.tables = [...new Set([...(ex.tables ?? []), ...r.tables])].sort((a, b) => a - b);
  };
  // 1. Opmerking van de leerkracht (meest concreet), bv. "moeite met de tafels van 6, 7 en 8".
  const comment = report.teacherComment ?? '';
  for (const sentence of comment.split(/(?<=[.!?])\s+/)) {
    if (!/moeite|oefen|aandacht|nog niet|lastig|moeilijk|herhal|werkpunt|kan beter|groeien/i.test(sentence)) continue;
    for (const t of topicsFor(sentence)) {
      const tables = t.endsWith('tafels') ? tablesFromTitle(sentence) : [];
      add({ topic: t, label: topicLabel(t), kind: 'gericht', reason: 'De leerkracht vermeldt dit in de opmerking.', tables: tables.length ? tables : undefined });
    }
  }
  // 2. Onderdelen met een lagere score.
  const byId = new Map(report.lines.map((l) => [l.id, l]));
  for (const f of attention) {
    const l = byId.get(f.lineId)!;
    if (SENSITIVE_SUBJECTS.has(l.subject)) continue;
    const specific = topicsFor(`${l.part} ${l.comment ?? ''}`);
    if (l.part && specific.length) {
      for (const t of specific) {
        const tables = t.endsWith('tafels') ? tablesFromTitle(`${l.part} ${l.comment ?? ''}`) : [];
        add({ topic: t, label: topicLabel(t), kind: 'gericht', reason: `Rapport: ${f.label} (${f.score}).`, tables: tables.length ? tables : undefined });
      }
    } else {
      // Enkel een algemene vakscore: geen specifieke zwakte afleiden.
      const ex = EXPLORE[l.subject];
      if (ex) for (const t of ex) add({ topic: t, label: topicLabel(t), kind: 'verkennen', reason: `Algemene score ${f.label} (${f.score}). Een korte verkenning toont wat al goed gaat en wat nog groeit.` });
      else notes.push(`${f.label}: hiervoor heeft de app geen passende oefeningen. Vraag de leerkracht gerust wat je thuis kan doen.`);
    }
  }
  // 3. Een dalende trend bij een onderdeel dat nog niet in de lijst staat.
  for (const t of trends.filter((x) => x.direction === 'lager')) {
    const l = report.lines.find((x) => lineLabel(x) === t.label);
    if (!l || SENSITIVE_SUBJECTS.has(l.subject) || !l.part) continue;
    for (const k of topicsFor(l.part)) if (!recs.some((r) => r.topic === k)) add({ topic: k, label: topicLabel(k), kind: 'gericht', reason: `Lager dan op het vorige rapport (${t.from} → ${t.to}).` });
  }
  const recommendations = [...recs.filter((r) => r.kind === 'gericht'), ...recs.filter((r) => r.kind === 'verkennen')].slice(0, 4);
  if (!report.lines.length) notes.push('Er zijn nog geen resultaten ingevuld.');
  return { strengths, attention, trends, recommendations, notAnalysed, notes };
}

/** Voorstel voor oefentijd: kort en haalbaar (5–15 minuten per keer). */
export function suggestedMinutesPerWeek(recs: Recommendation[]): number {
  if (!recs.length) return 0;
  return Math.min(60, 20 + recs.length * 10);
}

/**
 * Haalt gevoelige gegevens weg (levensbeschouwing en de vrije tekst van de
 * leerkracht). Gebruik dit vóór gegevens ooit het toestel verlaten
 * (sync, AI); vandaag gebeurt dat nergens.
 */
export function stripSensitive(r: SchoolReport): SchoolReport {
  return { ...r, teacherComment: '', lines: r.lines.filter((l) => !SENSITIVE_SUBJECTS.has(l.subject)).map((l) => ({ ...l, raw: '', comment: undefined })) };
}

/** Kies het meest recente rapport van vóór `report` (op datum). */
export function previousReport(all: SchoolReport[], report: Pick<SchoolReport, 'id' | 'date' | 'createdAt'>): SchoolReport | undefined {
  return all
    .filter((r) => r.id !== report.id && (r.date < report.date || (r.date === report.date && r.createdAt < report.createdAt)))
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))[0];
}
