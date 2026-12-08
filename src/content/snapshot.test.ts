// Bevriest de inhoud van het 2de en 3de leerjaar. Kinderen hebben voortgang op
// les- en vraagids; als deze hash verandert, verandert er inhoud onder hun voeten.
// Verander de verwachte hash NOOIT om een test groen te krijgen.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { getProgram } from './program';

function fingerprint(g: 2 | 3): string {
  const h = createHash('sha256');
  for (const w of getProgram(g)) {
    h.update(`W${w.week}|${w.kind}|${w.title}|${w.weekGoal}\n`);
    for (const l of w.lessons) {
      h.update(`L${l.id}|${l.subject}|${l.title}|${l.goals.join(',')}|${l.creative ?? ''}\n`);
      for (const q of l.questions) {
        const ans = 'answer' in q ? JSON.stringify(q.answer) : `${(q as { hours: number }).hours}:${(q as { minutes: number }).minutes}`;
        const opts = 'options' in q ? q.options.join('¦') : 'tokens' in q ? q.tokens.join('¦') : '';
        h.update(`Q${q.id}|${q.kind}|${q.goal}|${q.prompt}|${ans}|${opts}|${q.visual ?? ''}|${q.speak ?? ''}|${q.hint}|${q.explain}\n`);
      }
    }
  }
  return h.digest('hex');
}

describe('inhoud 2de en 3de leerjaar is bevroren', () => {
  it('leerjaar 2', () => expect(fingerprint(2)).toBe('7ab9943eac810390d484e11d6ed7519d149e6705f4542fd17aec505e6fd21ec8'));
  it('leerjaar 3', () => expect(fingerprint(3)).toBe('c270c509f8e8cca95de12fe562c9fef6e3486fdd12af131d5cecac8dba886d62'));
});
