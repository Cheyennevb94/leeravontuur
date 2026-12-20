// Types voor versie 4.0: huiswerkscanner, coach, dictee, spellingtrainer,
// leescoach en AI-gebruik. Opgeslagen in IndexedDB v3 (zie src/db/db.ts).
import type { Grade } from '../domain/types';

export type HwSubject = 'rekenen' | 'nederlands' | 'wo' | 'arabisch' | 'onbekend';

/** Eén herkend woord met vertrouwen (0-100) en positie op de pagina. */
export interface OcrWord {
  text: string;
  conf: number;
  bbox?: { x0: number; y0: number; x1: number; y1: number };
}
export interface OcrResult {
  text: string;
  confidence: number; // gemiddelde 0-100
  words: OcrWord[];
  lang: string;
  engine: 'tesseract' | 'pdf-tekst' | 'ai' | 'manueel';
}

/** Een gescande pagina. Foto's zijn tijdelijk en worden automatisch gewist. */
export interface ScanPage {
  id: string;
  childId: string;
  scanId: string;
  index: number;
  image?: Blob; // bewerkte afbeelding; verdwijnt na expiresAt
  ocr?: OcrResult;
  createdAt: string;
  expiresAt: string;
}

export interface Exercise {
  id: string;
  text: string; // gecontroleerde tekst van één oefening
  /** Opdrachtzin die bij deze som hoort (bv. "Reken uit."). */
  instruction?: string;
  kind: 'som' | 'tekst' | 'arabisch' | 'woordenlijst';
  /** 20/12: fijner schoolvak per opdracht (gemengde werkbladen). Ontbreekt bij oudere records. */
  area?: import('./classify').HwArea;
  /** Onderwerp binnen het vak, bv. 'deeltafels', 'kloklezen', 'ei of ij'. */
  topic?: string;
  /** Leestekst waar deze vraag bij hoort (begrijpend lezen). */
  context?: string;
  /** true als het kind of de ouder het vak zelf koos (niet geraden). */
  areaConfirmed?: boolean;
  /** Antwoord dat de AI voorstelde, enkel bewaard als het programmatisch klopt. */
  aiCheckedAnswer?: string;
  /** Uitleg en hints die de AI bij het lezen van de foto gaf (gevalideerd). */
  aiHelp?: { explanation: string; hints: string[] };
}

/** Een huiswerkopdracht na controle door het kind of de ouder. */
export interface Homework {
  id: string;
  childId: string;
  title: string;
  subject: HwSubject;
  subjectGuess: HwSubject;
  /** 20/12: alle vakken op het blad (gemengd werkblad). */
  areas?: import('./classify').HwArea[];
  text: string; // gecontroleerde tekst (geen foto)
  exercises: Exercise[];
  createdAt: string;
  source: 'scan' | 'pdf' | 'manueel' | 'gsm';
  /** Statistiek per oefening: hints, zelfstandig, juist. */
  progress: Record<string, { hints: number; solo: boolean; done: boolean; aiCalls: number }>;
  updatedAt: string;
}

export interface WordItem {
  id: string;
  text: string;
  sentence?: string; // voorbeeldzin (van ouder of school)
}
export interface WordList {
  id: string;
  childId: string;
  title: string;
  week: string; // ISO-week, bv. 2026-W50
  testDate?: string; // datum van het schooldictee
  words: WordItem[];
  source: 'foto' | 'pdf' | 'manueel' | 'gsm' | 'ingebouwd';
  createdAt: string;
  updatedAt: string;
}

export type DictationMode = 'woorden' | 'zinnen-met-woord' | 'volledige-zinnen' | 'moeilijke-woorden' | 'persoonlijke-herhaling' | 'proef' | 'oefen';
export type AnswerMethod = 'typen' | 'tablet' | 'papier';
/** juist = correct; mogelijk-fout = herkenning leest duidelijk een andere spelling (nog te bevestigen); twijfel = onzeker, oudercontrole. */
export type WordVerdict = 'juist' | 'fout' | 'mogelijk-fout' | 'twijfel' | 'niet-gemaakt';

