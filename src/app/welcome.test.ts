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

describe('deelbare demolink', () => {
  it('?demo=1 opent de demo, ?welkom=1 de welkomstpagina, ouderlink blijft voorrang hebben', async () => {
    const { initialRoute } = await import('./AppContext');
    expect(initialRoute('?demo=1', '')).toEqual({ name: 'demo' });
    expect(initialRoute('?demo', '')).toEqual({ name: 'demo' });
    expect(initialRoute('?welkom=1', '')).toEqual({ name: 'welcome' });
    expect(initialRoute('?stijlen=1', '')).toEqual({ name: 'stijlen' });
    expect(initialRoute('?ouder=1&demo=1', '')).toEqual({ name: 'gsmOuder' });
    expect(initialRoute('', '')).toEqual({ name: 'pick' });
    expect(initialRoute('?demonstratie=1', '')).toEqual({ name: 'pick' });
  });
});
