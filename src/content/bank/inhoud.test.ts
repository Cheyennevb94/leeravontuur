// Regressietests voor inhoudsfouten uit de review van de oefenbank (taal, WO,
// rekenen). Elke test maakt veel oefeningen met verschillende seeds en kijkt
// of een eerder gevonden fout niet terugkomt.
import { describe, expect, it } from 'vitest';
import { bankItem, TOPICS } from './index';
import type { Question } from '../../domain/types';
import type { BankItem } from './types';
import { FACT_DB } from './facts';
import { DIMS, MVS, SENTENCES } from './taal/vormen';

const LEVELS = [1, 2, 3, 4, 5] as const;

/** `n` oefeningen per niveau. */
function items(topicId: string, n: number, levels: readonly number[] = LEVELS): BankItem[] {
  const out: BankItem[] = [];
  for (const L of levels) for (let s = 0; s < n; s++) out.push(bankItem(topicId, L, s));
  return out;
}
/** Alle tekst van een vraag die een kind ziet of hoort. */
function texts(q: Question): string[] {
  const t = [q.prompt, q.hint, q.explain, q.visual ?? '', q.speak ?? ''];
  if ('options' in q) t.push(...q.options);
  if ('tokens' in q) t.push(...q.tokens);
  if ('answer' in q) t.push(...(Array.isArray(q.answer) ? q.answer : [String(q.answer)]));
  return t;
}
const allText = (it: BankItem) => texts(it.question).join(' ¦ ');
/** Geef de eerste paar treffers terug (handig bij een falende test). */
function hits(list: BankItem[], bad: (it: BankItem) => boolean, n = 5): string[] {
  return list.filter(bad).slice(0, n).map((it) => `${it.templateId} L${it.level} s${it.seed}: ${allText(it).slice(0, 300)}`);
}

describe('begrijpend lezen: correcte zinnen', () => {
  const list = items('nl-begrijpend-lezen', 700); // 3500 teksten
  const all = (it: BankItem) => allText(it);

  it('lidwoorden en die/dat kloppen (het konijn … dat, de kat … die)', () => {
    const HET = 'konijn|springtouw|nijlpaard|paard|schaap|hert|bos|strand|park|zwembad';
    const DE = 'kat|hond|cavia|hamster|schildpad|papegaai|goudvis|leeuw|giraf|zebra|aap|pinguïn|ijsbeer|tijger|vlieger|bal|puzzel|tol|knuffel|zaklamp|hoepel|koe|eend|reiger|haas|geit|zwaan';
    expect(hits(list, (it) => new RegExp(`\\bde (${HET})\\b`, 'i').test(all(it)))).toEqual([]);
    expect(hits(list, (it) => new RegExp(`\\bhet (${DE})\\b`, 'i').test(all(it)))).toEqual([]);
    expect(hits(list, (it) => new RegExp(`\\b(${HET}) die\\b`, 'i').test(all(it)))).toEqual([]);
    expect(hits(list, (it) => new RegExp(`\\b(${DE}) dat\\b`, 'i').test(all(it)))).toEqual([]);
  });

  it('geen onverbogen bijvoeglijk naamwoord vóór een zelfstandig naamwoord (een geel deur, in de paars tent)', () => {
    const KLEUR = 'rood|blauw|groen|geel|paars|zwart';
    expect(hits(list, (it) => new RegExp(`\\b(een|de|het|die|dat) (${KLEUR}) [a-z]`, 'i').test(all(it)))).toEqual([]);
  });

  it('plaatsen met het juiste voorzetsel en enkel waar het past', () => {
    expect(hits(list, (it) => /\bin (de markt|het strand)\b|\bop (het bos|het park|de bib|het zwembad|de zoo|de speeltuin)\b/i.test(all(it)))).toEqual([]);
    expect(hits(list, (it) => /picknick\w* (in|op) (de bib|de markt|het zwembad|de zoo|de speeltuin)/i.test(all(it)))).toEqual([]);
    expect(hits(list, (it) => /spelen ze (in|op) (de markt|de bib|de zoo)/i.test(all(it)))).toEqual([]);
  });

  it('gerechten en dieren passen bij het verhaal', () => {
    expect(hits(list, (it) => /bakken ze (soep|spaghetti|frietjes|lasagne|stoofvlees)/.test(all(it)))).toEqual([]);
    expect(hits(list, (it) => /onderweg zien ze een (goudvis|hamster|papegaai|cavia)/i.test(all(it)))).toEqual([]);
    expect(hits(list, (it) => /in de zoo[^¦]*(de|het) (kat|hond|hamster|goudvis|cavia) het leukst/i.test(all(it)))).toEqual([]);
  });
});

describe('spelling: luistervragen zijn te beantwoorden', () => {
  it.each(['nl-eiij', 'nl-auou', 'nl-gch', 'nl-dt'])('%s: geen "Welk woord hoor je?" met twee schrijfwijzen van hetzelfde woord', (id) => {
    const list = items(id, 300, [1, 2]);
    expect(hits(list, (it) => it.question.prompt === 'Luister. Welk woord hoor je?')).toEqual([]);
  });
});

