// Opdrachten die de online coach op een foto las (gestructureerde uitvoer)
// omzetten naar oefeningen. De app vertrouwt het model niet blind:
// - een opdracht met een herkenbare som is altijd wiskunde, wat het model ook zegt;
// - een antwoord van het model wordt enkel bewaard als de app het zelf narekent;
// - onleesbare opdrachten krijgen geen uitleg en geen antwoord.
import type { HwTask } from '../../supabase/functions/_shared/contract.ts';
import { AREAS, isMathArea, topicOf, type HwArea } from './classify';
import { evalSimple, findMathTasks, solveMathTask } from './mathParse';
import type { Exercise } from './types';

const num = (s: string) => Number(s.replace(/[€\s]/g, '').replace(/[a-z]+$/i, '').replace(',', '.'));

export function exercisesFromAi(tasks: HwTask[]): Exercise[] {
  return tasks.slice(0, 40).map((t, i) => {
    const local = findMathTasks(t.text)[0];
    let area: HwArea = (AREAS as string[]).includes(t.area) ? (t.area as HwArea) : 'onbekend';
    if (local && local.type !== 'vraagstuk' && !isMathArea(area)) area = /omtrek|hoek|figuur/i.test(t.text) ? 'meetkunde' : 'rekenen';
    const ex: Exercise = {
      id: `oef-${i + 1}`,
      text: t.readable ? t.text : t.text || '[onleesbaar]',
      kind: area === 'arabisch' ? 'arabisch' : local ? 'som' : 'tekst',
      area,
      topic: t.topic || topicOf(area, t.text, local)
    };
    if (t.readable && (t.explanation || t.hints.length)) ex.aiHelp = { explanation: t.explanation, hints: t.hints.slice(0, 4) };
    // Antwoord van het model enkel bewaren als het klopt met onze eigen berekening.
    if (t.readable && isMathArea(area) && t.answer) {
      const own = local ? solveMathTask(local) : null;
      const fromExpr = t.expression ? evalSimple(t.expression) : null;
      const ref = own && typeof own.answer === 'number' ? own.answer : fromExpr;
      if (ref !== null && Math.abs(num(t.answer) - ref) < 0.005) ex.aiCheckedAnswer = t.answer;
    }
    return ex;
  });
}
