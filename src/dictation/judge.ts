// Beoordeling van dicteewoorden. Getypt: exact vergelijken. Handschrift:
// enkel 'juist' als de herkenning zeker is; al de rest is 'twijfel' en wordt
// door het kind (oefenen) of een ouder (proefdictee) bevestigd. Nooit
// automatisch fout op basis van handschriftherkenning.
import { classifyError, editDistance, isCorrect, normalize } from '../spelling/spelling';
import type { DictationWordResult, OcrWord } from '../homework/types';

export const SURE_CONF = 75;

export function judgeTyped(expected: string, written: string): Pick<DictationWordResult, 'verdict' | 'categories' | 'checkedBy'> {
  if (!written.trim()) return { verdict: 'niet-gemaakt', categories: [], checkedBy: 'automatisch' };
  const ok = isCorrect(expected, written);
  return { verdict: ok ? 'juist' : 'fout', categories: ok ? [] : classifyError(expected, written), checkedBy: 'automatisch' };
}

export function judgeHandwriting(expected: string, ocr: string, conf: number): Pick<DictationWordResult, 'verdict' | 'categories' | 'suggestion' | 'ocrConf' | 'written' | 'checkedBy'> {
  const read = normalize(ocr.replace(/[|_~]/g, ''));
  if (!read) return { verdict: 'twijfel', categories: [], ocrConf: conf, written: '', suggestion: 'Ik kon niets lezen.' };
  if (isCorrect(expected, read) && conf >= SURE_CONF) return { verdict: 'juist', categories: [], ocrConf: conf, written: read, checkedBy: 'automatisch' };
  const cats = classifyError(expected, read);
  // Duidelijk gelezen, herkenbare spellingfout: 'mogelijk fout' (telt pas mee na bevestiging).
  if (!isCorrect(expected, read) && cats[0] && cats[0] !== 'andere' && conf >= SURE_CONF)
    return { verdict: 'mogelijk-fout', categories: cats, ocrConf: conf, written: read, suggestion: `Mogelijke fout (${cats.join(', ')}).`, checkedBy: 'automatisch' };
  const sug = isCorrect(expected, read) ? 'Lijkt juist, maar de letters zijn niet duidelijk genoeg.' : 'Twijfel: de letters zijn moeilijk te lezen.';
  return { verdict: 'twijfel', categories: [], ocrConf: conf, written: read, suggestion: sug };
}

/** Nog open: moet door kind (oefenen) of ouder (proefdictee) bevestigd worden. */
export const isOpen = (v: DictationWordResult['verdict']) => v === 'twijfel' || v === 'mogelijk-fout';

/**
 * Combineert de lokale herkenning met de controle van de AI (multimodaal).
 * AI 'correct' en gelezen tekst exact juist → juist. AI 'mogelijk-fout' →
 * mogelijk fout (nooit meteen fout). Alles anders → twijfel.
 */
export function mergeAiCheck(local: Pick<DictationWordResult, 'verdict' | 'categories' | 'suggestion' | 'ocrConf' | 'written' | 'checkedBy'>, ai: { expected: string; read: string; status: 'correct' | 'mogelijk-fout' | 'onzeker' } | undefined) {
  if (!ai) return local;
  const read = normalize(ai.read);
  if (ai.status === 'correct' && isCorrect(ai.expected, read)) return { ...local, verdict: 'juist' as const, written: read, categories: [], suggestion: undefined, checkedBy: 'ai' as const };
  if (ai.status === 'mogelijk-fout' && read && !isCorrect(ai.expected, read)) {
    const cats = classifyError(ai.expected, read);
    return { ...local, verdict: 'mogelijk-fout' as const, written: read, categories: cats, suggestion: `Mogelijke fout${cats[0] && cats[0] !== 'andere' ? ` (${cats.join(', ')})` : ''}.`, checkedBy: 'ai' as const };
  }
  return { ...local, verdict: 'twijfel' as const, written: read || local.written, categories: [], suggestion: 'Onzeker: een ouder kijkt dit na.', checkedBy: 'ai' as const };
}

/**
 * Koppelt herkende woorden van een foto van het schrift aan de woordenlijst,
 * in volgorde. Gebruikt de afstand tussen woorden; geeft per verwacht woord
 * de beste kandidaat (of niets).
 */
export function alignWords(expected: string[], words: OcrWord[]): (OcrWord | null)[] {
  const toks = words.filter((w) => /\p{L}/u.test(w.text)).map((w) => ({ ...w, text: w.text.replace(/^\d+[.)]?/, '').replace(/[.,;:]+$/, '') })).filter((w) => w.text);
  const out: (OcrWord | null)[] = [];
  let pos = 0;
  for (const e of expected) {
    let best = -1, bestD = Infinity;
    for (let j = pos; j < Math.min(toks.length, pos + 4); j++) {
      const d = editDistance(e.toLowerCase(), toks[j].text.toLowerCase()) / Math.max(e.length, 1);
      if (d < bestD) { bestD = d; best = j; }
    }
    if (best >= 0 && bestD <= 0.6) { out.push(toks[best]); pos = best + 1; }
    else out.push(null);
  }
  return out;
}
