// Vertaalt fouten van de AI-dienst naar veilige, kindvriendelijke meldingen.
// Geen technische details of sleutels in de melding.
import type { CoachError } from './contract.ts';

export function providerError(e: unknown): { code: CoachError['code']; message: string; status: number } {
  const err = e as { status?: number; error?: { error?: { type?: string; message?: string } }; message?: string; name?: string };
  const status = err?.status;
  const type = err?.error?.error?.type ?? '';
  const msg = (err?.error?.error?.message ?? err?.message ?? '').toLowerCase();
  if (status === 401 || status === 403 || type === 'authentication_error' || type === 'permission_error')
    return { code: 'sleutel-fout', message: 'De online coach kan nu niet starten. Een ouder moet de instellingen nakijken. De oefencoach op de tablet werkt wel.', status: 503 };
  if (msg.includes('credit balance') || msg.includes('billing') || type === 'billing_error')
    return { code: 'tegoed-op', message: 'De online coach heeft geen tegoed meer. Een ouder moet dit nakijken. De oefencoach op de tablet werkt wel.', status: 503 };
  if (status === 429 || status === 529 || type === 'rate_limit_error' || type === 'overloaded_error')
    return { code: 'dienst-fout', message: 'De online coach is even heel druk. Probeer het zo meteen opnieuw.', status: 503 };
  return { code: 'dienst-fout', message: 'De online coach is even niet bereikbaar. De oefencoach op de tablet werkt wel.', status: 502 };
}

const RESERVE_ERRORS: Record<string, { code: CoachError['code']; message: string }> = {
  'geen-toestemming': { code: 'geen-toestemming', message: 'De online coach staat uit. Een ouder kan hem aanzetten.' },
  'budget-op': { code: 'budget-op', message: 'Het maandbudget voor de online coach is bereikt. Een ouder kan het aanpassen.' },
  'limiet-dag': { code: 'limiet', message: 'Voor vandaag is de online coach op. Morgen kan het weer.' },
  'limiet-minuut': { code: 'limiet', message: 'Even rustig aan. Probeer het over een minuutje opnieuw.' }
};
export function reserveError(message: string | undefined): { code: CoachError['code']; message: string } {
  for (const [k, v] of Object.entries(RESERVE_ERRORS)) if (message?.includes(k)) return v;
  return { code: 'dienst-fout', message: 'De online coach is even niet bereikbaar.' };
}
