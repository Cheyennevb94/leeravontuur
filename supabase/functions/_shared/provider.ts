// Vervangbare AI-provider. Een nieuwe provider (bv. OpenAI met zero data
// retention) implementeert deze interface en wordt gekozen via AI_PROVIDER.
import type { BuiltMessage } from './coach-core.ts';

export interface ProviderCall {
  system: string;
  messages: BuiltMessage[];
  maxTokens: number;
  /** Model voor deze oproep (gekozen door chooseModel). */
  model: string;
  effort: 'low' | 'medium';
}
export interface ProviderResult {
  refused: boolean;
  json: unknown;
  inputTokens: number;
  outputTokens: number;
  model: string;
}
export interface AiProvider {
  name: string;
  call(p: ProviderCall): Promise<ProviderResult>;
}

/** Testprovider: geeft een vast, veilig antwoord. Kost niets. */
export function mockProvider(): AiProvider {
  return {
    name: 'mock',
    async call(p) {
      const last = p.messages[p.messages.length - 1];
      const asked = last.content.map((c) => ('text' in c ? c.text : '')).join(' ');
      return {
        refused: false,
        json: {
          say: asked.includes('foto') ? 'Dit is een testantwoord. Ik lees een rekenblad.' : 'Dit is een testantwoord van de oefencoach. Wat moet je eerst doen?',
          steps: ['Lees de opdracht.', 'Zoek wat er gevraagd wordt.'],
          needsBetterPhoto: false, unreadableParts: [], offTopic: false, safetyConcern: false,
          similar: ['6 + 7 =', '9 + 4 =', '8 + 6 ='], recognizedText: '', questions: ['Wie is de hoofdpersoon?', 'Waar speelt het verhaal?', 'Waarom is hij blij?'], sentences: [], wordChecks: [],
          tasks: asked.includes('ELKE opdracht') ? [
            { text: '7 x 6 =', area: 'rekenen', topic: 'tafels', readable: true, explanation: 'Dit is een maalsom: 7 groepjes van 6.', hints: ['Denk aan de tafel van 6.'], expression: '7 x 6', answer: '42', childAnswer: '' },
            { text: 'de tr__n', area: 'spelling', topic: 'ei of ij', readable: true, explanation: 'Kies ei of ij.', hints: ['Ken je het woord?'], expression: '', answer: '', childAnswer: '' }
          ] : []
        },
        inputTokens: 0,
        outputTokens: 0,
        model: 'mock'
      };
    }
  };
}
