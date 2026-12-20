import { describe, expect, it } from 'vitest';
import {
  ACCESSORIES, ACCESSORY_BY_ID, BOTTOMS, DEFAULT_LOOK, DRESSES, EYE_STYLES, FACE_SHAPES, HAIR_STYLES, JACKETS, OUTFITS, PETS, SHOES, TOPS,
  cleanPetName, describeLook, lookFromLegacy, lookOf, normalizeAccessories, ownership, sanitizeLook, seasonalOutfit, shopItems, toggleAccessory, unlockKey
} from './avatar';
import { ACCESSORY_ART } from '../components/art/AvatarArt';
import { MONTH_WORLDS } from './worlds';
import { migrateProfile, PROFILE_SCHEMA_VERSION } from '../db/migrations';
import { sanitizeProfile } from '../db/repo';

describe('avatar: model en validatie', () => {
  it('de standaard is geldig en blijft gelijk na validatie', () => {
    expect(sanitizeLook(DEFAULT_LOOK)).toEqual(DEFAULT_LOOK);
  });

  it('geen object → undefined; rommel → veilige standaard', () => {
    for (const bad of [null, undefined, 'kapot', 3, [], true]) expect(sanitizeLook(bad)).toBeUndefined();
    const l = sanitizeLook({ face: 'vierkant', skin: 99, eyes: 1, eyeColor: -1, hair: 'kaal', hairColor: 2.5, top: '<script>', outfit: 'gratis-goud', pet: 'tijger', petName: '<b>Pluis</b>!!', accessories: 'kroon' });
    expect(l).toEqual({ ...DEFAULT_LOOK, petName: 'bPluisb' });
  });

  it('bewaart elke geldige keuze', () => {
    const l = { ...DEFAULT_LOOK, face: 'hart' as const, skin: 11, eyes: 'sterren' as const, eyeColor: 7, hair: 'hoofddoek-wikkel' as const, hairLength: 'lang' as const, hairColor: 11, scarfColor: 15, top: 'hoodie' as const, bottom: 'rokje' as const, dress: 'feestjurk' as const, jacket: 'winterjas' as const, shoes: 'laarzen' as const, outfit: 'ridder', accessories: ['kroon', 'cape'], pet: 'draak', petName: 'Vonk' };
    expect(sanitizeLook(l)).toEqual(l);
  });

  it('hoogstens één accessoire per plek, onbekende vallen weg', () => {
    expect(normalizeAccessories(['kroon', 'pet', 'cape', 'onbekend', 'kroon', 5, 'bril'])).toEqual(['kroon', 'cape', 'bril']);
    let l = toggleAccessory(DEFAULT_LOOK, 'kroon');
    l = toggleAccessory(l, 'tiara'); // zelfde plek: vervangt
    expect(l.accessories).toEqual(['tiara']);
    l = toggleAccessory(l, 'tiara');
    expect(l.accessories).toEqual([]);
  });

  it('naam van het huisdier: kort en zonder vreemde tekens', () => {
    expect(cleanPetName('  Mr.   Snuf\u0007fel  ')).toBe('Mr Snuffel');
    expect(cleanPetName('x'.repeat(40))).toHaveLength(16);
    expect(cleanPetName(42)).toBe('');
  });

  it('elke lijst heeft unieke ids en de keuzes zijn ruim', () => {
    for (const list of [FACE_SHAPES, EYE_STYLES, HAIR_STYLES, TOPS, BOTTOMS, DRESSES, JACKETS, SHOES, OUTFITS, ACCESSORIES, PETS]) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    }
    expect(HAIR_STYLES.length).toBeGreaterThanOrEqual(12);
    expect(HAIR_STYLES.filter((h) => h.scarf).length).toBeGreaterThanOrEqual(3);
    for (const c of ['prinses', 'prins', 'avonturier', 'sport', 'ridder', 'astronaut', 'piraat', 'tovenaar', 'superheld']) expect(OUTFITS.some((o) => o.id === c)).toBe(true);
    for (const p of ['draak', 'panda', 'kat', 'uil', 'konijn', 'eenhoorn']) expect(PETS.some((x) => x.id === p)).toBe(true);
    for (const a of ['leesbril', 'kroon', 'tiara', 'hoed', 'ketting', 'rugzak', 'cape', 'feevleugels', 'toverstaf']) expect(ACCESSORY_BY_ID[a]).toBeDefined();
  });

  it('describeLook geeft een korte zin voor schermlezers', () => {
    expect(describeLook({ ...DEFAULT_LOOK, pet: 'kat', petName: 'Mimi' })).toBe('kort, t-shirt, met katje Mimi');
  });
});

