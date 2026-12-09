// Aangepaste werkboeken (deel 4, punt 8): de ouder kiest zelf welke aanpassingen.
// Pure functies (getest). Lettertypes en kleuren zijn een comfortkeuze, geen behandeling.
import { syllabifyText } from '../literacy/syllables';

export type WorkbookFont = 'standaard' | 'arial' | 'verdana' | 'opendyslexic';

export interface Adaptations {
  /** Aangepaste versie aan? Uit = het gewone werkboek, ongewijzigd. */
  on: boolean;
  font: WorkbookFont;
  /** Grotere letters (ca. 16 pt). */
  large: boolean;
  /** Meer regelafstand, letter- en woordafstand, en ruimere schrijflijnen. */
  spacious: boolean;
  /** Korte instructies: enkel de eigenlijke vraag, uitleg in 1 zin. */
  shortInstructions: boolean;
  /** Lettergrepen markeren in instructies en leesteksten (niet in antwoordopties). */
  syllables: boolean;
  /** Antwoordbladen apart: per week een eigen blad, achteraan. */
  separateAnswers: boolean;
  /** Zwart-wit afdrukken (geen kleurvlakken). */
  blackWhite: boolean;
  /** Eigen lees- en spellingwoorden (bv. uit de woordenlijst van school). */
  personalWords: string[];
}

export const NO_ADAPTATIONS: Adaptations = { on: false, font: 'standaard', large: false, spacious: false, shortInstructions: false, syllables: false, separateAnswers: false, blackWhite: false, personalWords: [] };
export const DYSLEXIA_PRESET: Adaptations = { on: true, font: 'arial', large: true, spacious: true, shortInstructions: true, syllables: true, separateAnswers: true, blackWhite: true, personalWords: [] };

export const FONT_STACK: Record<WorkbookFont, string> = {
  standaard: 'inherit',
  arial: 'Arial, Helvetica, sans-serif',
  verdana: 'Verdana, Geneva, sans-serif',
  opendyslexic: "'OpenDyslexic', Arial, sans-serif"
};
export const FONT_LABEL: Record<WorkbookFont, string> = { standaard: 'Standaard', arial: 'Arial', verdana: 'Verdana', opendyslexic: 'OpenDyslexic' };

const MAX_PERSONAL = 20;

/** Eigen woorden opschonen: enkel letters, koppelteken en spatie; max. 20 woorden van max. 30 tekens. */
export function cleanPersonalWords(words: string[]): string[] {
  const out: string[] = [];
  for (const raw of words) {
    const w = raw.normalize('NFC').replace(/[^\p{L}\s'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (w && !out.some((x) => x.toLowerCase() === w.toLowerCase())) out.push(w);
    if (out.length >= MAX_PERSONAL) break;
  }
  return out;
}

/** Aanpassingen uit de adresbalk (voor scripts/make-pdfs.mjs): ?aangepast=1&font=opendyslexic&woorden=trein,klein */
export function adaptFromParams(p: URLSearchParams): Adaptations {
  if (p.get('aangepast') !== '1') return NO_ADAPTATIONS;
  const flag = (k: string) => p.get(k) !== '0';
  const font = p.get('font') as WorkbookFont | null;
  return {
    on: true,
    font: font && font in FONT_STACK ? font : 'arial',
    large: flag('groot'), spacious: flag('ruim'), shortInstructions: flag('kort'), syllables: flag('grepen'),
    separateAnswers: flag('antwoorden'), blackWhite: flag('zw'),
    personalWords: cleanPersonalWords((p.get('woorden') ?? '').split(','))
  };
}

/**
 * Korte instructie: bij meerdere zinnen blijft enkel de (laatste) vraagzin over.
 * Zonder vraagzin blijft de opdracht ongewijzigd (nooit betekenis weglaten).
 */
export function shortInstruction(prompt: string): string {
  const parts = prompt.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [prompt];
  if (parts.length <= 1) return prompt;
  const q = parts.filter((s) => s.endsWith('?')).at(-1);
  return q ?? prompt;
}

/** Eerste zin van een uitleg. */
export function firstSentence(text: string): string {
  return /^[^.!?]*[.!?]/.exec(text)?.[0] ?? text;
}

/** Tekst met lettergreepmarkering (·) voor woorden met meer dan één lettergreep. Arabisch blijft ongemoeid. */
export function markSyllables(text: string, sep = '·'): string {
  if (/[؀-ۿ]/.test(text)) return text;
  return syllabifyText(text).map((t) => t.parts.join(sep)).join('');
}