describe('WO: elke vraag heeft precies één verdedigbaar antwoord', () => {
  const ids = ['wo-verkeer', 'wo-natuur', 'wo-lichaam', 'wo-tijdruimte'];
  const list = ids.flatMap((id) => items(id, 400));

  it('"Wat hoort er niet bij?" noemt altijd de groep', () => {
    const niet = [...list, ...items('nl-woordenschat', 400), ...items('fr-kennismaking', 400)].filter((it) => it.question.prompt.startsWith('Wat hoort er niet bij?'));
    expect(niet.length).toBeGreaterThan(50);
    expect(hits(niet, (it) => !/De groep is: [^.]+\./.test(it.question.prompt))).toEqual([]);
    expect(hits(niet, (it) => /De groep is: ("l[ae]"|afscheid te nemen|goeiedag te zeggen)\./.test(it.question.prompt))).toEqual([]);
  });

  it('geen dubbelzinnige koppels (navel onder je mond, huisarts, wortels, kip/vogel, windrichting)', () => {
    expect(hits(list, (it) => /navel zit onder je mond/.test(allText(it)))).toEqual([]);
    expect(hits(list, (it) => /water naar boven brengen/.test(allText(it)))).toEqual([]);
    expect(hits(list, (it) => /kippenhok/.test(allText(it)))).toEqual([]);
    expect(hits(list, (it) => /woord voor een plaats/.test(allText(it)))).toEqual([]);
    expect(hits(list, (it) => /zebrapad: de plek voor voetgangers/.test(allText(it)))).toEqual([]);
    const huisarts = list.filter((it) => it.question.prompt === 'Wat doet een huisarts?');
    expect(huisarts.length).toBeGreaterThan(0);
    for (const it of huisarts) {
      const q = it.question as Extract<Question, { options: string[] }>;
      expect(q.options.filter((o) => /als je ziek bent|zieke mensen/.test(o)), q.options.join(' | ')).toHaveLength(1);
    }
  });

  it('woonplaatsen en verkeerskoppels zonder twijfel (bij in een nest, opzichter en groen licht)', () => {
    expect(hits(list, (it) => /\b(nest|hol|burcht)\b/.test(it.question.prompt) && /woont/.test(it.question.prompt))).toEqual([]);
    expect(hits(list, (it) => /gemachtigd opzichter: je mag oversteken/i.test(allText(it)))).toEqual([]);
  });

  it('werkwoord past bij een meervoud (eieren komen, ribben zitten)', () => {
    expect(hits(list, (it) => /Waar komt eieren|Eieren komt|Waar zit je ribben|Je ribben zit\b/.test(allText(it)))).toEqual([]);
    const lichaam = FACT_DB['wo-lichaam'].flatMap((t) => t.pairs ?? []);
    expect(lichaam.find((p) => p.a === 'ribben')?.pl).toBe(true);
    expect(FACT_DB['wo-natuur'].flatMap((t) => t.pairs ?? []).find((p) => p.a === 'eieren')?.pl).toBe(true);
  });

  it('plaatsen op het lichaam overlappen niet (een klopt-vraag met "Nee" is echt fout)', () => {
    const pairs = FACT_DB['wo-lichaam'].find((t) => t.id === 'lichaamsdelen')!.pairs!;
    expect(pairs.find((p) => p.a === 'kin')!.b).toBe('net onder je mond');
    expect(pairs.find((p) => p.a === 'navel')!.b).toBe('midden op je buik');
  });
});

