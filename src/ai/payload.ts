// Wat naar de AI-coach (Edge Function) gaat. Gevoelige profielvelden mogen er
// nooit in zitten, ook niet per ongeluk via een gespreide variabele: persoonlijke
// leerondersteuning (`support`), toegankelijkheid (`a11y`), levensbeschouwing
// (`schoolCourse`) en gebruikte hulpmiddelen bij pogingen. Zie PRIVACY.md.
import type { CoachRequest } from '../../supabase/functions/_shared/contract.ts';

export const NEVER_TO_AI = ['support', 'a11y', 'schoolCourse', 'profile', 'name', 'age'] as const;

export function coachBody(req: CoachRequest, childId?: string): Record<string, unknown> {
  const body: Record<string, unknown> = { ...req, childId: req.childId ?? childId };
  for (const k of NEVER_TO_AI) delete body[k];
  return body;
}
