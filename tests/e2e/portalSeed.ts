// Testgegevens voor het ouderportaal (rechtstreeks in IndexedDB, zoals echte oefeningen ze achterlaten).
import type { Page } from '@playwright/test';

export async function seed(page: Page, name: string, q: { id: string; goal: string; lessonId: string }) {
  return page.evaluate(async ({ name, q }) => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('mijn-leeravontuur'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = <T,>(store: string) => new Promise<T[]>((res) => { const g = db.transaction(store).objectStore(store).getAll(); g.onsuccess = () => res(g.result as T[]); });
    const put = (store: string, v: unknown) => new Promise<void>((res, rej) => { const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(v); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
    const kid = (await all<{ id: string; name: string }>('profiles')).find((p) => p.name === name)!;
    const now = new Date();
    const at = (min: number) => new Date(now.getTime() - min * 60000).toISOString();
    for (let i = 0; i < 5; i++) {
      await put('attempts', { id: `${kid.id}:${q.lessonId}:${q.id}:seed${i}`, childId: kid.id, lessonId: q.lessonId, questionId: q.id, subject: 'rekenen', goal: q.goal, correct: i === 4, firstTry: false, hintsUsed: i === 4 ? 1 : 0, tries: 2, ms: 4000, at: at(30 - i) });
    }
    // foto (tijdelijk, nog niet verlopen) + huiswerk vlak erna
    const c = document.createElement('canvas'); c.width = 40; c.height = 40;
    const ctx = c.getContext('2d')!; ctx.fillStyle = '#257de0'; ctx.fillRect(0, 0, 40, 40);
    const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
    await put('scans', { id: 'scan1-0', childId: kid.id, scanId: 'scan1', index: 0, image: blob, createdAt: at(20), expiresAt: new Date(now.getTime() + 3 * 86400000).toISOString() });
    await put('homework', { id: 'hw1', childId: kid.id, title: 'Sommen tot 100', subject: 'rekenen', subjectGuess: 'rekenen', text: '23 + 14 =\n45 + 8 =', exercises: [{ id: 'e1', text: '23 + 14 =', kind: 'som' }, { id: 'e2', text: '45 + 8 =', kind: 'som' }], createdAt: at(19), source: 'scan', progress: { e1: { hints: 2, solo: false, done: true, aiCalls: 0 }, e2: { hints: 0, solo: true, done: true, aiCalls: 0 } }, updatedAt: at(19) });
    // ouder huiswerk zonder foto meer
    await put('homework', { id: 'hw0', childId: kid.id, title: 'Leesblad', subject: 'nederlands', subjectGuess: 'nederlands', text: 'De kat', exercises: [{ id: 't', text: 'De kat', kind: 'tekst' }], createdAt: at(60 * 24 * 3), source: 'scan', progress: {}, updatedAt: at(60 * 24 * 3) });
    await put('dictations', { id: 'd1', childId: kid.id, listId: 'l1', mode: 'woorden', support: 'proef', method: 'typen', at: at(10), seconds: 60, needsParentCheck: false, words: [
      { wordId: '1', expected: 'dijk', written: 'deik', verdict: 'fout', hints: 0, categories: ['ei-ij'] },
      { wordId: '2', expected: 'klein', written: 'klijn', verdict: 'fout', hints: 0, categories: ['ei-ij'] },
      { wordId: '3', expected: 'hond', verdict: 'twijfel', hints: 0, categories: ['d-t'] }
    ] });
    db.close();
    return kid.id;
  }, { name, q });
}

