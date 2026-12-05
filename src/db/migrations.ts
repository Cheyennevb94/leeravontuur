import type { ChildProfile } from '../domain/types';

/**
 * Recordmigraties voor profielen. Verhoog PROFILE_SCHEMA_VERSION en voeg een
 * stap toe; oude stappen nooit wijzigen. Profielen worden bij het lezen
 * gemigreerd, zodat oude back-ups ook werken.
 */
export const PROFILE_SCHEMA_VERSION = 1;

export function migrateProfile(raw: ChildProfile | Record<string, unknown>): ChildProfile {
  const p = { ...(raw as Record<string, unknown>) } as Record<string, unknown>;
  const v = typeof p.schemaVersion === 'number' ? p.schemaVersion : 0;
  if (v < 1) {
    // v0 (onbekend/oud formaat) → v1: ontbrekende velden aanvullen met veilige standaarden
    p.a11y = { largeText: false, highContrast: false, reducedMotion: false, simpleScreens: false, readAloud: true, ...(p.a11y as object) };
    p.favoriteColors ??= [];
    p.favoriteThemes ??= [];
    p.theme ??= 'regenboog';
    p.arabicLevel ??= 0;
    p.arabicEnabled ??= false;
    p.dailyMinutesGoal ??= 15;
    p.programStart ??= new Date().toISOString().slice(0, 10);
    p.pausedWeeks ??= [];
    p.avatar ??= { kind: 'eigen', emoji: '🙂', accessories: [] };
    p.gradeHistory ??= [{ grade: p.grade ?? 2, from: p.programStart }];
    p.createdAt ??= new Date().toISOString();
    p.schemaVersion = 1;
  }
  return p as unknown as ChildProfile;
}
