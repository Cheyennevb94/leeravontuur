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
import type { AiUsage, CoachSession, DictationResult, Homework, PlannedTest, ReadingSession, ScanPage, SpellingItem, WordList } from '../homework/types';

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
  // v3 (4.0): huiswerk, dictee, spelling, lezen, toetsen, AI-gebruik
  scans: { key: string; value: ScanPage; indexes: { byChild: string; byExpiry: string } };
  homework: { key: string; value: Homework; indexes: { byChild: string } };
  wordLists: { key: string; value: WordList; indexes: { byChild: string } };
  dictations: { key: string; value: DictationResult; indexes: { byChild: string } };
  spelling: { key: string; value: SpellingItem; indexes: { byChild: string } };
  reading: { key: string; value: ReadingSession; indexes: { byChild: string } };
  tests: { key: string; value: PlannedTest; indexes: { byChild: string } };
  coach: { key: string; value: CoachSession; indexes: { byChild: string } };
  aiUsage: { key: string; value: AiUsage; indexes: { byChild: string } };
}

export const DB_NAME = 'mijn-leeravontuur';
/**
 * Databaseversie. Verhoog dit getal ENKEL samen met een nieuwe stap in
 * `upgrade` hieronder; bestaande stappen worden nooit aangepast zodat
 * bestaande gebruikersgegevens behouden blijven.
 */
export const DB_VERSION = 3;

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
        // v2 -> v3 (4.0): huiswerkcoach, dictee, spellingtrainer, leescoach
        if (oldVersion < 3) {
          for (const name of HW_STORES) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const st = db.createObjectStore(name, { keyPath: 'id' }) as any;
            st.createIndex('byChild', 'childId');
            if (name === 'scans') st.createIndex('byExpiry', 'expiresAt');
          }
        }
        // Volgende versies: `if (oldVersion < 4) { ... }`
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

/** Stores van 4.0 met kindgegevens (per kind, index byChild). */
export const HW_STORES = ['scans', 'homework', 'wordLists', 'dictations', 'spelling', 'reading', 'tests', 'coach', 'aiUsage'] as const;
export type HwStore = (typeof HW_STORES)[number];
/** Deze gaan mee in een back-up (foto's/scans nooit). */
export const HW_BACKUP_STORES = ['homework', 'wordLists', 'dictations', 'spelling', 'reading', 'tests', 'coach', 'aiUsage'] as const;
