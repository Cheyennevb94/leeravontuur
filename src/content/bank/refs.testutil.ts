// Onafhankelijke controle van databankvragen (enkel gebruikt door bank.test.ts).
// Herrekent verkleinwoorden, klankgroepen, eindletters, tellingen en leesvragen
// met EIGEN regels, en vergelijkt feiten met de nagekeken databank.
import type { Question } from '../../domain/types';
import { FACT_DB } from './facts';
import { DIMS, MVS, SENTENCES, SPLITS } from './taal/vormen';
import { NL_KNOWN } from './taal/known';
import { TAAL_DB } from './taal/taalDb';

const lc = (s: string) => s.toLowerCase();
const KNOWN = new Set(NL_KNOWN.map(lc));
const SENT = new Set(SENTENCES);
const MV = new Map(MVS.map((m) => [m.w, m.m]));
const MV_INV = new Map(MVS.map((m) => [m.m, m.w]));
const SPLIT = new Map(SPLITS.map((s) => [s.replace(/-/g, ''), s]));
const DIM_DATA = new Map(DIMS.map((d) => [d.w, d.d]));

/** Eigen regels voor het verkleinwoord (los van de databank). */
export function dimRule(w: string): string {
  const groups = w.match(/[aeiouy]+/g) ?? [];
  const mono = groups.length === 1;
  const short = mono && /(^|[^aeiou])[aeiou](l|n|r|m|ng)$/.test(w);
  if (/[^aeiou][aou]$/.test(w)) return `${w}${w.slice(-1)}tje`;
  if (/[aeiouw]$/.test(w)) return `${w}tje`;
  if (/ng$/.test(w)) return short ? `${w}etje` : `${w}je`;
  if (/m$/.test(w)) return short ? `${w}metje` : `${w}pje`;
  if (/[lnr]$/.test(w)) return short ? `${w}${w.slice(-1)}etje` : `${w}tje`;
  return `${w}je`;
}
function dimCat(w: string, d: string): string {
  const rest = d.slice(w.length);
  return rest.endsWith('etje') && rest.length >= 4 ? '-etje' : rest.endsWith('pje') ? '-pje' : rest.endsWith('tje') ? '-tje' : '-je';
}
function mvCat(w: string, m: string): string {
  if (m.endsWith("'s")) return "met -'s";
  if (m.endsWith('eren') && !w.endsWith('er')) return 'met -eren';
  if (m.endsWith('s')) return 'met -s';
  return 'met -en';
}
const isOpen = (s: string) => /[aeiouy]$/.test(s);
const norm = (s: string) => s.toLowerCase().replace(/[.,?!]/g, '').replace(/\s+/g, ' ').trim();
const wordsIn = (text: string) => text.toLowerCase().split(/[^a-zà-ÿ0-9'’-]+/).filter(Boolean);
const hasWord = (text: string, phrase: string) => {
  const t = ` ${wordsIn(text).join(' ')} `;
  return t.includes(` ${wordsIn(phrase).join(' ')} `);
};
const rime = (w: string) => (w.match(/[aeiouy]+[^aeiouy]*$/) ?? [''])[0];
const onset = (w: string) => (w.match(/^[^aeiouy]*/) ?? [''])[0];

export function checkRef(ref: string, q: Question): string[] {
  const e: string[] = [];
  const ans = 'answer' in q ? q.answer : null;
  const a = typeof ans === 'string' ? ans : '';
  const opts = 'options' in q ? q.options : [];
  const others = opts.filter((o) => o !== a);
  const [kind, ...restParts] = ref.split(':');
  const rest = restParts.join(':');
  const need = (cond: boolean, msg: string) => { if (!cond) e.push(msg); };
  switch (kind) {
    case 'known': need(KNOWN.has(lc(a)), `${a} niet gekend`); others.forEach((o) => need(!KNOWN.has(lc(o)), `afleider ${o} is een gekend woord`)); break;
    case 'unknown': need(!KNOWN.has(lc(a)), `${a} is juist geschreven`); others.forEach((o) => need(KNOWN.has(lc(o)), `${o} niet gekend`)); break;
    case 'fill': need(KNOWN.has(lc(rest.replace('_', a))), `${rest} + ${a} niet gekend`); others.forEach((o) => need(!KNOWN.has(lc(rest.replace('_', o))), `${rest} + ${o} ook gekend`)); break;
    case 're': { const re = new RegExp(rest); need(re.test(a), `${a} voldoet niet aan ${rest}`); others.forEach((o) => need(!re.test(o), `afleider ${o} voldoet ook`)); break; }
    case 'cnt': { const re = new RegExp(rest); const toks = (q.visual ?? '').split(' · '); need(Number(a) === toks.filter((t) => re.test(t)).length, `telling ${a} fout`); break; }
    case 'pair': { const re = new RegExp(rest); need(a.split(' en ').every((t) => re.test(t)), `paar ${a} fout`); others.forEach((o) => need(!o.split(' en ').every((t) => re.test(t)), `afleider ${o} voldoet ook`)); break; }
    case 'dim': { const d = dimRule(rest); need(DIM_DATA.get(rest) === d, `databank ${rest}: ${DIM_DATA.get(rest)} ≠ regel ${d}`); need(a === d, `verkleinwoord ${a} ≠ ${d}`); others.forEach((o) => need(o !== d, 'afleider juist')); break; }
    case 'undim': need(dimRule(a) === rest, `${a} → ${dimRule(a)} ≠ ${rest}`); others.forEach((o) => need(dimRule(o) !== rest, `afleider ${o} geeft ook ${rest}`)); break;
    case 'dimsuf': need(dimCat(rest, dimRule(rest)) === a, `stukje ${a} fout voor ${rest}`); break;
    case 'dimsel': need(dimCat(a, dimRule(a)) === rest, `${a} krijgt geen ${rest}`); others.forEach((o) => need(dimCat(o, dimRule(o)) !== rest, `afleider ${o} krijgt ook ${rest}`)); break;
    case 'dimklopt': { const [w, c] = rest.split('|'); need((dimRule(w) === c) === (a === 'Ja'), `klopt ${w}/${c}`); break; }
    case 'dimpairs': { const ok = (o: string) => { const [w, d] = o.split(' → '); return dimRule(w) === d; }; need(!ok(a), `${a} is juist`); others.forEach((o) => need(ok(o), `${o} is fout`)); break; }
    case 'mv': need(MV.get(rest) === a, `meervoud ${a} ≠ ${MV.get(rest)}`); others.forEach((o) => need(o !== MV.get(rest), 'afleider juist')); break;
    case 'ev': need(MV_INV.get(rest) === a, `enkelvoud ${a} ≠ ${MV_INV.get(rest)}`); break;
    case 'mvsoort': need(mvCat(rest, MV.get(rest)!) === a, `soort ${a}`); break;
    case 'mvsel': need(mvCat(a, MV.get(a)!) === rest, `${a} niet ${rest}`); others.forEach((o) => need(mvCat(o, MV.get(o)!) !== rest, `afleider ${o} ook ${rest}`)); break;
    case 'mvklopt': { const [w, c] = rest.split('|'); need((MV.get(w) === c) === (a === 'Ja'), `klopt ${w}/${c}`); break; }
    case 'mvpairs': { const ok = (o: string) => { const [w, m] = o.split(' → '); return MV.get(w) === m; }; need(!ok(a), `${a} is juist`); others.forEach((o) => need(ok(o), `${o} is fout`)); break; }
    case 'open': need((isOpen(rest) ? 'open' : 'gesloten') === a, `${rest} ${a}`); break;
    case 'split': need(SPLIT.get(rest) === a, `split ${a} ≠ ${SPLIT.get(rest)}`); need(a.replace(/-/g, '') === rest, 'split ≠ woord'); others.forEach((o) => need(o !== SPLIT.get(rest), 'afleider juist')); break;
    case 'nsplit': need(Number(a) === SPLIT.get(rest)!.split('-').length, `aantal ${a}`); break;
    case 'klank': need((isOpen(rest) ? 'lang' : 'kort') === a, `klank ${rest} ${a}`); break;
    case 'join': need(Array.isArray(ans) && ans.join('') === rest, 'volgorde ≠ woord'); break;
    case 'zin': need(SENT.has(a), `${a} geen gekende zin`); others.forEach((o) => { need(!SENT.has(o), `afleider ${o} is juist`); need(norm(o) === norm(a), `afleider ${o} is een andere zin`); }); break;
    case 'zinfout': need(!SENT.has(a) && SENTENCES.some((s) => norm(s) === norm(a)), `${a} is geen foute versie`); others.forEach((o) => need(SENT.has(o), `${o} is fout`)); break;
    case 'zinorder': need(Array.isArray(ans) && SENT.has(ans.join(' ')), 'zin niet gekend'); break;
    case 'endmark': { const hits = SENTENCES.filter((s) => q.prompt.includes(`${s.slice(0, -1)} …`)); need(hits.length === 1 && hits[0].endsWith(a), `leesteken ${a}`); break; }
    case 'cap': { need(SENT.has(rest), 'zin niet gekend'); const ws = rest.split(' ').map((t) => t.replace(/[.,?!]/g, '')); const capd = ws.slice(1).filter((t) => /^[A-ZÀ-Ý]/.test(t)).map(lc); need(capd.includes(a), `${a} heeft geen hoofdletter`); others.forEach((o) => need(ws.slice(1).includes(o), `${o} staat niet (klein) in de zin`)); break; }
    case 'ncap': need(Number(a) === (rest.match(/[A-ZÀ-Ý]/g) ?? []).length, 'aantal hoofdletters'); need(SENT.has(rest), 'zin niet gekend'); break;
    case 'dt': { const [w, v] = rest.split('|'); const stem = v.replace(/(eren|en|e)$/, ''); need(stem.slice(-1) === w.slice(-1), `verlengen ${v} past niet bij ${w}`); need(a === v, `${a} ≠ ${v}`); others.forEach((o) => need(!KNOWN.has(lc(o)), `afleider ${o} gekend`)); break; }
    case 'mc': case 'pab': case 'pba': case 'pk': case 'cat': case 'catniet': e.push(...checkFact(kind, rest, a, others)); break;
    case 'lit': { const text = q.visual ?? ''; need(hasWord(text, a), `${a} staat niet in de tekst`); others.forEach((o) => need(!hasWord(text, o), `afleider ${o} staat ook in de tekst`)); break; }
    case 'litja': { const text = q.visual ?? ''; need(hasWord(text, rest) === (a === 'Ja'), `waar/niet waar ${rest}`); break; }
    case 'volg': { const text = q.visual ?? ''; const toks = Array.isArray(ans) ? ans : []; const idx = toks.map((t) => text.indexOf(t)); need(idx.every((i) => i >= 0), 'stukje niet in tekst'); for (let k = 1; k < idx.length; k++) need(idx[k - 1] < idx[k], 'volgorde fout'); break; }
    case 'speak': need(a === q.speak, `${a} ≠ gehoord ${q.speak}`); break;
    case 'rijm': need(rime(a) === rime(rest) && a !== rest, `${a} rijmt niet op ${rest}`); others.forEach((o) => need(rime(o) !== rime(rest), `${o} rijmt ook`)); break;
    case 'nietrijm': { const rs = others.map(rime); need(new Set(rs).size === 1 && rime(a) !== rs[0], 'rijmt niet als verwacht'); break; }
    case 'begin': need(onset(a) === onset(rest) && onset(a) !== '', `${a} begint niet als ${rest}`); others.forEach((o) => need(onset(o) !== onset(rest), `${o} begint ook zo`)); break;
    case 'maxlen': { const L = Math.max(...opts.map((o) => o.length)); need(a.length === L && opts.filter((o) => o.length === L).length === 1, 'langste woord'); break; }
    case 'len': need(Number(a) === Array.from(rest).length, `letters ${rest}`); break;
    case 'alfa': { const t = Array.isArray(ans) ? ans : []; for (let k = 1; k < t.length; k++) need(t[k - 1].localeCompare(t[k], 'nl') < 0, 'alfabet'); break; }
    case 'wissel': { const [w, l] = rest.split('|'); need(a === l + w.slice(onset(w).length), `wissel ${a}`); need(KNOWN.has(lc(a)), `${a} niet gekend`); break; }
    case 'comp': { const [x, y] = rest.split('|'); need(a === x + y, `samenstelling ${a}`); others.forEach((o) => need(o !== x + y, 'afleider juist')); break; }
    case 'compsplit': { const [x, y] = rest.split('|'); need(a === `${x} + ${y}`, `splitsing ${a}`); others.forEach((o) => need(o.replace(' + ', '') === x + y && o !== a, `afleider ${o}`)); break; }
    case 'compmiss': { const [x, word] = rest.split('|'); need(x + a === word, `${x} + ${a} ≠ ${word}`); others.forEach((o) => need(x + o !== word, `afleider ${o}`)); break; }
    case 'nwoorden': need(Number(a) === rest.split(' ').length, 'aantal woorden'); break;
    case 'zinsoort': { const m = rest.slice(-1); const want = m === '?' ? 'vraagzin' : m === '!' ? 'uitroepzin' : 'mededelende zin'; need(a === want, `zinsoort ${a}`); break; }
    case 'vraag': { const t = Array.isArray(ans) ? ans : []; const sent = t.join(' '); need(sent.endsWith('?') && /^[A-Z]/.test(sent), 'geen vraag'); need([...wordsIn(sent)].sort().join() === [...wordsIn(rest)].sort().join(), 'andere woorden'); break; }
    case 'wsel': { const ws = (w: string) => TAAL_DB.get(`ws:${w}`)?.ok[0]; need(ws(a) === rest, `${a} is geen ${rest}`); others.forEach((o) => need(ws(o) !== undefined && ws(o) !== rest, `afleider ${o}`)); break; }
    case 'wsja': { const [w, s] = rest.split('|'); need((TAAL_DB.get(`ws:${w}`)?.ok[0] === s) === (a === 'Ja'), `woordsoort ${w}/${s}`); break; }
    case 'zinlist': need(Array.isArray(ans) && TAAL_DB.get('zinnen')!.ok.includes(ans.join(' ')), 'zin niet gekend'); break;
    case 'zinok': need(TAAL_DB.get('zinnen')!.ok.includes(q.visual ?? '') === (a === 'Ja'), 'goede zin?'); break;
    case 'db': { const v = TAAL_DB.get(rest); need(v !== undefined, `onbekende sleutel ${rest}`); if (v) { need(v.ok.includes(a), `${a} ≠ ${v.ok.join('/')}`); others.forEach((o) => need(!v.ok.includes(o) && (!v.bad || v.bad.includes(o)), `afleider ${o}`)); } break; }
    default: e.push(`onbekende controle ${kind}`);
  }
  return e;
}

function checkFact(kind: string, rest: string, a: string, others: string[]): string[] {
  const e: string[] = [];
  const [topic, theme, ...k] = rest.split(':');
  const key = k.join(':');
  const th = FACT_DB[topic]?.find((t) => t.id === theme);
  if (!th) return [`thema ${topic}/${theme} onbekend`];
  const P = th.pairs ?? [];
  const has = (x: string, y: string) => P.some((p) => p.a === x && p.b === y);
  switch (kind) {
    case 'mc': { const m = th.mc![Number(key)]; if (m.a !== a) e.push(`mc ${a} ≠ ${m.a}`); others.forEach((o) => { if (!m.w.includes(o)) e.push(`afleider ${o} niet uit de databank`); }); break; }
    case 'pab': if (!has(key, a)) e.push(`${key} → ${a} niet in databank`); others.forEach((o) => { if (has(key, o)) e.push(`afleider ${o} ook juist`); }); break;
    case 'pba': if (!has(a, key)) e.push(`${a} → ${key} niet in databank`); others.forEach((o) => { if (has(o, key)) e.push(`afleider ${o} ook juist`); }); break;
    case 'pk': { const [x, y] = key.split('|'); if (has(x, y) !== (a === 'Ja')) e.push(`klopt ${x}/${y}`); break; }
    case 'cat': { const c = th.cats!.find((x) => x.name === key)!; if (!c.items.includes(a)) e.push(`${a} niet in ${key}`); others.forEach((o) => { if (c.items.includes(o)) e.push(`afleider ${o} ook in ${key}`); }); break; }
    case 'catniet': { const c = th.cats!.find((x) => x.name === key)!; if (c.items.includes(a)) e.push(`${a} hoort wel bij ${key}`); others.forEach((o) => { if (!c.items.includes(o)) e.push(`${o} hoort niet bij ${key}`); }); break; }
  }
  return e;
}
