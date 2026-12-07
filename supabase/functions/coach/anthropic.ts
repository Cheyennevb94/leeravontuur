// Anthropic-adapter (Claude). Wordt enkel op de server geladen; de sleutel
// komt uit de omgevingsvariabele ANTHROPIC_API_KEY (Supabase secrets).
import Anthropic from 'npm:@anthropic-ai/sdk@1';
import { REPLY_SCHEMA } from '../_shared/contract.ts';
import type { AiProvider, ProviderCall } from '../_shared/provider.ts';

export function anthropicProvider(apiKey: string): AiProvider {
  // Time-out ruim onder de limiet van Edge Functions; één nieuwe poging bij netwerkfouten.
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 45_000 });
  return {
    name: 'anthropic',
    async call(p: ProviderCall) {
      const res = await client.beta.messages.create({
        model: p.model,
        max_tokens: p.maxTokens,
        // Bij een weigering door een veiligheidsfilter probeert de API zelf een ander model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: [{ type: 'text', text: p.system, cache_control: { type: 'ephemeral' } }],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        messages: p.messages as any,
        // Korte, snelle antwoorden voor kinderen; vast JSON-formaat.
        output_config: { effort: p.effort, format: { type: 'json_schema', schema: REPLY_SCHEMA as unknown as Record<string, unknown> } }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);
      if (res.stop_reason === 'refusal') return { refused: true, json: null, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens, model: res.model };
      const text = res.content.filter((b: { type: string }) => b.type === 'text').map((b: { type: string; text?: string }) => b.text ?? '').join('');
      let json: unknown = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
      const u = res.usage as { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };
      return {
        refused: false,
        json,
        inputTokens: u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25 + (u.cache_read_input_tokens ?? 0) * 0.1,
        outputTokens: u.output_tokens,
        model: res.model
      };
    }
  };
}
