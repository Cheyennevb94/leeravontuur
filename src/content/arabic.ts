import type { Lesson, Question } from '../domain/types';
import { hashString, pick, rng, sample, type Rand } from '../domain/rng';
import { choice } from './helpers';
import { ARABIC_LEVELS, DAMMA, FATHA, HARAKAT, KASRA, LETTERS, SENTENCES, SHADDA, SUKUN, SURAHS, TANWIN, VALUES, WORDS } from './arabicData';

const S = 'arabisch' as const;
const base = (id: string, goal: string, hint: string, explain: string) => ({ id, subject: S, goal, hint, explain, rtl: true, needsReview: true });

function lettersFor(level: number) {
  if (level === 0) return LETTERS.slice(0, 7);
  if (level === 1) return LETTERS.slice(7, 15);
  if (level === 2) return LETTERS.slice(15);
  return LETTERS;
}

function vowelQuestion(r: Rand, id: string, h: (typeof HARAKAT)[number]): Question {
  const l = pick(r, LETTERS.filter((x) => x.ch !== 'ا'));
  const ans = l.sound + h.vowel;
  const others = sample(r, LETTERS.filter((x) => x.sound !== l.sound && x.ch !== 'ا'), 2).map((x) => x.sound + h.vowel);
  const otherVowel = HARAKAT.filter((x) => x.name !== h.name).map((x) => l.sound + x.vowel);
  return choice(r, { ...base(id, `ar-${h.name}`, `De ${h.name} is ${h.where} en klinkt als "${h.vowel}".`, `${l.ch}${h.mark} lees je als "${ans}".`), visual: l.ch + h.mark }, 'Hoe lees je dit?', ans, [...others, ...otherVowel]);
}

