// Nagekeken databank voor taalvragen, als opzoektabel voor de tests:
// sleutel → juiste antwoorden (ok) en, waar nodig, de toegelaten foute keuzes (bad).
import { AANVUL, ARTICLES, parseTagged, SOORTEN, TAGGED, VERBIND, WORDS, ZINNEN } from './taalbeschouwing';

export interface DbEntry { ok: string[]; bad?: string[] }
export const TAAL_DB = new Map<string, DbEntry>();
for (const w of WORDS) TAAL_DB.set(`ws:${w.w}`, { ok: [w.s], bad: SOORTEN.filter((s) => s !== w.s) });
for (const [w, a] of ARTICLES) TAAL_DB.set(`art:${w}`, { ok: [a], bad: [a === 'de' ? 'het' : 'de'] });
TAGGED.forEach((t, i) => {
  const ws = parseTagged(t);
  for (const s of SOORTEN) {
    TAAL_DB.set(`zws:${i}:${s}`, { ok: ws.filter((x) => x.s === s).map((x) => x.w), bad: ws.filter((x) => x.s !== s).map((x) => x.w) });
    TAAL_DB.set(`zwsn:${i}:${s}`, { ok: [String(ws.filter((x) => x.s === s).length)] });
  }
});
for (const v of VERBIND) TAAL_DB.set(`verbind:${v.a}`, { ok: [v.c], bad: v.bad });
for (const v of AANVUL) TAAL_DB.set(`aanvul:${v.s}`, { ok: [v.a], bad: v.bad });
TAAL_DB.set('zinnen', { ok: ZINNEN });
