// Franse voorleesstem. Is er geen Franse stem op het toestel, dan lezen we NIET
// voor met een Nederlandse stem (dat leert een verkeerde uitspraak aan).
import { useEffect, useState } from 'react';
import { speak } from '../../components/ui';

export function hasVoice(langPrefix: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  return window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(langPrefix.toLowerCase()));
}

/** Leest Franse tekst voor met fr-BE (of een andere Franse stem). Geeft false als dat niet kan. */
export function speakFrench(text: string): boolean {
  if (!hasVoice('fr')) return false;
  return speak(text, 'fr-BE');
}

/** true zodra er een Franse stem is (stemmen laden soms pas na een tijdje). */
export function useFrenchVoice(): boolean {
  const [ok, setOk] = useState(() => hasVoice('fr'));
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const s = window.speechSynthesis;
    const on = () => setOk(hasVoice('fr'));
    s.addEventListener?.('voiceschanged', on);
    return () => s.removeEventListener?.('voiceschanged', on);
  }, []);
  return ok;
}
