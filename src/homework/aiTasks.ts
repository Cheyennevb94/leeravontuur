// Opdrachten die de online coach op een foto las (gestructureerde uitvoer)
// omzetten naar oefeningen. De app vertrouwt het model niet blind:
// - een opdracht met een herkenbare som is altijd wiskunde, wat het model ook zegt;
// - een antwoord van het model wordt enkel bewaard als de app het zelf narekent;
// - onleesbare opdrachten krijgen geen uitleg en geen antwoord.
import type { HwTask } from '../../supabase/functions/_shared/contract.ts';
import { AREAS, isMathArea, topicOf, type HwArea } from './classify';
import { findMathTasks, solveMathTask } from './mathParse';
import type { Exercise } from './types';

const num = (s: string) => Number(s.replace(/[€\s]/g, '').replace(/[a-z]+$/i, '').replace(',', '.'));

export function exercisesFromAi(tasks: HwTask[]): Exercise[] {
  return tasks.slice(0, 40).map((t, i) => {
    const local = findMathTasks(t.text)[0];
    const aiArea: HwArea = (AREAS as string[]).includes(t.area) ? (t.area as HwArea) : 'onbekend';
    let area = aiArea;
    if (local && local.type !== 'vraagstuk' && !isMathArea(area)) area = /omtrek|hoek|figuur/i.test(t.text) ? 'meetkunde' : 'rekenen';
    // Onderwerp: bij een rekentaak of een gecorrigeerd vak berekent de app het zelf.
    const topic = local || area !== aiArea || !t.topic ? topicOf(area, t.text, local) : t.topic;
    const ex: Exercise = {
      id: `oef-${i + 1}`,
      text: t.readable ? t.text : t.text || '[onleesbaar]',
      kind: area === 'arabisch' ? 'arabisch' : local ? 'som' : 'tekst',
      area,
      topic
    };
    if (t.readable && (t.explanation || t.hints.length)) ex.aiHelp = { explanation: t.explanation, hints: t.hints.slice(0, 4) };
    // Antwoord van het model enkel bewaren als het klopt met onze eigen berekening.
    if (t.readable && isMathArea(area) && t.answer) {
      // Enkel tegen de EIGEN berekening van de taak; de uitdrukking van het model zelf telt niet als bewijs.
      const own = local ? solveMathTask(local) : null;
      if (own && typeof own.answer === 'number' && Math.abs(num(t.answer) - own.answer) < 0.005) ex.aiCheckedAnswer = t.answer;
    }
    return ex;
  });
}
