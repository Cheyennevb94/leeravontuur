import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { needsMarkup, ReadableText, textModel, wordAt } from './ReadableText';
import { getSupportState, noteSupport, resetSupportUses, setActiveSupport, setCalmReading, supportUsesNow } from './store';
import { applyDevicePrefs, applySupportToRoot } from './SupportLayer';
import { defaultSupport, sanitizeSupport } from '../domain/support';
import { clearPause, loadPause, parsePause, savePause } from './lessonPause';
import { aidsFor, parseFraction, parseSum } from './MathAids';
import { wordInfo } from './wordInfo';
import type { Question } from '../domain/types';
import * as repo from '../db/repo';
import { resetDBForTests } from '../db/db';

afterEach(() => { cleanup(); setActiveSupport(null, undefined); sessionStorage.clear(); localStorage.clear(); });

describe('tekstmodel en woordmarkering', () => {
  it('splitst alinea, zinnen en woorden', () => {
    const m = textModel('Lies leest. Ze lacht!\n\nDe juf kijkt.');
    expect(m.paragraphs).toHaveLength(2);
    expect(m.chunks).toEqual(['Lies leest.', 'Ze lacht!', 'De juf kijkt.']);
    expect(m.paragraphs[0].sentences[0].words).toEqual(['Lies', ' ', 'leest.']);
  });
  it('vindt het woord bij een tekenpositie', () => {
    expect(wordAt('De juf kijkt.', 0)).toBe(0);
    expect(wordAt('De juf kijkt.', 3)).toBe(1);
    expect(wordAt('De juf kijkt.', 8)).toBe(2);
  });
  it('zonder leeshulp: precies de gewone tekst', () => {
    expect(needsMarkup(defaultSupport().reading, false)).toBe(false);
    expect(renderToStaticMarkup(<ReadableText as="h2" className="x" text="Hoeveel is 3 + 4?" />)).toBe('<h2 class="rt x">Hoeveel is 3 + 4?</h2>');
  });
});

describe('ReadableText met leeshulp', () => {
  beforeEach(() => setActiveSupport('k1', { reading: { syllables: true, soundGroups: true, tapWords: true } }));

  it('toont lettergrepen en klankgroepen, en een woordkaart bij aantikken', () => {
    render(<ReadableText text="De boterham ligt in de brooddoos." />);
    const btn = screen.getByRole('button', { name: /boterham: tik voor uitleg/ });
    expect(btn.textContent).toBe('bo·ter·ham');
    expect(btn.querySelectorAll('.rt-klank').length).toBe(3);
    resetSupportUses();
    fireEvent.click(btn);
    expect(screen.getByTestId('woordkaart').textContent).toContain('Een snee brood');
    expect(supportUsesNow()).toContain('woord-uitleg');
  });

  it('laat Arabisch schrift ongemoeid (geen lettergrepen, lang="ar")', () => {
    const { container } = render(<ReadableText text="Welke letter is ب ?" />);
    expect(container.querySelector('[lang="ar"]')?.textContent).toBe('ب');
    expect(container.querySelector('.rt-dot')).toBeNull();
  });

  it('focus op één zin dimt de andere zinnen', () => {
    setActiveSupport('k1', { reading: { focus: 'zin' } });
    const { container } = render(<ReadableText text="Eén. Twee. Drie." />);
    expect(container.querySelectorAll('.rt-sent.rt-dim')).toHaveLength(2);
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'Volgende zin' })); });
    expect(container.querySelector('[data-zin="1"]')?.className).not.toContain('rt-dim');
  });
});

describe('globale toestand en <html>', () => {
  it('registreert gebruikte hulp per vraag, los van XP', () => {
    setActiveSupport('k1', { reading: { font: 'opendyslexic' } });
    resetSupportUses();
    noteSupport('voorgelezen');
    expect(supportUsesNow()).toEqual(['lettertype', 'voorgelezen']);
    resetSupportUses();
    expect(supportUsesNow()).toEqual(['lettertype']);
    setCalmReading(true);
    expect(supportUsesNow()).toContain('rustig-lezen');
  });

  it('geen kind = alles standaard', () => {
    setActiveSupport(null, { reading: { font: 'arial' } });
    expect(getSupportState().settings).toEqual(defaultSupport());
    expect(supportUsesNow()).toEqual([]);
  });

  it('zet variabelen en attributen op <html> en ruimt ze op', () => {
    const root = document.documentElement;
    applySupportToRoot(sanitizeSupport({ reading: { font: 'opendyslexic', size: 2, background: 'creme' }, sensory: { calmScreen: true } }), false, root);
    expect(root.dataset.read).toBe('on');
    expect(root.dataset.readFont).toBe('opendyslexic');
    expect(root.dataset.readBg).toBe('creme');
    expect(root.dataset.calm).toBe('true');
    expect(root.style.getPropertyValue('--rd-scale')).toBe('1.3');
    applySupportToRoot(null, false, root);
    expect(root.dataset.read).toBeUndefined();
    expect(root.style.getPropertyValue('--rd-font')).toBe('');
  });

  it('2D en geluid uit overschrijven de toestelkeuze', () => {
    localStorage.setItem('lv-kaart-modus', '3d');
    localStorage.setItem('lv-avatar-modus', '3d');
    applyDevicePrefs(sanitizeSupport({ sensory: { prefer2D: true, soundOff: true } }));
    expect(localStorage.getItem('lv-kaart-modus')).toBe('2d');
    expect(localStorage.getItem('lv-avatar-modus')).toBe('2d');
    expect(localStorage.getItem('lv-kaart-geluid')).toBe('uit');
    localStorage.setItem('lv-kaart-modus', '3d');
    applyDevicePrefs(defaultSupport());
    expect(localStorage.getItem('lv-kaart-modus')).toBe('3d');
  });
});

