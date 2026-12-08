// Contract tussen de app en de Edge Function `coach`. Pure TypeScript zonder
// afhankelijkheden: wordt gebruikt door de app (Vite) én de server (Deno).

export const COACH_MODES = ['uitleg', 'hint', 'gesprek', 'vergelijkbaar', 'foto-lezen', 'leesvragen', 'woord-uitleg', 'voorbeeldzinnen', 'handschrift', 'arabisch-lezen'] as const;
export type AiMode = 'zuinig' | 'gebalanceerd' | 'extra';
export const AI_MODES: AiMode[] = ['zuinig', 'gebalanceerd', 'extra'];
export type CoachMode = (typeof COACH_MODES)[number];

export interface CoachTurn {
  role: 'kind' | 'coach';
  text: string;
}

export interface CoachRequest {
  mode: CoachMode;
  grade: 1 | 2 | 3 | 4 | 5 | 6;
  subject: 'rekenen' | 'nederlands' | 'wo' | 'arabisch' | 'onbekend';
  /** Gemaskeerde tekst van de oefening of leestekst (nooit namen). */
  exerciseText: string;
  /** Wat het kind nu zegt of vraagt (getypt of via spraak). */
  childMessage?: string;
  /** Laatste beurten (max. 10), enkel tekst. */
  history?: CoachTurn[];
  /** Hoeveel keer het kind al zelf probeerde (voor 'niet meteen het antwoord'). */
  attempts?: number;
  /** Enkel als de ouder 'foto's naar AI' toestond: base64 JPEG/PNG. */
  image?: { mime: 'image/jpeg' | 'image/png'; data: string };
  /** Woorden voor 'voorbeeldzinnen', 'woord-uitleg' of 'handschrift' (verwachte woorden). */
  words?: string[];
  /** Lokale id van het kinderprofiel (enkel voor kosten per kind). */
  childId?: string;
}

export interface CoachReply {
  /** Wat de coach zegt: korte, eenvoudige zinnen. */
  say: string;
  /** Kleine stappen (optioneel). */
  steps: string[];
  /** De coach vond het blad (deels) onleesbaar: vraag een betere foto. */
  needsBetterPhoto: boolean;
  unreadableParts: string[];
  /** Vraag hoorde niet bij school of leren. */
  offTopic: boolean;
  /** Het kind zei iets dat een volwassene moet weten (pijn, gevaar, verdriet). */
  safetyConcern: boolean;
  /** Vergelijkbare oefeningen (tekst). */
  similar: string[];
  /** Voor 'foto-lezen': de letterlijke tekst die de coach las. */
  recognizedText: string;
  /** Voor 'leesvragen': begripsvragen. */
  questions: string[];
  /** Voor 'voorbeeldzinnen': per woord een zin. */
  sentences: { word: string; sentence: string }[];
  /** Voor 'handschrift': per verwacht woord wat er staat en hoe zeker. */
  wordChecks: { expected: string; read: string; status: 'correct' | 'mogelijk-fout' | 'onzeker' }[];
}

export interface CoachResponse {
  ok: true;
  reply: CoachReply;
  usage: { model: string; inputTokens: number; outputTokens: number; costEur: number; monthCostEur: number; monthBudgetEur: number; estimated: true };
}
export interface CoachError {
  ok: false;
  code: 'geen-toestemming' | 'budget-op' | 'limiet' | 'ongeldig' | 'niet-aangemeld' | 'dienst-fout' | 'geweigerd' | 'niet-ingesteld' | 'sleutel-fout' | 'tegoed-op';
  message: string;
}

export const LIMITS = {
  exerciseText: 6000,
  childMessage: 600,
  historyTurns: 10,
  turnText: 1200,
  imageBytes: 1_600_000,
  words: 40
} as const;

/** JSON-schema voor de gestructureerde uitvoer van het model. */
export const REPLY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['say', 'steps', 'needsBetterPhoto', 'unreadableParts', 'offTopic', 'safetyConcern', 'similar', 'recognizedText', 'questions', 'sentences', 'wordChecks'],
  properties: {
    say: { type: 'string' },
    steps: { type: 'array', items: { type: 'string' } },
    needsBetterPhoto: { type: 'boolean' },
    unreadableParts: { type: 'array', items: { type: 'string' } },
    offTopic: { type: 'boolean' },
    safetyConcern: { type: 'boolean' },
    similar: { type: 'array', items: { type: 'string' } },
    recognizedText: { type: 'string' },
    questions: { type: 'array', items: { type: 'string' } },
    sentences: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: ['word', 'sentence'], properties: { word: { type: 'string' }, sentence: { type: 'string' } } }
    },
    wordChecks: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: ['expected', 'read', 'status'], properties: { expected: { type: 'string' }, read: { type: 'string' }, status: { type: 'string', enum: ['correct', 'mogelijk-fout', 'onzeker'] } } }
    }
  }
} as const;
