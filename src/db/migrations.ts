import type { ChildProfile } from '../domain/types';
import { lookFromLegacy, type LegacyParts } from '../domain/avatar';

/**
 * Recordmigraties voor profielen. Verhoog PROFILE_SCHEMA_VERSION en voeg een
 * stap toe; oude stappen nooit wijzigen. Profielen worden bij het lezen
 * gemigreerd, zodat oude back-ups ook werken.
 */
export const PROFILE_SCHEMA_VERSION = 6;

const EMOJI_TO_ACCESSORY: Record<string, string> = { '🧢': 'pet', '👑': 'kroon', '🕶️': 'bril', '🎀': 'strik', '⛑️': 'helm', '🎩': 'hoed', '🎖️': 'medaille', '🧣': 'sjaal', '🚀': 'raket', '🪄': 'toverstaf' };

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
  if ((p.schemaVersion as number) < 2) {
    // v1 → v2 (3.1): oefenmodus, accessoires als id, SVG-avatar optioneel
    p.practiceMode ??= 'normaal';
    const av = { ...(p.avatar as { kind: string; emoji: string; accessories: string[] }) };
    av.accessories = (av.accessories ?? []).map((a) => EMOJI_TO_ACCESSORY[a] ?? a);
    p.avatar = av;
    p.schemaVersion = 2;
  }
  if ((p.schemaVersion as number) < 3) {
    // v2 → v3 (7.0): leerweek volgt het echte schooljaar (wens eigenaar 8/12/2026).
    // Geen voortgang verandert: afgewerkte lessen blijven afgewerkt, eerdere
    // weken blijven open om te herhalen. Ouders kunnen terug naar 'eigen'.
    p.weekMode ??= 'schooljaar';
    p.schoolDays ??= [];
    p.schemaVersion = 3;
  }
  if ((p.schemaVersion as number) < 4) {
    // v3 → v4 (7.0): levensbeschouwelijk vak nog niet gekozen.
    p.schoolCourse ??= 'onbekend';
    p.schemaVersion = 4;
  }
  if ((p.schemaVersion as number) < 5) {
    // v4 → v5 (8.0, audit punt 2): avatar.look = het volledige uiterlijk.
    // Afgeleid van de oude SVG-onderdelen en accessoires; de oude velden
    // (parts, accessories, emoji) blijven ongewijzigd staan. Een emoji-avatar
    // zonder onderdelen blijft een emoji-avatar tot het kind iets kiest.
    const av = { ...((p.avatar ?? { kind: 'eigen', emoji: '🙂', accessories: [] }) as { parts?: Partial<LegacyParts>; accessories?: string[]; look?: unknown }) };
    if (!av.look && av.parts && typeof av.parts === 'object') av.look = lookFromLegacy(av.parts, av.accessories ?? []);
    p.avatar = av;
    p.schemaVersion = 5;
  }
  if ((p.schemaVersion as number) < 6) {
    // v5 → v6 (upgrade avatar dec 2026): accessoirekleur en sproetjes in avatar.look.
    // Enkel aanvullen met de standaard; niets anders verandert. Geen look = emoji-avatar,
    // blijft zo. De gekozen stijl (avatar.style) verandert nooit automatisch.
    const av = p.avatar as { look?: Record<string, unknown> } | undefined;
    if (av?.look && typeof av.look === 'object') {
      const look = { ...av.look };
      if (!Number.isInteger(look.accColor)) look.accColor = 2;
      if (typeof look.freckles !== 'boolean') look.freckles = false;
      p.avatar = { ...av, look };
    }
    p.schemaVersion = 6;
  }
  return p as unknown as ChildProfile;
}
