import { describe, expect, it, vi } from 'vitest';

// Nep-Supabase: één profielrecord in child_records.
const state: { row: { payload: Record<string, unknown>; updated_at: string } | null; written?: { payload: Record<string, unknown>; updated_at: string } } = { row: null };
function q() {
  const b = {
    select: () => b, eq: () => b,
    maybeSingle: async () => ({ data: state.row, error: null }),
    update: (v: { payload: Record<string, unknown>; updated_at: string }) => { state.written = v; return { eq: () => ({ eq: () => ({ select: async () => ({ data: [{ updated_at: v.updated_at }], error: null }) }) }) }; }
  };
  return b;
}
vi.mock('../ai/cloud', () => ({ supabase: async () => ({ from: () => q() }), cloudStatus: async () => ({}), registerDevice: async () => {}, auditSchemaReady: async () => false }));

describe('gsm: Arabisch en islamitische inhoud aan/uit', () => {
  it('geeft null als de tablet nog niet synchroniseerde', async () => {
    const { remoteArabic, remoteSetArabic } = await import('./sync');
    state.row = null;
    expect(await remoteArabic('kind-1')).toBeNull();
    await expect(remoteSetArabic('kind-1', true)).rejects.toThrow(/Voortgang synchroniseren|synchroniseer/i);
  });
  it('verandert enkel arabicEnabled en maakt de versie nieuwer, ook bij een voorlopende tabletklok', async () => {
    const { remoteArabic, remoteSetArabic } = await import('./sync');
    const future = new Date(Date.now() + 60_000).toISOString();
    state.row = { payload: { id: 'kind-1', name: 'Testkind', grade: 2, arabicEnabled: true, theme: 'oceaan', updatedAt: future }, updated_at: future };
    expect(await remoteArabic('kind-1')).toBe(true);
    await remoteSetArabic('kind-1', false);
    const w = state.written!;
    expect(w.payload.arabicEnabled).toBe(false);
    expect(w.payload.theme).toBe('oceaan');
    expect(w.payload.name).toBe('Testkind');
    expect(new Date(w.updated_at).getTime()).toBeGreaterThan(new Date(future).getTime());
    expect(w.payload.updatedAt).toBe(w.updated_at);
  });
});
