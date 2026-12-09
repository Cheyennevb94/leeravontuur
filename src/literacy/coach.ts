// Lumi als geduldige coach in het atelier (pure logica, getest).
// - Eén vraag tegelijk, Lumi wacht: geen klok, geen automatische overgang.
// - 1ste keer niet juist: een tip en (bij keuzes) één keuze minder.
// - 2de keer: een andere uitlegmethode (klanken, lettergrepen of een prent).
// - 3de keer: samen doen; de opdracht komt later in de sessie nog eens terug.
// - Moe of moeilijk: Lumi stelt een pauze voor; de voortgang blijft bewaard.
// Nooit: negatieve opmerkingen, strafpunten, vergelijkingen met anderen of
// zinnen die het kind afhankelijk maken van Lumi.
import { syllables } from './syllables';
import type { AtelierTask, ExplainMethod } from './types';
import type { LumiMood } from '../components/art/Lumi';

export interface CoachStep {
  mood: LumiMood;
  message: string;
  /** Andere uitlegmethode tonen. */
  method?: ExplainMethod;
  /** Eén keuze weghalen (meerkeuze). */
  reduce?: boolean;
  /** Samen doen: het antwoord tonen en later opnieuw oefenen. */
  together?: boolean;
}

export const PRAISE = ['Goed zo!', 'Knap gedaan!', 'Ja, dat klopt!', 'Mooi gewerkt!', 'Super, dat is juist!', 'Netjes!'];
export const PRAISE_EFFORT = ['Goed dat je bleef proberen!', 'Je hebt doorgezet. Knap!', 'Stap voor stap gelukt!'];

export function praise(seed: number, afterTries: boolean): string {
  const list = afterTries ? PRAISE_EFFORT : PRAISE;
  return list[Math.abs(seed) % list.length];
}

/** Welke andere manier van uitleggen past bij deze opdracht? */
export function otherMethod(task: AtelierTask): ExplainMethod {
  const w = task.focusWord;
  if (!w) return 'beeld';
  if (task.module === 'lettergrepen' || task.module === 'regels' || task.module === 'dubbel' || task.module === 'klinkers') return syllables(w).length > 1 ? 'lettergrepen' : 'klanken';
  return 'klanken';
}

export function coachAfterWrong(task: AtelierTask, wrongCount: number): CoachStep {
  if (wrongCount <= 1) return { mood: 'denkt', message: `Bijna! ${task.hint}`, reduce: task.kind === 'choice' };
  if (wrongCount === 2) {
    const method = otherMethod(task);
    const how = method === 'klanken' ? 'Kijk: ik hak het woord in klanken.' : method === 'lettergrepen' ? 'Kijk: ik verdeel het woord in lettergrepen.' : 'Kijk naar het voorbeeld.';
    return { mood: 'denkt', message: `Ik leg het op een andere manier uit. ${how}`, method, reduce: task.kind === 'choice' };
  }
  return { mood: 'rustig', message: `We doen het samen. ${task.explain} Straks oefenen we dit nog een keer.`, together: true };
}

export const START_MESSAGE = 'Neem je tijd. Ik wacht op je.';
export const TIRED_MESSAGE = 'Fijn dat je het zegt. Zullen we even pauzeren? Alles wat je deed, is bewaard. Je kunt later verder waar je was.';
export const HARD_MESSAGE = 'Dat mag! Moeilijke dingen leer je stap voor stap. Wil je het samen doen, of eerst even pauzeren?';
export const PAUSE_MESSAGE = 'Je pauze is bewaard. Tot straks!';

/** Woorden die Lumi nooit gebruikt (getest op alle coachzinnen). */
export const NEVER_SAY = [/\bfout\b/i, /\bslecht/i, /\bdom\b/i, /\bjammer\b/i, /\bsneller\b/i, /\bandere kinderen\b/i, /\bstraf/i, /\bteleurgesteld/i, /\bzonder mij\b/i, /\bik heb je nodig\b/i];
