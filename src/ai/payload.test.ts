import { describe, expect, it } from 'vitest';
import { coachBody, NEVER_TO_AI } from './payload';
import { newProfile } from '../db/repo';
import { sanitizeSupport } from '../domain/support';
import type { CoachRequest } from '../../supabase/functions/_shared/contract.ts';

describe('leerondersteuning gaat nooit naar de AI-coach', () => {
  it('haalt gevoelige profielvelden uit elk verzoek, ook bij een gespreid profiel', () => {
    const child = { ...newProfile({ name: 'Lina', age: 7, grade: 2, avatar: { kind: 'meisje', emoji: '👧', accessories: [] }, favoriteColors: [], favoriteThemes: [], theme: 'oceaan', arabicLevel: 0, arabicEnabled: false }), support: sanitizeSupport({ reading: { font: 'opendyslexic', syllables: true }, math: { blocks: true } }) };
    // Per ongeluk het hele profiel meegegeven: support, a11y, naam en leeftijd mogen er niet in zitten.
    const req = { ...(child as unknown as Record<string, unknown>), mode: 'uitleg', text: '3 + 4' } as unknown as CoachRequest;
    const body = coachBody(req, child.id);
    for (const k of NEVER_TO_AI) expect(body, k).not.toHaveProperty(k);
    const json = JSON.stringify(body);
    expect(json).not.toMatch(/opendyslexic|syllables|numberLine|"support"|Lina/);
    expect(body.childId).toBe(child.id);
    expect(body.text).toBe('3 + 4');
  });

  it('laat een gewoon verzoek ongemoeid', () => {
    const req = { mode: 'hint', text: '12 - 5', childId: 'k1' } as unknown as CoachRequest;
    expect(coachBody(req)).toEqual({ mode: 'hint', text: '12 - 5', childId: 'k1' });
  });
});
