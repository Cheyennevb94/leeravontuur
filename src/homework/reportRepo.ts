// Opslag van schoolrapporten (fase 7), lokaal in IndexedDB.
//
// Waarom in de bestaande store 'meta' en geen nieuwe store?
// - Een nieuwe store vraagt DB_VERSION 4 + een upgrade-stap. Dat raakt elke
//   bestaande installatie; een fout daar blokkeert de hele app.
// - 'meta' (keyPath 'key') bestaat sinds v1 en bewaart al vrije records
//   ('hw-settings', 'backup-voor-sync'). Rapporten krijgen een eigen
//   sleutelruimte `schoolrapport:<kindId>:<rapportId>`, dus ze kunnen nooit
//   met bestaande records botsen.
// - 'meta' gaat niet mee met sync (src/sync leest 'meta' niet) en niet met de
//   gewone back-up (exportBackup neemt 'meta' niet op). Bestaande
//   homework-stores ('tests', 'homework') worden wél gesynchroniseerd: daar
//   horen rapportcijfers (en zeker godsdienst/zedenleer) niet.
// - deleteEverything() wist 'meta' volledig; deleteChild() wist de rapporten
//   van dat kind (zie src/db/repo.ts).
import { getDB } from '../db/db';
import type { SchoolReport } from './report';
import { markDeleted } from '../sync/tombstones';

export const REPORT_PREFIX = 'schoolrapport:';
const keyFor = (childId: string, id: string) => `${REPORT_PREFIX}${childId}:${id}`;
/** Alle sleutels van één kind (voor IDBKeyRange). */
export const childReportRange = (childId: string) => IDBKeyRange.bound(`${REPORT_PREFIX}${childId}:`, `${REPORT_PREFIX}${childId}:￿`);

/** Rapporten van één kind, oudste eerst (op rapportdatum). */
export async function listReports(childId: string): Promise<SchoolReport[]> {
  const db = await getDB();
  const recs = await db.getAll('meta', childReportRange(childId));
  return recs
    .map((r) => r.value as SchoolReport)
    .filter((r) => r && r.childId === childId && Array.isArray(r.lines))
    .sort((a, b) => (a.date + a.createdAt).localeCompare(b.date + b.createdAt));
}

export async function getReport(childId: string, id: string): Promise<SchoolReport | undefined> {
  const rec = await (await getDB()).get('meta', keyFor(childId, id));
  return rec?.value as SchoolReport | undefined;
}

export async function saveReport(r: SchoolReport): Promise<void> {
  if (!r.childId || !r.id) throw new Error('Rapport zonder kind of id');
  await (await getDB()).put('meta', { key: keyFor(r.childId, r.id), value: { ...r, updatedAt: new Date().toISOString() } });
}

export async function deleteReport(childId: string, id: string): Promise<void> {
  await (await getDB()).delete('meta', keyFor(childId, id));
  // Onthouden tot ook de cloudkopie gewist is; zo komt het rapport nooit terug via synchronisatie.
  markDeleted('schoolreports', keyFor(childId, id));
}

/** Wist alle rapporten van één kind. */
export async function deleteReportsForChild(childId: string): Promise<void> {
  await (await getDB()).delete('meta', childReportRange(childId));
}
