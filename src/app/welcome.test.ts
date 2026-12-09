import { describe, expect, it } from 'vitest';
import { shouldShowWelcome } from './welcome';

describe('welkomstpagina: wie ziet ze bij het opstarten?', () => {
  it('nieuw toestel zonder profiel en niet gekoppeld: welkomstpagina', () => {
    expect(shouldShowWelcome(0, false)).toBe(true);
  });
  it('minstens één lokaal profiel: rechtstreeks naar de profielkeuze', () => {
    expect(shouldShowWelcome(1, false)).toBe(false);
    expect(shouldShowWelcome(3, false)).toBe(false);
  });
  it('gekoppeld of aangemeld toestel (of koppelcode) zonder profiel: geen welkomstpagina', () => {
    expect(shouldShowWelcome(0, true)).toBe(false);
  });
});
