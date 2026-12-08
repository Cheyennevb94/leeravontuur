// Franse voorleesstem. Is er geen Franse stem op het toestel, dan lezen we NIET
// voor met een Nederlandse stem (dat leert een verkeerde uitspraak aan).
import { useEffect, useState } from 'react';
import { speak } from '../../components/ui';
import { availableVoices, loadVoices } from '../../speech/tts';

export function hasVoice(langPrefix: string): boolean {
  // Zelfde taalherkenning als de Stemstudio (fr_BE, FR-be … tellen mee).
  return availableVoices(langPrefix).length > 0;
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
    let alive = true;
    const on = () => { if (alive) setOk(hasVoice('fr')); };
    s.addEventListener?.('voiceschanged', on);
    loadVoices(5000).then(on); // Android meldt 'voiceschanged' niet altijd
    return () => { alive = false; s.removeEventListener?.('voiceschanged', on); };
  }, []);
  return ok;
}