describe('avatar: winkel en prijzen', () => {
  it('ids zijn uniek over de hele winkel (één unlock-sleutel per item)', () => {
    const all = shopItems().map((i) => unlockKey(i.id));
    expect(new Set(all).size).toBe(all.length);
  });

  it('prijzen zijn haalbaar: hele getallen tussen 20 en 100 munten', () => {
    for (const i of shopItems().filter((x) => x.price !== undefined)) {
      expect(Number.isInteger(i.price)).toBe(true);
      expect(i.price!).toBeGreaterThanOrEqual(20);
      expect(i.price!).toBeLessThanOrEqual(100);
    }
  });

  it('de basis is gratis: alle kleren, pyjama’s, seizoenskleding en enkele kostuums, accessoires en huisdieren', () => {
    expect(OUTFITS.filter((o) => o.kind !== 'kostuum').every((o) => !o.price)).toBe(true);
    expect(OUTFITS.filter((o) => o.kind === 'kostuum' && !o.price).length).toBeGreaterThanOrEqual(2);
    expect(ACCESSORIES.filter((a) => !a.price && !a.level).length).toBeGreaterThanOrEqual(5);
    expect(PETS.filter((p) => !p.price).length).toBeGreaterThanOrEqual(2);
  });

  it('elke maandwereld heeft gratis seizoenskleding', () => {
    for (const w of MONTH_WORLDS) {
      const o = seasonalOutfit(w.month);
      expect(o?.id).toBe(`seizoen-${w.id}`);
      expect(o?.price).toBeUndefined();
    }
  });

  it('oude 3.1-accessoires behouden id, level en prijs (oude unlocks blijven geldig)', () => {
    for (const [id, old] of Object.entries(ACCESSORY_ART)) {
      const a = ACCESSORY_BY_ID[id];
      expect(a, id).toBeDefined();
      if (old.price) expect(a.price).toBe(old.price);
      else expect(a.level).toBe(old.level);
    }
  });

  it('bezit: gratis, level gehaald of gekocht (acc-<id>)', () => {
    expect(ownership({ id: 'muts' }, 1, [])).toEqual({ owned: true });
    expect(ownership(ACCESSORY_BY_ID.kroon, 4, [])).toEqual({ owned: false, level: 5 });
    expect(ownership(ACCESSORY_BY_ID.kroon, 5, [])).toEqual({ owned: true });
    expect(ownership(ACCESSORY_BY_ID.cape, 20, [])).toEqual({ owned: false, price: 60 });
    expect(ownership(ACCESSORY_BY_ID.cape, 1, new Set(['acc-cape']))).toEqual({ owned: true });
    const draak = PETS.find((p) => p.id === 'draak')!;
    expect(ownership(draak, 20, ['acc-draak'])).toEqual({ owned: true });
  });
});