export interface DictationWordResult {
  wordId: string;
  expected: string;
  written?: string; // wat het kind (volgens typen of herkenning) schreef
  verdict: WordVerdict;
  /** Hoe zeker de herkenning is (enkel bij tablet/papier). */
  ocrConf?: number;
  checkedBy?: 'automatisch' | 'ai' | 'kind' | 'ouder';
  /** Verwijzing naar een tijdelijke uitsnede van het handschrift (store 'scans'). */
  cropId?: string;
  /** Mogelijke spellingcategorie volgens de herkenning (nog niet bevestigd). */
  suggestion?: string;
  hints: number;
  categories: string[]; // spellingcategorieën van de fout
}
export interface DictationResult {
  id: string;
  childId: string;
  listId: string;
  mode: DictationMode;
  /** proef = zonder hulp en zonder spelling te tonen; oefen = met hulp en meteen feedback */
  support: 'proef' | 'oefen';
  method: AnswerMethod;
  at: string;
  seconds: number;
  words: DictationWordResult[];
  /** true zolang een ouder twijfelgevallen nog moet nakijken. */
  needsParentCheck: boolean;
}

/** Persoonlijke spellingtrainer: één item per woord dat moeilijk was. */
export interface SpellingItem {
  id: string; // `${childId}:${woord}`
  childId: string;
  word: string;
  categories: string[];
  box: number; // Leitner 0..4
  due: string;
  lapses: number;
  correctStreak: number;
  lastWrong?: string;
  history: { at: string; ok: boolean }[];
  /** 7.0: tijdstip van de laatste wijziging (voor synchronisatie). */
  updatedAt?: string;
}

export interface ReadingSession {
  id: string;
  childId: string;
  title: string;
  at: string;
  sentences: number;
  readAloud: number; // zinnen zelf hardop gelezen
  flaggedWords: string[]; // mogelijke leesfouten (nooit automatisch fout)
  practicedWords: string[];
  questionsAnswered: number;
  seconds: number;
}

export interface PlannedTest {
  id: string;
  childId: string;
  title: string;
  subject: HwSubject;
  date: string;
  wordListId?: string;
  homeworkId?: string;
  note?: string;
  /** 7.0: gekozen leerstof, 'vak:onderwerp' (zie PREP_TOPICS). */
  topic?: string;
  /** 7.0: tafels voor deze toets (bv. [2, 5]). Leeg = afleiden uit de titel. */
  tables?: number[];
  updatedAt: string;
}

/** Lokaal logboek van AI-oproepen (kosten zoals de server ze meldt). */
export interface AiUsage {
  id: string;
  childId?: string;
  at: string;
  kind: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costEur: number;
}

/** Coachsessie: wat er gebeurde, zonder volledige gesprekken permanent te bewaren. */
export interface CoachSession {
  id: string;
  childId: string;
  homeworkId?: string;
  subject: HwSubject;
  at: string;
  seconds: number;
  hints: number;
  solvedSolo: number;
  solvedWithHelp: number;
  aiCalls: number;
  spoken: boolean;
}

export interface HwSettings {
  key: 'hw-settings';
  /** Ouder gaf toestemming voor de online AI-coach (AVG art. 8: ouder beslist onder 13 jaar). */
  aiConsent: boolean;
  aiConsentAt?: string;
  /** Foto's mogen naar de AI-dienst (anders enkel gemaskeerde tekst). */
  photosToAi: boolean;
  /** Online spraakherkenning toestaan (Chrome kan audio naar Google sturen). */
  onlineSpeech: boolean;
  /** Dagen dat een huiswerkfoto lokaal blijft (0 = meteen na herkenning wissen). */
  photoRetentionDays: number;
  monthlyBudgetEur: number;
  dailyAiLimit: number;
  speechRate: number; // 0.5 .. 1.3
  voiceURI?: string;
  conversationMode: boolean;
  /** AI-stand: zuinig, gebalanceerd (standaard) of extra ondersteuning. */
  aiMode: 'zuinig' | 'gebalanceerd' | 'extra';
  /** 7.0: ouder zette volledige synchronisatie van voortgang tussen toestellen aan. */
  fullSync?: boolean;
  /**
   * Audit 8/12: schoolrapporten mee synchroniseren (gevoelig). Standaard UIT;
   * enkel als de ouder dit uitdrukkelijk aanzet. Nooit godsdienst/zedenleer of
   * de vrije tekst van de leerkracht.
   */
  syncReports?: boolean;
  /** true als de instellingen uit de cloud komen (gekoppelde tablet): beheer op de gsm. */
  cloudManaged?: boolean;
}

export const DEFAULT_HW_SETTINGS: HwSettings = {
  key: 'hw-settings',
  aiConsent: false,
  photosToAi: false,
  onlineSpeech: false,
  photoRetentionDays: 3,
  // Audit 8/12: € 0 tot de ouder zelf een budget kiest (max. € 2).
  monthlyBudgetEur: 0,
  dailyAiLimit: 40,
  speechRate: 0.85,
  conversationMode: false,
  aiMode: 'gebalanceerd'
};

export type { Grade };
