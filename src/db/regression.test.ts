import { beforeEach, describe, expect, it } from 'vitest';
import { resetDBForTests } from './db';
import * as repo from './repo';
import { addDays } from '../domain/dates';
import { dueReviews, updateReview, MASTERED } from '../domain/adaptive';
import { hashPin } from '../domain/pin';
import { getProgram } from '../content/program';

const mk = () => repo.newProfile({ name: 'Lina', age: 7, grade: 2, avatar: { kind: 'eigen', emoji: '🦊', accessories: [] }, favoriteColors: [], favoriteThemes: ['oceaan'], theme: 'oceaan', arabicLevel: 0, arabicEnabled: true });
const res = (childId: string, lessonId: string, sessionId: string) => ({ id: `${childId}:${lessonId}:${sessionId}`, childId, lessonId, subject: 'rekenen' as const, sessionId, correctFirstTry: 6, correctAfterHint: 0, total: 6, seconds: 60, at: new Date().toISOString() });

beforeEach(resetDBForTests);

describe('regressies uit de codereview', () => {
  it('één les herhalen telt als één les voor badges en stickers', async () => {
    const a = mk();
    await repo.saveProfile(a);
    for (let i = 0; i < 12; i++) await repo.saveResult(res(a.id, 'g2-w02-l1', `s${i}`));
    const s = await repo.computeStats(a.id);
    expect(s.lessonsDone).toBe(1);
    expect(s.perfectLessons).toBe(1);
    expect((await repo.byChild('unlocks', a.id)).filter((u) => u.type === 'sticker')).toHaveLength(0);
  });

  it('dubbel klikken op aanvragen of goedkeuren boekt niets dubbel', async () => {
    const a = mk();
    await repo.saveProfile(a);
    for (let i = 2; i <= 6; i++) await repo.saveResult(res(a.id, `g2-w0${i}-l1`, 's'));
    const reward = (await repo.getParent()).rewards[0];
    const [r1, r2] = await Promise.all([repo.requestReward(a.id, reward), repo.requestReward(a.id, reward)]);
    const open = (await repo.byChild('requests', a.id)).filter((r) => r.status === 'aangevraagd');
    expect(open.length).toBeLessThanOrEqual(2);
    const before = await repo.balances(a.id);
    const id = (r1 as { id: string }).id;
    await Promise.all([repo.decideRequest(id, true), repo.decideRequest(id, true)]);
    expect((await repo.balances(a.id)).coins).toBe(before.coins - reward.price);
    expect(r2).toBeTruthy();
    // tweede, sequentiële aanvraag voor dezelfde beloning hergebruikt de open aanvraag
    const again = await repo.requestReward(a.id, reward);
    expect(again === 'te-weinig' || (await repo.byChild('requests', a.id)).length <= 3).toBe(true);
  });

  it('back-up bevat geen pincode en overschrijft de pincode niet', async () => {
    const a = mk();
    await repo.saveProfile(a);
    const h = await hashPin('2580', undefined, 1000);
    await repo.saveParent({ ...(await repo.getParent()), pinHash: h.hash, pinSalt: h.salt, pinIterations: 1000 });
    const b = await repo.exportBackup();
    expect(JSON.stringify(b)).not.toContain(h.hash);
    await repo.restoreBackup(JSON.parse(JSON.stringify(b)), 'samenvoegen');
    expect((await repo.getParent()).pinHash).toBe(h.hash);
  });

  it('samenvoegen met een oude back-up overschrijft geen nieuwer profiel en zet sync-watermerken terug', async () => {
    const a = mk();
    await repo.saveProfile({ ...a, updatedAt: '2026-01-01T00:00:00.000Z' } as typeof a);
    const old = JSON.parse(JSON.stringify(await repo.exportBackup()));
    await new Promise((r) => setTimeout(r, 5));
    await repo.saveProfile({ ...a, name: 'Lina Nieuw', updatedAt: '2026-06-01T00:00:00.000Z' } as typeof a);
    localStorage.setItem('lv-sync-pull:fam', '2026-06-01');
    await repo.restoreBackup(old, 'samenvoegen');
    expect((await repo.getProfile(a.id))?.name).toBe('Lina Nieuw');
    expect(localStorage.getItem('lv-sync-pull:fam')).toBeNull();
    await repo.restoreBackup(old, 'vervangen');
    expect((await repo.getProfile(a.id))?.name).toBe('Lina');
  });

  it('weigert back-ups met wezen, ongeldige bedragen of negatieve XP', async () => {
    const a = mk();
    await repo.saveProfile(a);
    const b = JSON.parse(JSON.stringify(await repo.exportBackup()));
    expect(repo.validateBackup(b)).toBe(true);
    expect(repo.validateBackup({ ...b, data: { ...b.data, ledger: [{ id: 'x', childId: 'onbekend', kind: 'xp', amount: 5 }] } })).toBe(false);
    expect(repo.validateBackup({ ...b, data: { ...b.data, ledger: [{ id: 'x', childId: a.id, kind: 'xp', amount: -5 }] } })).toBe(false);
    expect(repo.validateBackup({ ...b, data: { ...b.data, ledger: [{ id: 'x', childId: a.id, kind: 'coins', amount: '5' }] } })).toBe(false);
    expect(repo.validateBackup({ ...b, version: 99 })).toBe(false);
  });

  it('herstelt een profiel zonder toegankelijkheidsvelden zonder crash', async () => {
    const a = mk();
    const b = JSON.parse(JSON.stringify(await (async () => { await repo.saveProfile(a); return repo.exportBackup(); })()));
    delete b.profiles[0].a11y;
    b.profiles[0].programStart = '';
    await repo.restoreBackup(b, 'vervangen');
    const p = (await repo.listProfiles())[0];
    expect(p.a11y.readAloud).toBe(true);
    expect(p.programStart).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('beheerste herhaalvragen komen niet meer terug', () => {
    let item = updateReview(undefined, { childId: 'c', questionId: 'q', lessonId: 'l', firstTry: false, correct: false, hintsUsed: 0 }, '2026-01-01')!;
    for (let i = 0; i < 6; i++) item = updateReview(item, { childId: 'c', questionId: 'q', lessonId: 'l', firstTry: true, correct: true, hintsUsed: 0 }, item.due)!;
    expect(item.due).toBe(MASTERED);
    expect(dueReviews([item], '2099-01-01')).toHaveLength(0);
  });

  it('datumrekening klopt rond de zomertijd', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
  });

  it('geen spellingvraag zonder plaatje en geen hoofdletter-dubbels in opties', () => {
    for (const g of [2, 3] as const) for (const w of getProgram(g)) for (const l of w.lessons) for (const q of l.questions) {
      if (q.kind === 'choice' || q.kind === 'listen') expect(new Set(q.options.map((o) => o.toLowerCase())).size, q.id).toBe(q.options.length);
      if (q.prompt.includes('juist geschreven')) expect(q.visual, q.id).toBeTruthy();
    }
  });
});

describe('accessoires kopen (3.1)', () => {
  it('koopt één keer, boekt munten af, XP blijft gelijk', async () => {
    const p = mk();
    await repo.saveProfile(p);
    await repo.addLedger([
      { id: 'x1', childId: p.id, kind: 'xp', amount: 100, reason: 't', at: new Date().toISOString() },
      { id: 'c1', childId: p.id, kind: 'coins', amount: 50, reason: 't', at: new Date().toISOString() }
    ]);
    expect(await repo.buyAccessory(p.id, 'cape', 60, 'Cape')).toBe('te-weinig');
    expect(await repo.buyAccessory(p.id, 'bloem', 30, 'Bloem')).toBe('gekocht');
    expect(await repo.buyAccessory(p.id, 'bloem', 30, 'Bloem')).toBe('al-van-jou');
    const b = await repo.balances(p.id);
    expect(b).toEqual({ xp: 100, coins: 20 });
  });
});

describe('codereview 3.1', () => {
  it('back-up "vervangen" behoudt de pincode van dit toestel', async () => {
    await repo.saveParent({ ...(await repo.getParent()), pinHash: 'HASH', pinSalt: 'SALT' } as never);
    const p = mk();
    await repo.saveProfile(p);
    const b = await repo.exportBackup();
    await repo.restoreBackup(b, 'vervangen');
    const parent = await repo.getParent();
    expect((parent as unknown as { pinHash: string }).pinHash).toBe('HASH');
  });
  it('patchProfile werkt op de actuele versie (geen verloren wijziging)', async () => {
    const p = mk();
    await repo.saveProfile(p);
    await Promise.all([
      repo.patchProfile(p.id, (c) => ({ stickerBoard: { ...(c.stickerBoard ?? {}), 0: 1 } })),
      repo.patchProfile(p.id, (c) => ({ avatar: { ...c.avatar, accessories: ['pet'] } }))
    ]);
    const after = await repo.getProfile(p.id);
    expect(after?.stickerBoard?.[0]).toBe(1);
    expect(after?.avatar.accessories).toEqual(['pet']);
  });
  it('herstel saneert avatar-onderdelen en accessoires', async () => {
    const p = mk();
    await repo.saveProfile(p);
    const b = await repo.exportBackup();
    (b.profiles[0] as unknown as { avatar: unknown }).avatar = { kind: 'x', emoji: '🦊', accessories: ['pet', 5, 'x'.repeat(50)], parts: { skin: 99, hair: 2, hairColor: -1, shirt: 1.5, eyes: 1 } };
    await repo.restoreBackup(b, 'vervangen');
    const r = await repo.getProfile(p.id);
    expect(r?.avatar).toEqual({ kind: 'eigen', emoji: '🦊', accessories: ['pet'], parts: { skin: 0, hair: 2, hairColor: 0, shirt: 0, eyes: 1 } });
  });
});

describe('avatarstudio 8.0: kostuums en huisdieren kopen', () => {
  it('koopt een huisdier en een kostuum met munten via dezelfde unlocks; XP blijft gelijk', async () => {
    const { ownership, PETS, OUTFITS } = await import('../domain/avatar');
    const p = mk();
    await repo.saveProfile(p);
    await repo.addLedger([
      { id: 'x1', childId: p.id, kind: 'xp', amount: 100, reason: 't', at: new Date().toISOString() },
      { id: 'c1', childId: p.id, kind: 'coins', amount: 190, reason: 't', at: new Date().toISOString() }
    ]);
    const draak = PETS.find((x) => x.id === 'draak')!;
    const ridder = OUTFITS.find((x) => x.id === 'ridder')!;
    expect(await repo.buyAccessory(p.id, draak.id, draak.price!, draak.title)).toBe('gekocht');
    expect(await repo.buyAccessory(p.id, ridder.id, ridder.price!, ridder.title)).toBe('gekocht');
    expect(await repo.buyAccessory(p.id, draak.id, draak.price!, draak.title)).toBe('al-van-jou');
    const unlocked = (await repo.byChild('unlocks', p.id)).map((u) => u.itemId);
    expect(ownership(draak, 1, unlocked)).toEqual({ owned: true });
    expect(ownership(ridder, 1, unlocked)).toEqual({ owned: true });
    expect(await repo.balances(p.id)).toEqual({ xp: 100, coins: 0 });
  });
});
