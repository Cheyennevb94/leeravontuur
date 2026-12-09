// "Pauze en later verder" (Deel 4, vermoeidheid): waar het kind in een les
// stopte, lokaal op dit toestel (localStorage), hoogstens 3 dagen. De pogingen
// zelf staan al in de database; hier staat enkel de plaats in de les.
// Bevat geen namen of antwoorden en gaat nergens naartoe.

export interface LessonPause {
  v: 1;
  sessionId: string;
  i: number;
  mode: 'rustig' | 'normaal' | 'uitdaging';
  tired?: 'fris' | 'beetje-moe' | 'moe';
  stats: { first: number; retry: number; hint: number };
  bonusRight: number;
  at: string;
}

const MAX_AGE_MS = 3 * 24 * 3600 * 1000;
const key = (childId: string, lessonId: string) => `lv-les-pauze:${childId}:${lessonId}`;
const nat = (x: unknown, max = 999) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max;

/** Strikte controle; ongeldig of te oud → null. */
export function parsePause(raw: string | null, now = Date.now()): LessonPause | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<LessonPause>;
    const st = p.stats as LessonPause['stats'] | undefined;
    if (p.v !== 1 || typeof p.sessionId !== 'string' || !/^[\w-]{1,64}$/.test(p.sessionId) || !nat(p.i, 50)) return null;
    if (!['rustig', 'normaal', 'uitdaging'].includes(p.mode as string)) return null;
    if (p.tired !== undefined && !['fris', 'beetje-moe', 'moe'].includes(p.tired)) return null;
    if (!st || !nat(st.first) || !nat(st.retry) || !nat(st.hint) || !nat(p.bonusRight)) return null;
    const t = Date.parse(String(p.at));
    if (!Number.isFinite(t) || now - t > MAX_AGE_MS || t - now > 60_000) return null;
    return { v: 1, sessionId: p.sessionId, i: p.i!, mode: p.mode!, tired: p.tired, stats: { first: st.first, retry: st.retry, hint: st.hint }, bonusRight: p.bonusRight!, at: p.at! };
  } catch {
    return null;
  }
}

export function loadPause(childId: string, lessonId: string): LessonPause | null {
  try { return parsePause(localStorage.getItem(key(childId, lessonId))); } catch { return null; }
}

export function savePause(childId: string, lessonId: string, p: Omit<LessonPause, 'v' | 'at'>) {
  try { localStorage.setItem(key(childId, lessonId), JSON.stringify({ v: 1, ...p, at: new Date().toISOString() })); } catch { /* geen opslag */ }
}

export function clearPause(childId: string, lessonId: string) {
  try { localStorage.removeItem(key(childId, lessonId)); } catch { /* geen opslag */ }
}
