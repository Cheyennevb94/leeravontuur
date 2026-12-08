// Audit 8/12: lokaal gewiste toetsen en woordenlijsten onthouden tot de cloud
// het weet. Zonder dit kwam een gewiste toets bij de volgende synchronisatie
// terug uit de cloud. Enkel ids, geen inhoud.
export type TombKind = 'tests' | 'wordLists' | 'schoolreports';
const KEY = (k: TombKind) => `lv-sync-gewist:${k}`;

export function deletedIds(kind: TombKind): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY(kind)) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}
export function markDeleted(kind: TombKind, id: string) {
  try {
    const cur = deletedIds(kind);
    if (!cur.includes(id)) localStorage.setItem(KEY(kind), JSON.stringify([...cur, id].slice(-500)));
  } catch { /* geen opslag: niets aan te doen */ }
}
export function clearDeleted(kind: TombKind, ids: string[]) {
  const rest = deletedIds(kind).filter((x) => !ids.includes(x));
  try { localStorage.setItem(KEY(kind), JSON.stringify(rest)); } catch { /* */ }
}