export function arabicQuestion(level: number, r: Rand, id: string): Question {
  const lv = ARABIC_LEVELS[Math.min(level, ARABIC_LEVELS.length - 1)];
  switch (lv.focus) {
    case 'letters': {
      const pool = lettersFor(level);
      const l = pick(r, pool);
      const others = sample(r, pool.filter((x) => x.ch !== l.ch && x.name.toLowerCase() !== l.name.toLowerCase()), 5);
      if (r() < 0.5) {
        return choice(r, { ...base(id, 'ar-letters', 'Kijk naar de puntjes: hoeveel en waar?', `Dit is de letter ${l.name}.`), visual: l.ch }, 'Hoe heet deze letter?', l.name, others.map((x) => x.name));
      }
      return choice(r, base(id, 'ar-letters', 'Zoek de vorm die bij de naam past.', `${l.name} schrijf je zo: ${l.ch}`), `Welke letter is ${l.name}?`, l.ch, others.map((x) => x.ch));
    }
    case 'fatha':
      return vowelQuestion(r, id, HARAKAT[0]);
    case 'kasra':
      return vowelQuestion(r, id, HARAKAT[1]);
    case 'damma':
      return vowelQuestion(r, id, HARAKAT[2]);
    case 'harakat': {
      const h = pick(r, HARAKAT);
      if (r() < 0.5) return vowelQuestion(r, id, h);
      return choice(r, { ...base(id, 'ar-harakat', 'Waar staat het teken: boven of onder?', `Dit teken is de ${h.name}.`), visual: 'ب' + h.mark }, 'Welk klinkerteken zie je?', h.name, HARAKAT.filter((x) => x.name !== h.name).map((x) => x.name).concat(['sukun']));
    }
    case 'tanwin': {
      const t = pick(r, TANWIN);
      const l = pick(r, LETTERS.filter((x) => x.ch !== 'ا'));
      const ans = l.sound + t.vowel;
      return choice(r, { ...base(id, 'ar-tanwin', 'Twee tekens: je hoort er een n achter.', `${l.ch}${t.mark} lees je als "${ans}".`), visual: l.ch + t.mark }, 'Hoe lees je dit?', ans, TANWIN.filter((x) => x.name !== t.name).map((x) => l.sound + x.vowel).concat([l.sound + t.vowel.replace('n', '')]));
    }
    case 'madd': {
      const l = pick(r, LETTERS.filter((x) => !['ا', 'و', 'ي'].includes(x.ch)));
      const forms = [
        { s: l.ch + FATHA + 'ا', v: 'aa' },
        { s: l.ch + KASRA + 'ي', v: 'ie' },
        { s: l.ch + DAMMA + 'و', v: 'oe' }
      ];
      const f = pick(r, forms);
      const ans = l.sound + f.v;
      return choice(r, { ...base(id, 'ar-madd', 'Een alif, waw of ya na de klinker maakt hem lang.', `${f.s} lees je lang: "${ans}".`), visual: f.s }, 'Hoe lees je dit (lang)?', ans, forms.filter((x) => x.v !== f.v).map((x) => l.sound + x.v).concat([l.sound]));
    }
    case 'sukun': {
      const a = pick(r, LETTERS.filter((x) => x.ch !== 'ا'));
      const b = pick(r, LETTERS.filter((x) => x.ch !== 'ا' && x.ch !== a.ch));
      const ans = a.sound + 'a' + b.sound;
      return choice(r, { ...base(id, 'ar-sukun', 'Een sukun (rondje) betekent: geen klinker.', `${a.ch}${FATHA}${b.ch}${SUKUN} lees je als "${ans}".`), visual: a.ch + FATHA + b.ch + SUKUN }, 'Hoe lees je dit?', ans, [ans + 'a', a.sound + 'i' + b.sound, a.sound + 'a' + b.sound + 'oe']);
    }
    case 'shadda': {
      const a = pick(r, LETTERS.filter((x) => x.ch !== 'ا'));
      const b = pick(r, LETTERS.filter((x) => x.ch !== 'ا' && x.connectsLeft));
      const ans = `${a.sound}a${b.sound}${b.sound}a`;
      return choice(r, { ...base(id, 'ar-shadda', 'De shadda (w-vormpje) maakt de letter dubbel.', `${a.ch}${FATHA}${b.ch}${SHADDA}${FATHA} lees je als "${ans}".`), visual: a.ch + FATHA + b.ch + SHADDA + FATHA }, 'Hoe lees je dit?', ans, [`${a.sound}a${b.sound}a`, `${a.sound}${b.sound}a`, `${a.sound}a${b.sound}${b.sound}i`]);
    }
    case 'connect': {
      const non = LETTERS.filter((x) => !x.connectsLeft);
      const yes = LETTERS.filter((x) => x.connectsLeft);
      const l = pick(r, non);
      return choice(r, base(id, 'ar-connect', 'Zes letters verbinden nooit met de letter erna: ا د ذ ر ز و.', `${l.name} (${l.ch}) verbindt niet met de volgende letter.`), 'Welke letter verbindt NIET met de letter erna?', l.ch, sample(r, yes, 3).map((x) => x.ch));
    }
    case 'words': {
      const w = pick(r, WORDS);
      return choice(r, { ...base(id, 'ar-words', `Lees klank per klank: ${w.tr}.`, `${w.ar} (${w.tr}) betekent "${w.nl}".`), visual: w.ar }, 'Wat betekent dit woord?', `${w.emoji} ${w.nl}`, sample(r, WORDS.filter((x) => x.nl !== w.nl), 3).map((x) => `${x.emoji} ${x.nl}`));
    }
    case 'sentences': {
      if (r() < 0.4) {
        const v = pick(r, VALUES);
        return choice(r, { ...base(id, 'ar-waarden', 'Denk aan hoe je anderen graag behandelt.', v.x), rtl: false }, v.q, v.a, v.w);
      }
      const s = pick(r, SENTENCES);
      return choice(r, { ...base(id, 'ar-sentences', 'Zoek eerst het woord dat je kent.', `${s.ar} betekent: ${s.nl}`), visual: s.ar }, 'Wat betekent deze zin?', s.nl, sample(r, SENTENCES.filter((x) => x.nl !== s.nl), 3).map((x) => x.nl));
    }
    default: {
      const s = pick(r, SURAHS);
      if (r() < 0.5) return choice(r, { ...base(id, 'ar-koranprep', 'Kijk in de lijst met soera’s bij je leerkracht.', `Soera ${s.name} heeft ${s.verses} verzen.`), rtl: false }, `Hoeveel verzen heeft soera ${s.name}?`, s.verses, [s.verses + 1, s.verses + 2, Math.max(1, s.verses - 1)].filter((x) => x !== s.verses));
      return choice(r, { ...base(id, 'ar-koranprep', 'De Nederlandse naam helpt je onthouden waarover de soera gaat.', `${s.name} betekent ongeveer "${s.nl}".`), rtl: false }, `Wat is de Nederlandse naam van soera ${s.name}?`, s.nl, sample(r, SURAHS.filter((x) => x.nr !== s.nr), 3).map((x) => x.nl));
    }
  }
}

export const ARABIC_LESSONS_PER_LEVEL = 6;

export function arabicLesson(level: number, n: number): Lesson {
  const lv = ARABIC_LEVELS[level];
  const id = `ar-l${String(level).padStart(2, '0')}-${n}`;
  const r = rng(hashString(id));
  const questions = Array.from({ length: 6 }, (_, i) => arabicQuestion(level, r, `${id}-q${i + 1}`));
  return {
    id,
    grade: 2,
    week: 0,
    index: n,
    subject: 'arabisch',
    title: `${lv.title} · les ${n}`,
    goals: [`ar-${lv.focus}`],
    minutes: 6,
    intro: `${lv.baghdadiStep}. Lees rustig, klank per klank.`,
    questions
  };
}
