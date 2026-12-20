// Kerntypes van Mijn Leeravontuur. Wijzigingen aan opgeslagen types vereisen
// een migratie in src/db/migrations.ts (zie CLAUDE.md).

export type { SupportSettings } from './support';
export type Grade = 1 | 2 | 3 | 4 | 5 | 6;
export type Subject = 'rekenen' | 'nederlands' | 'wo' | 'arabisch';
export type ThemeId =
  | 'regenboog'
  | 'vlinder'
  | 'ruimte'
  | 'dino'
  | 'voetbal'
  | 'oceaan'
  | 'natuur'
  | 'magie'
  | 'geometrie';

export type AvatarKind = 'jongen' | 'meisje' | 'eigen';
export type PracticeMode = 'rustig' | 'normaal' | 'uitdaging';

export interface A11ySettings {
  largeText: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  simpleScreens: boolean;
  readAloud: boolean;
  /** 8.0: donkere modus, enkel als expliciete keuze. Optioneel: oude profielen = licht (geen migratie nodig). */
  darkMode?: boolean;
}

export interface ChildProfile {
  id: string;
  name: string; // voornaam of bijnaam
  age: number;
  grade: Grade;
  /**
   * accessories: ids uit ACCESSORY_ART (v2). parts: SVG-avatar (v2).
   * look (v5, 8.0): volledig uiterlijk (3D/2D-avatar, kleren, kostuum, huisdier), zie domain/avatar.ts.
   * De oude velden blijven staan; look is de bron zodra die bestaat. Geen look = emoji-avatar.
   */
  avatar: { kind: AvatarKind; emoji: string; accessories: string[]; parts?: { skin: number; hair: number; hairColor: number; shirt: number; eyes: number }; look?: import('./avatar').AvatarLook;
    /** Herontwerp 13/12: gekozen avatarstijl. Leeg = de vertrouwde (klassieke) figuur; enkel het kind/de ouder kiest zelf. */
    style?: 'held' | 'verhaal' | 'cartoon' | 'fantasie' };
  practiceMode: PracticeMode;
  favoriteColors: string[];
  favoriteThemes: ThemeId[];
  theme: ThemeId;
  arabicLevel: number; // 0..ARABIC_LEVELS-1, onafhankelijk van het leerjaar
  arabicEnabled: boolean;
  a11y: A11ySettings;
  dailyMinutesGoal: number; // instelbare oefentijd
  programStart: string; // ISO-datum: programma start op elke datum
  pausedWeeks: number[]; // vakantie- en rustweken die ouders overslaan (enkel bij weekMode 'eigen')
  /** v3 (7.0): 'schooljaar' = leerweek volgt de Vlaamse schoolkalender vanaf 1 september; 'eigen' = eigen tempo vanaf programStart. */
  weekMode?: 'schooljaar' | 'eigen';
  /** v3 (7.0): schoolspecifieke vrije dagen (studiedagen, facultatieve vrije dagen) die de ouder toevoegt. */
  schoolDays?: import('./schoolCalendar').Period[];
  /** v4 (7.0): levensbeschouwelijk vak op school. Gevoelig (AVG art. 9): blijft op het toestel, nooit in sync of AI. Islamitische kaartjes volgen arabicEnabled. */
  schoolCourse?: import('../content/religions/courses').CourseChoice;
  /** 7.0: afgesloten schooljaren (overgang bevestigd door de ouder). */
  schoolYears?: import('./transition').ArchivedYear[];
  /** v3.1, optioneel: weekplanning door ouder gekozen (0 = maandag). */
  plan?: { lessonDays: number[]; arabicDays: number[] };
  /**
   * Deel 4 (8/12/2026), optioneel: persoonlijke leerondersteuning (leesmodus, rekenhulp,
   * concentratie, prikkels, schrijven, comfort). Allemaal standaard uit, zonder diagnose.
   * Gevoelig gegeven: gaat mee in back-up en gezinssync, NOOIT naar de AI-coach. Zie domain/support.ts.
   */
  support?: import('./support').SupportSettings;
  /** v3.1, optioneel: stickerbord. Sleutel = plek 0..11, waarde = stickerindex. */
  stickerBoard?: Record<number, number>;
  gradeHistory: { grade: Grade; from: string }[];
  createdAt: string;
  /** 7.0: laatste wijziging (synchronisatie: nieuwste wint). */
  updatedAt?: string;
  schemaVersion: number;
}

export type QuestionKind = 'choice' | 'input' | 'order' | 'clock' | 'numberline' | 'listen';

export interface BaseQuestion {
  id: string; // stabiel en uniek binnen het programma
  kind: QuestionKind;
  subject: Subject;
  goal: string; // id van leerdoel uit curriculum-mapping
  prompt: string;
  hint: string;
  explain: string; // vriendelijke uitleg na een fout
  difficulty: 1 | 2 | 3;
  visual?: string; // emoji of korte visuele ondersteuning
  speak?: string; // tekst die voorgelezen wordt (luisteroefeningen, dictee)
  rtl?: boolean;
  needsReview?: boolean; // markering voor controle door bevoegde leerkracht
}

