import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  Attempt,
  ChildProfile,
  LedgerEntry,
  LessonResult,
  ParentSettings,
  ReviewItem,
  RewardRequest,
  ReviewedContent,
  MediaItem
} from '../domain/types';

export interface Unlock {
  id: string; // `${childId}:${itemId}`
  childId: string;
  itemId: string;
  type: 'badge' | 'sticker' | 'trofee' | 'accessoire' | 'wereld' | 'mijlpaal';
  at: string;
}

export interface LeerDB extends DBSchema {
  profiles: { key: string; value: ChildProfile };
  attempts: { key: string; value: Attempt; indexes: { byChild: string } };
  results: { key: string; value: LessonResult; indexes: { byChild: string } };
  ledger: { key: string; value: LedgerEntry; indexes: { byChild: string } };
  requests: { key: string; value: RewardRequest; indexes: { byChild: string } };
  review: { key: string; value: ReviewItem; indexes: { byChild: string } };
  unlocks: { key: string; value: Unlock; indexes: { byChild: string } };
  parent: { key: string; value: ParentSettings };
  content: { key: string; value: ReviewedContent; indexes: { byStatus: string } };
  media: { key: string; value: MediaItem };
  meta: { key: string; value: { key: string; value: unknown } };
}

export const DB_NAME = 'mijn-leeravontuur';
/**
 * Databaseversie. Verhoog dit getal ENKEL samen met een nieuwe stap in
 * `upgrade` hieronder; bestaande stappen worden nooit aangepast zodat
 * bestaande gebruikersgegevens behouden blijven.
 */
export const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<LeerDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<LeerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LeerDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // v0 -> v1: eerste schema van versie 3.0
        if (oldVersion < 1) {
          db.createObjectStore('profiles', { keyPath: 'id' });
          for (const name of ['attempts', 'results', 'ledger', 'requests', 'review', 'unlocks'] as const) {
            const s = db.createObjectStore(name, { keyPath: 'id' });
            s.createIndex('byChild', 'childId');
          }
          db.createObjectStore('parent', { keyPath: 'id' });
          db.createObjectStore('meta', { keyPath: 'key' });
        }
        // v1 -> v2 (3.1): gecontroleerde religieuze inhoud en audio
        if (oldVersion < 2) {
          const c = db.createObjectStore('content', { keyPath: 'id' });
          c.createIndex('byStatus', 'status');
          db.createObjectStore('media', { keyPath: 'id' });
        }
        // Volgende versies: `if (oldVersion < 3) { ... }`
      }
    });
  }
  return dbPromise;
}

/** Enkel voor tests: sluit en vergeet de verbinding. */
export async function resetDBForTests(): Promise<void> {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
  await new Promise<void>((res, rej) => {
    const r = indexedDB.deleteDatabase(DB_NAME);
    r.onsuccess = () => res();
    r.onerror = () => rej(r.error);
    r.onblocked = () => res();
  });
}

export const CHILD_STORES = ['attempts', 'results', 'ledger', 'requests', 'review', 'unlocks'] as const;
export type ChildStore = (typeof CHILD_STORES)[number];
