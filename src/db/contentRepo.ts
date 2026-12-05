// Leerkracht-controle voor Arabische en religieuze inhoud.
// Regels (zie CURRICULUM.md en .claude/skills/leeravontuur-arabisch):
// - De app bevat zelf GEEN Koranteksten of recitaties. Een ouder of leerkracht
//   importeert ze uit een gecontroleerde bron, met bronvermelding en licentie.
// - Alles start als 'concept'. Kinderen zien enkel 'goedgekeurd'.
// - Goedkeuren vraagt de naam van de controleur en een bevestiging.
// - Bij elke inhoudelijke wijziging valt de status terug naar 'concept'.
import { getDB } from './db';
import type { MediaItem, ReviewedContent, ReviewStatus } from '../domain/types';
import { uid } from '../domain/rng';

export const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
const AUDIO_TYPES = /^audio\/(mpeg|mp3|mp4|aac|ogg|wav|x-wav|webm|x-m4a|m4a)$/;

export type ContentDraft = Omit<ReviewedContent, 'status' | 'updatedAt' | 'reviewer' | 'reviewNote' | 'reviewedAt'>;

export function validateDraft(d: ContentDraft): string | null {
  if (!d.id || !/^[a-z0-9-]+$/i.test(d.id.replace(/[؀-ۿ]/g, 'x'))) return 'Ongeldige id.';
  if (!d.title.trim()) return 'Geef een titel.';
  if (d.source.trim().length < 3) return 'Vermeld de bron (bijvoorbeeld de website, het boek of de leerkracht).';
  if (d.license.trim().length < 2) return 'Vermeld de gebruiksrechten (licentie of toestemming).';
  if ((d.type === 'soera-tekst' || d.type === 'verhaal') && !(d.text ?? '').trim()) return 'De tekst is leeg.';
  if ((d.type === 'audio-letter' || d.type === 'audio-recitatie') && !d.mediaId) return 'Voeg een geluidsbestand toe.';
  if ((d.text ?? '').length > 20000 || (d.translation ?? '').length > 20000) return 'De tekst is te lang.';
  return null;
}

/** Bewaart of wijzigt inhoud. Elke wijziging zet de status terug op 'concept'. */
export async function saveDraft(d: ContentDraft): Promise<ReviewedContent> {
  const err = validateDraft(d);
  if (err) throw new Error(err);
  const item: ReviewedContent = { ...d, title: d.title.trim(), source: d.source.trim(), license: d.license.trim(), status: 'concept', updatedAt: new Date().toISOString() };
  const db = await getDB();
  const tx = db.transaction(['content', 'media'], 'readwrite');
  const prev = await tx.objectStore('content').get(d.id);
  // Oude opname opruimen als ze vervangen wordt.
  if (prev?.mediaId && prev.mediaId !== d.mediaId) await tx.objectStore('media').delete(prev.mediaId);
  await tx.objectStore('content').put(item);
  await tx.done;
  return item;
}

export async function setReviewStatus(id: string, status: Exclude<ReviewStatus, 'concept'>, reviewer: string, note = ''): Promise<ReviewedContent> {
  if (reviewer.trim().length < 2) throw new Error('Vul de naam van de controleur in.');
  const db = await getDB();
  const cur = await db.get('content', id);
  if (!cur) throw new Error('Niet gevonden.');
  const next: ReviewedContent = { ...cur, status, reviewer: reviewer.trim(), reviewNote: note.trim() || undefined, reviewedAt: new Date().toISOString() };
  await db.put('content', next);
  return next;
}

export async function listContent(): Promise<ReviewedContent[]> {
  return (await (await getDB()).getAll('content')).sort((a, b) => a.id.localeCompare(b.id));
}

/** Enkel goedgekeurde inhoud: dit is wat kinderen te zien krijgen. */
export async function approvedContent(type?: ReviewedContent['type']): Promise<ReviewedContent[]> {
  const all = await (await getDB()).getAllFromIndex('content', 'byStatus', 'goedgekeurd');
  return all.filter((c) => !type || c.type === type).sort((a, b) => a.id.localeCompare(b.id));
}

export async function deleteContent(id: string): Promise<void> {
  const db = await getDB();
  const cur = await db.get('content', id);
  const tx = db.transaction(['content', 'media'], 'readwrite');
  await tx.objectStore('content').delete(id);
  if (cur?.mediaId) await tx.objectStore('media').delete(cur.mediaId);
  await tx.done;
}

export function checkAudio(blob: Blob): string | null {
  if (blob.size === 0) return 'Het bestand is leeg.';
  if (blob.size > MAX_AUDIO_BYTES) return 'Het bestand is groter dan 15 MB.';
  const type = blob.type.split(';')[0];
  if (!AUDIO_TYPES.test(type)) return 'Dit is geen geluidsbestand (mp3, m4a, ogg, wav of webm).';
  return null;
}

export async function saveMedia(blob: Blob): Promise<string> {
  const err = checkAudio(blob);
  if (err) throw new Error(err);
  const item: MediaItem = { id: `media-${uid()}`, mime: blob.type.split(';')[0], blob, createdAt: new Date().toISOString() };
  await (await getDB()).put('media', item);
  return item.id;
}

export async function getMedia(id: string): Promise<MediaItem | undefined> {
  return (await getDB()).get('media', id);
}

export async function deleteMedia(id: string): Promise<void> {
  await (await getDB()).delete('media', id);
}
