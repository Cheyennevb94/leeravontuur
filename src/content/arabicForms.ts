// Lettervormen via de tatweel (ـ): de browser (en Chrome-PDF) kiest zelf de
// juiste verbonden vorm. We schrijven dus geen vormen met de hand.
import type { ArabicLetter } from './arabicData';

const T = 'ـ';
export interface LetterForms { los: string; begin: string; midden: string; eind: string }

export function letterForms(l: ArabicLetter): LetterForms {
  return {
    los: l.ch,
    begin: l.connectsLeft ? l.ch + T : l.ch,
    midden: l.connectsLeft ? T + l.ch + T : T + l.ch,
    eind: T + l.ch
  };
}