describe('avatar: migratie v4 → v5', () => {
  const v4 = (avatar: unknown) => ({ id: 'k', schemaVersion: 4, name: 'Oud', age: 8, grade: 2, avatar });

  it('zet oude SVG-onderdelen en accessoires om zonder verlies', () => {
    const old = { kind: 'meisje', emoji: '👧', accessories: ['kroon', 'cape', 'bril'], parts: { skin: 4, hair: 5, hairColor: 2, shirt: 3, eyes: 2 } };
    const p = migrateProfile(v4(old));
    expect(p.schemaVersion).toBe(PROFILE_SCHEMA_VERSION);
    expect(p.avatar.parts).toEqual(old.parts); // oude velden blijven staan
    expect(p.avatar.accessories).toEqual(old.accessories);
    expect(p.avatar.emoji).toBe('👧');
    const l = p.avatar.look!;
    expect(l.hair).toBe('hoofddoek');
    expect(l.skin).toBe(10);
    expect(l.eyes).toBe('wimpers');
    expect(l.accessories).toEqual(['kroon', 'cape', 'bril']);
    expect(sanitizeLook(l)).toEqual(l);
  });

  it('elk oud kapsel, elke oude kleur en elke oude oogstijl krijgt een eigen plaats', () => {
    const hair = new Set([0, 1, 2, 3, 4, 5, 6, 7].map((h) => lookFromLegacy({ hair: h }).hair));
    expect(hair.size).toBe(8);
    expect(new Set([0, 1, 2, 3, 4].map((s) => lookFromLegacy({ skin: s }).skin)).size).toBe(5);
    expect(new Set([0, 1, 2, 3, 4, 5].map((c) => lookFromLegacy({ hairColor: c }).hairColor)).size).toBe(6);
    expect(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((c) => lookFromLegacy({ shirt: c }).topColor)).size).toBe(8);
    expect(new Set([0, 1, 2].map((e) => lookFromLegacy({ eyes: e }).eyes)).size).toBe(3);
  });

  it('een emoji-avatar blijft een emoji-avatar; een bestaande look blijft ongewijzigd', () => {
    expect(migrateProfile(v4({ kind: 'eigen', emoji: '🦊', accessories: ['pet'] })).avatar.look).toBeUndefined();
    const look = { ...DEFAULT_LOOK, outfit: 'piraat' };
    expect(migrateProfile({ ...v4({ kind: 'eigen', emoji: '🦊', accessories: [], look }), schemaVersion: 5 }).avatar.look).toEqual(look);
  });

  it('een heel oud profiel (v1, emoji-accessoire) komt ook netjes in v5', () => {
    const p = migrateProfile({ id: 'k', schemaVersion: 1, name: 'Oud', age: 8, grade: 2, avatar: { kind: 'eigen', emoji: '🦊', accessories: ['🧢'] } });
    expect(p.schemaVersion).toBe(PROFILE_SCHEMA_VERSION);
    expect(p.avatar.accessories).toEqual(['pet']);
  });

  it('lookOf: nieuw model, anders afgeleid, anders niets', () => {
    expect(lookOf(undefined)).toBeUndefined();
    expect(lookOf({})).toBeUndefined();
    expect(lookOf({ parts: { skin: 0, hair: 1, hairColor: 0, shirt: 0, eyes: 0 } })?.hair).toBe('krullen');
    expect(lookOf({ look: { ...DEFAULT_LOOK, skin: 999 } as never })?.skin).toBe(DEFAULT_LOOK.skin);
  });

  it('sanitizeProfile (back-up en sync) behoudt de look en herstelt ongeldige waarden', () => {
    const base = migrateProfile(v4({ kind: 'eigen', emoji: '🙂', accessories: [] }));
    const good = { ...DEFAULT_LOOK, pet: 'uil', petName: 'Hoot', accessories: ['tiara'] };
    expect(sanitizeProfile({ ...base, avatar: { ...base.avatar, look: good } }).avatar.look).toEqual(good);
    const fixed = sanitizeProfile({ ...base, avatar: { ...base.avatar, look: { ...good, hair: 'kaal', accessories: ['tiara', 'kroon'] } as never } }).avatar.look!;
    expect(fixed.hair).toBe(DEFAULT_LOOK.hair);
    expect(fixed.accessories).toEqual(['tiara']);
  });
});
