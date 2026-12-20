// Profielschema v6 (upgrade avatar december 2026): accessoirekleur en sproetjes.
import { describe, expect, it } from 'vitest';
import { migrateProfile, PROFILE_SCHEMA_VERSION } from './migrations';
import { DEFAULT_LOOK, sanitizeLook, type AvatarLook } from '../domain/avatar';

const v5 = (avatar: unknown) => ({ id: 'k', schemaVersion: 5, name: 'Oud', age: 8, grade: 2, avatar });

describe('migratie v5 → v6', () => {
  it('vult accColor en freckles aan zonder iets anders te veranderen', () => {
    const { accColor: _a, freckles: _f, ...old } = { ...DEFAULT_LOOK, hair: 'afro', skin: 11, outfit: 'piraat', accessories: ['kroon'] } as AvatarLook;
    const p = migrateProfile(v5({ kind: 'eigen', emoji: '🙂', accessories: [], look: old, style: 'cartoon' }));
    expect(PROFILE_SCHEMA_VERSION).toBe(6);
    expect(p.schemaVersion).toBe(6);
    expect(p.avatar.look).toEqual({ ...old, accColor: 2, freckles: false });
    // de gekozen stijl verandert nooit automatisch
    expect(p.avatar.style).toBe('cartoon');
    expect(sanitizeLook(p.avatar.look)).toEqual(p.avatar.look);
  });

  it('bestaande waarden blijven staan', () => {
    const look = { ...DEFAULT_LOOK, accColor: 7, freckles: true };
    expect(migrateProfile(v5({ kind: 'eigen', emoji: '🙂', accessories: [], look })).avatar.look).toEqual(look);
  });

  it('een emoji-avatar blijft een emoji-avatar (geen look, geen stijl)', () => {
    const p = migrateProfile(v5({ kind: 'eigen', emoji: '🦊', accessories: ['pet'] }));
    expect(p.avatar.look).toBeUndefined();
    expect(p.avatar.style).toBeUndefined();
  });

  it('een heel oud profiel (v1) komt in één keer in v6', () => {
    const p = migrateProfile({ id: 'k', schemaVersion: 1, name: 'Oud', age: 8, grade: 2, avatar: { kind: 'eigen', emoji: '🦊', accessories: ['🧢'], parts: { skin: 1, hair: 1, hairColor: 1, shirt: 1, eyes: 1 } } });
    expect(p.schemaVersion).toBe(6);
    expect(p.avatar.look?.hair).toBe('krullen');
    expect(p.avatar.look?.accColor).toBe(2);
    expect(p.avatar.look?.freckles).toBe(false);
  });

  it('sanitizeLook herstelt ongeldige nieuwe velden', () => {
    const l = sanitizeLook({ ...DEFAULT_LOOK, accColor: 99, freckles: 'ja' })!;
    expect(l.accColor).toBe(DEFAULT_LOOK.accColor);
    expect(l.freckles).toBe(false);
  });
});
