import { beforeEach, describe, expect, it } from 'vitest';
import { resetDBForTests } from './db';
import { approvedContent, checkAudio, deleteContent, getMedia, listContent, saveDraft, saveMedia, setReviewStatus } from './contentRepo';

beforeEach(resetDBForTests);

const draft = { id: 'surah-112', type: 'soera-tekst' as const, title: 'Al-Ikhlas', text: '(tekst uit bron)', translation: 'betekenis', source: 'Leerkracht X, uit boek Y', license: 'toestemming leerkracht' };

describe('leerkracht-controle', () => {
  it('nieuwe inhoud is concept en niet zichtbaar voor kinderen', async () => {
    await saveDraft(draft);
    expect((await listContent())[0].status).toBe('concept');
    expect(await approvedContent()).toEqual([]);
  });
  it('vereist bron en licentie', async () => {
    await expect(saveDraft({ ...draft, source: '' })).rejects.toThrow(/bron/);
    await expect(saveDraft({ ...draft, license: '' })).rejects.toThrow(/gebruiksrechten/);
  });
  it('goedkeuren vraagt een naam; daarna zichtbaar', async () => {
    await saveDraft(draft);
    await expect(setReviewStatus('surah-112', 'goedgekeurd', '')).rejects.toThrow();
    await setReviewStatus('surah-112', 'goedgekeurd', 'Juf Amal');
    const ok = await approvedContent('soera-tekst');
    expect(ok).toHaveLength(1);
    expect(ok[0].reviewer).toBe('Juf Amal');
  });
  it('een wijziging na goedkeuring zet de status terug op concept', async () => {
    await saveDraft(draft);
    await setReviewStatus('surah-112', 'goedgekeurd', 'Juf Amal');
    await saveDraft({ ...draft, text: 'aangepast' });
    expect(await approvedContent()).toEqual([]);
  });
  it('afgekeurde inhoud blijft verborgen', async () => {
    await saveDraft(draft);
    await setReviewStatus('surah-112', 'afgekeurd', 'Meester Omar', 'fout in vers 2');
    expect(await approvedContent()).toEqual([]);
  });
  it('audio: enkel geluidsbestanden, verwijderen ruimt media op', async () => {
    expect(checkAudio(new Blob(['x'], { type: 'text/html' }))).toMatch(/geen geluidsbestand/);
    const mediaId = await saveMedia(new Blob(['abc'], { type: 'audio/mpeg' }));
    await saveDraft({ id: 'audio-letter-ب', type: 'audio-letter', title: 'baa', mediaId, source: 'opname leerkracht', license: 'eigen opname' });
    expect(await getMedia(mediaId)).toBeTruthy();
    await deleteContent('audio-letter-ب');
    expect(await getMedia(mediaId)).toBeUndefined();
  });
});