export interface ChoiceQuestion extends BaseQuestion {
  kind: 'choice' | 'listen';
  options: string[];
  answer: string;
}
export interface InputQuestion extends BaseQuestion {
  kind: 'input';
  answer: string;
  accept?: string[];
  inputMode: 'numeric' | 'text';
}
export interface OrderQuestion extends BaseQuestion {
  kind: 'order';
  tokens: string[]; // geschudde volgorde
  answer: string[]; // juiste volgorde
}
export interface ClockQuestion extends BaseQuestion {
  kind: 'clock';
  hours: number; // 1..12
  minutes: number; // 0..55, stappen van 5
}
export interface NumberLineQuestion extends BaseQuestion {
  kind: 'numberline';
  min: number;
  max: number;
  step: number;
  answer: number;
}
export type Question = ChoiceQuestion | InputQuestion | OrderQuestion | ClockQuestion | NumberLineQuestion;

export type WeekKind = 'start-evaluatie' | 'les' | 'herhaling' | 'rust' | 'eind-evaluatie';

export interface Lesson {
  id: string; // g2-w01-l1
  grade: Grade;
  week: number; // 1..52
  index: number; // 1..4
  subject: Subject;
  title: string;
  goals: string[];
  minutes: number; // 5..10
  intro: string;
  questions: Question[];
  creative?: string; // creatieve of bewegingsopdracht
}

export interface Week {
  grade: Grade;
  week: number;
  kind: WeekKind;
  month: number; // programmamaand 1..12
  title: string;
  weekGoal: string;
  lessons: Lesson[];
}

export interface Attempt {
  id: string; // `${childId}:${lessonId}:${questionId}:${sessionId}`
  childId: string;
  lessonId: string;
  questionId: string;
  subject: Subject;
  goal: string;
  correct: boolean;
  firstTry: boolean;
  hintsUsed: number;
  tries: number;
  ms: number;
  at: string;
  /** Deel 4, optioneel: gebruikte ondersteuning (bv. 'voorgelezen', 'lettergrepen'). Telt nooit mee voor XP, munten of juist/fout. */
  support?: string[];
}

export interface LessonResult {
  id: string; // `${childId}:${lessonId}:${sessionId}`
  childId: string;
  lessonId: string;
  subject: Subject;
  sessionId: string;
  correctFirstTry: number;
  correctAfterHint: number;
  /** v3.1: juist na meerdere pogingen, zonder hint. Oudere resultaten: undefined. */
  correctAfterRetry?: number;
  mode?: PracticeMode;
  total: number;
  seconds: number;
  tiredness?: 'fris' | 'beetje-moe' | 'moe';
  at: string;
}

export type LedgerKind = 'xp' | 'coins';
export interface LedgerEntry {
  id: string; // idempotentiesleutel: dezelfde gebeurtenis schrijft nooit twee keer
  childId: string;
  kind: LedgerKind;
  amount: number; // xp altijd >= 0; munten kunnen negatief zijn (uitgaven)
  reason: string;
  at: string;
}

export interface RewardItem {
  id: string;
  title: string;
  emoji: string;
  price: number;
  type: 'digitaal' | 'echt';
  active: boolean;
  childIds: string[] | 'all';
}

export type RequestStatus = 'aangevraagd' | 'goedgekeurd' | 'geweigerd';
export interface RewardRequest {
  id: string;
  childId: string;
  rewardId: string;
  title: string;
  price: number;
  status: RequestStatus;
  at: string;
  decidedAt?: string;
}

export interface ReviewItem {
  id: string; // `${childId}:${questionId}`
  childId: string;
  questionId: string;
  lessonId: string;
  box: number; // Leitner-doos 0..4
  due: string; // ISO-datum
  lapses: number;
  /** 7.0: laatste wijziging (voor synchronisatie). */
  updatedAt?: string;
}

export interface ParentSettings {
  id: 'parent';
  pinHash?: string;
  pinSalt?: string;
  pinIterations?: number;
  failedAttempts: number;
  lockedUntil?: string;
  rewards: RewardItem[];
}

/** Inhoud die een bevoegde leerkracht moet goedkeuren voor kinderen ze zien. */
export type ReviewStatus = 'concept' | 'goedgekeurd' | 'afgekeurd';
export interface ReviewedContent {
  id: string; // bv. surah-112, story-yunus, audio-letter-ب
  type: 'soera-tekst' | 'verhaal' | 'audio-letter' | 'audio-recitatie' | 'lbv-kaart';
  title: string;
  text?: string; // soera-tekst of verhaal
  translation?: string; // Nederlandse betekenis
  mediaId?: string; // verwijzing naar audio in store 'media'
  source: string; // bronvermelding
  license: string; // gebruiksrechten
  status: ReviewStatus;
  reviewer?: string;
  reviewNote?: string;
  updatedAt: string;
  reviewedAt?: string;
}
export interface MediaItem {
  id: string;
  mime: string;
  blob: Blob;
  createdAt: string;
}