describe('pauze en later verder', () => {
  it('bewaart enkel de plaats in de les en controleert streng', () => {
    savePause('k1', 'les1', { sessionId: 'abc-123', i: 3, mode: 'rustig', tired: 'moe', stats: { first: 2, retry: 1, hint: 0 }, bonusRight: 0 });
    expect(loadPause('k1', 'les1')).toMatchObject({ i: 3, mode: 'rustig', sessionId: 'abc-123' });
    expect(loadPause('k2', 'les1')).toBeNull();
    clearPause('k1', 'les1');
    expect(loadPause('k1', 'les1')).toBeNull();
    expect(parsePause('{"v":1,"sessionId":"<script>","i":1,"mode":"rustig","stats":{"first":0,"retry":0,"hint":0},"bonusRight":0,"at":"2026-12-09T08:00:00Z"}')).toBeNull();
    expect(parsePause('{"v":1,"sessionId":"a","i":1,"mode":"rustig","stats":{"first":0,"retry":0,"hint":0},"bonusRight":0,"at":"2026-12-01T08:00:00Z"}', Date.parse('2026-12-09T08:00:00Z'))).toBeNull();
    expect(parsePause('kapot')).toBeNull();
  });
});

describe('rekenhulp', () => {
  const q = (prompt: string, kind: Question['kind'] = 'input'): Question => ({ id: 'q', subject: 'rekenen', goal: 'g', difficulty: 1, kind, prompt, answer: '1', hint: '', explain: '' } as unknown as Question);
  it('herkent bewerkingen en breuken', () => {
    expect(parseSum('Hoeveel is 37 + 25?')).toEqual({ a: 37, op: '+', b: 25 });
    expect(parseSum('6 × 4 =')).toEqual({ a: 6, op: '×', b: 4 });
    expect(parseSum('24 : 6')).toEqual({ a: 24, op: ':', b: 6 });
    expect(parseFraction('Kleur 3/4 van de taart')).toEqual({ n: 3, d: 4 });
    expect(parseFraction('de helft van 10')).toEqual({ n: 1, d: 2 });
  });
  it('toont enkel hulp die aanstaat en past', () => {
    const all = { numberLine: true, blocks: true, timesTables: true, fractions: true, clock: true, money: true, stepByStep: true };
    expect(aidsFor(q('37 + 25 ='), defaultSupport().math)).toEqual([]);
    expect(aidsFor(q('37 + 25 ='), all)).toEqual(['getallenlijn', 'blokjes']);
    expect(aidsFor(q('6 × 4 ='), all)).toEqual(['tafel']);
    expect(aidsFor(q('Je hebt € 2. Hoeveel cent?'), all)).toEqual(['geld']);
    expect(aidsFor({ ...q('37 + 25 ='), subject: 'nederlands' } as Question, all)).toEqual([]);
  });
});

describe('woorduitleg', () => {
  it('kent eenvoudige meervouden en onbekende woorden', () => {
    expect(wordInfo('Boterhammen,')).toBeNull();
    expect(wordInfo('egels')?.emoji).toBe('🦔');
    expect(wordInfo('boekentas.')?.uitleg).toMatch(/tas/);
    expect(wordInfo('qwerty')).toBeNull();
  });
});

describe('profiel en pogingen', () => {
  beforeEach(async () => { await resetDBForTests(); });
  const mk = () => repo.newProfile({ name: 'Lina', age: 7, grade: 2, avatar: { kind: 'meisje', emoji: '👧', accessories: [] }, favoriteColors: [], favoriteThemes: [], theme: 'oceaan', arabicLevel: 0, arabicEnabled: false });

  it('nieuw profiel krijgt de standaard; sanitizeProfile maakt rommel onschadelijk', () => {
    expect(mk().support).toEqual(defaultSupport());
    const p = repo.sanitizeProfile({ ...mk(), support: { reading: { font: 'evil', size: 99 }, diagnose: 'x' } } as never);
    expect(p.support).toEqual(defaultSupport());
    const old = { ...mk() } as Record<string, unknown>;
    delete old.support;
    expect(repo.sanitizeProfile(old as never).support).toEqual(defaultSupport());
  });

  it('gebruikte ondersteuning verandert XP en munten niet', async () => {
    const a = mk(), b = { ...mk(), id: 'kind-b' };
    await repo.saveProfile(a); await repo.saveProfile(b);
    const at = '2026-12-09T08:00:00.000Z';
    const base = { lessonId: 'g2-w02-l1', questionId: 'q1', subject: 'rekenen' as const, goal: 'g', correct: true, firstTry: true, hintsUsed: 0, tries: 1, ms: 1000, at };
    await repo.recordAttempt({ ...base, id: `${a.id}:x`, childId: a.id, support: ['voorgelezen', 'lettergrepen'] });
    await repo.recordAttempt({ ...base, id: `${b.id}:x`, childId: b.id });
    const r = (id: string) => ({ id: `${id}:g2-w02-l1:s1`, childId: id, lessonId: 'g2-w02-l1', subject: 'rekenen' as const, sessionId: 's1', correctFirstTry: 6, correctAfterHint: 0, total: 6, seconds: 300, at });
    await repo.saveResult(r(a.id)); await repo.saveResult(r(b.id));
    expect(await repo.balances(a.id)).toEqual(await repo.balances(b.id));
    const attempts = await repo.byChild('attempts', a.id);
    expect(attempts[0].support).toEqual(['voorgelezen', 'lettergrepen']);
  });
});