describe('rekenen: duidelijke en realistische vragen', () => {
  it('schatten: de schatting ligt duidelijk het dichtst bij de echte uitkomst', () => {
    const list = items('rek-maaldeel', 1500, [3, 4, 5]).filter((it) => it.templateId === 'schatten');
    expect(list.length).toBeGreaterThan(100);
    const bad = list.filter((it) => {
      const m = /Schat: (\d+) × (\d+)/.exec(it.question.prompt)!;
      const exact = Number(m[1]) * Number(m[2]);
      const q = it.question as Extract<Question, { options: string[] }>;
      const d = (o: string) => Math.abs(Number(o) - exact);
      return Number(m[1]) % 10 === 5 || q.options.some((o) => o !== q.answer && d(o) <= d(q.answer));
    });
    expect(bad.slice(0, 5).map((it) => `${it.question.prompt} ${JSON.stringify((it.question as { options: string[] }).options)}`)).toEqual([]);
  });

  it.each(['rek-gewicht', 'rek-lengte'])('%s: op niveau 1-3 blijft alles tot 1000', (id) => {
    const list = items(id, 600, [1, 2, 3]);
    const big = (it: BankItem) => {
      const q = it.question;
      const nums = `${q.prompt} ${'answer' in q ? String(q.answer) : ''}`.match(/\d+/g) ?? [];
      return nums.some((n) => Number(n) > 1000);
    };
    expect(hits(list, big)).toEqual([]);
  });

  it('enkelvoud bij 1 (1 staaf, 1 munt, 1 sprong …)', () => {
    const PLURALS = 'platen|staven|blokjes|munten|sprongen|weken|dagen|appels|busjes|kinderen|stukken|bladzijden|stappen|jongens|supporters|vrienden|plantjes|hoeken|vierkanten|driehoeken|cirkels|minuten|kwartieren';
    const re = new RegExp(`(^|[^0-9,.\\d])1 (${PLURALS})\\b`);
    const rek = TOPICS.filter((t) => t.subject === 'rekenen').flatMap((t) => items(t.id, 300));
    expect(hits(rek, (it) => re.test(allText(it)))).toEqual([]);
    expect(hits(rek, (it) => /(seconden|minuten) zijn (1|één) /.test(allText(it)))).toEqual([]);
  });

  it('afleiders bij "deel van" zijn geloofwaardig (geen 103 bij een kwart van 12)', () => {
    const list = items('rek-breuken', 1000).filter((it) => it.templateId === 'deel-van-keuze');
    expect(list.length).toBeGreaterThan(50);
    const bad = list.filter((it) => {
      const n = Number(/van (\d+)\?/.exec(it.question.prompt)![1]);
      return (it.question as { options: string[] }).options.some((o) => Number(o) > 2 * n || Number(o) <= 0);
    });
    expect(bad.slice(0, 5).map((it) => `${it.question.prompt} ${(it.question as { options: string[] }).options}`)).toEqual([]);
  });

  it('realistische contexten: ijsjes tot € 5, geen fietstocht van honderden km, nuttige tips', () => {
    const geld = items('rek-geld', 600);
    const ijs = geld.filter((it) => /ijsje/.test(allText(it)));
    expect(ijs.length).toBeGreaterThan(20);
    const prijs = (t: string) => Number(t.replace(/[€\s]/g, '').replace(',', '.'));
    const teDuur = (it: BankItem) => {
      const m = /ijsje van (€ [\d,]+)/.exec(it.question.prompt);
      if (m && prijs(m[1]) > 5) return true;
      return /goedkoopst/.test(it.question.prompt) && ((it.question as { options?: string[] }).options ?? []).some((o) => prijs(o) > 5);
    };
    expect(hits(ijs, teDuur)).toEqual([]);
    const all = TOPICS.filter((t) => t.subject === 'rekenen').flatMap((t) => items(t.id, 200));
    expect(hits(all, (it) => { const m = /fiets\w*[^¦]*?(\d+) (km|kilometer)/.exec(it.question.prompt); return !!m && Number(m[1]) > 60; })).toEqual([]);
    expect(hits(all, (it) => /Het dubbel van \d+ is … \(Tip/.test(it.question.prompt))).toEqual([]);
    expect(hits(all, (it) => /Er zijn 0 /.test(allText(it)))).toEqual([]);
  });
});

describe('kleine taalfouten', () => {
  it('geen zwangere-man-emoji en geen poppenhuis-vis', () => {
    const list = TOPICS.flatMap((t) => items(t.id, 120));
    expect(hits(list, (it) => /🫃|🫄/u.test(allText(it)))).toEqual([]);
    expect(hits(list, (it) => /poppenhuis/.test(allText(it)))).toEqual([]);
    expect(hits(list, (it) => /een kleine (boek|huis|raam|ei|brood|dak|bed)\b/.test(allText(it)))).toEqual([]);
  });

  it('meervoud: -s en -\'s (of -en en -eren) staan niet samen als keuze', () => {
    const fam = (w: string) => { const m = MVS.find((x) => x.w === w)!.m; return m.endsWith('s') ? 's' : 'en'; };
    const list = items('nl-meervoud', 600).filter((it) => it.question.prompt.startsWith('Welk woord krijgt in het meervoud ook'));
    expect(list.length).toBeGreaterThan(50);
    expect(hits(list, (it) => { const q = it.question as { answer: string; options: string[] }; return q.options.some((o) => o !== q.answer && fam(o) === fam(q.answer)); })).toEqual([]);
  });

  it('verkleinwoorden: geen twijfelgevallen zoals omaatje', () => {
    expect(DIMS.some((d) => d.w === 'oma')).toBe(false);
  });

  it('leestekens: een punt i.p.v. een uitroepteken (of omgekeerd) telt nooit als fout', () => {
    const list = items('nl-hoofdletters', 800);
    const swapped = new Set(SENTENCES.flatMap((s) => (s.endsWith('!') ? [`${s.slice(0, -1)}.`] : s.endsWith('.') ? [`${s.slice(0, -1)}!`] : [])));
    // In "Welke zin is juist?" en "In welke zin staat een fout?" mag zo'n zin nooit als foute keuze staan.
    expect(hits(list, (it) => 'options' in it.question && it.question.options.some((o) => swapped.has(o)))).toEqual([]);
    // "Welk leesteken hoort achteraan?" biedt de twijfelkeuze niet aan.
    const marks = list.filter((it) => it.question.prompt.startsWith('Welk leesteken hoort achteraan?'));
    expect(marks.length).toBeGreaterThan(20);
    expect(hits(marks, (it) => { const q = it.question as { answer: string; options: string[] }; return (q.answer === '!' && q.options.includes('.')) || (q.answer === '.' && q.options.includes('!')); })).toEqual([]);
  });
});
