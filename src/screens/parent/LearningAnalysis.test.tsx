import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PracticeSheet } from './LearningAnalysis';

describe('Leeranalyse: oefenblad', () => {
  it('woorden met lettergrepen, aparte antwoordpagina, regeluitleg', () => {
    const html = renderToStaticMarkup(<PracticeSheet name="Sam" words={['boterham', 'trein']} rules={[{ category: 'ei-ij', label: 'ei of ij' }]} opts={{ font: 'arial', large: true, syllables: true }} />);
    expect(html).toContain('Oefenblad voor Sam');
    expect(html).toContain('bo·ter·ham');
    expect(html).toContain('Antwoordblad');
    expect(html).toContain('ei of ij');
    expect(html).not.toMatch(/dyslexie|stoornis|diagnose/i);
  });
  it('zonder lettergrepen: woord ongewijzigd', () => {
    const html = renderToStaticMarkup(<PracticeSheet name="Sam" words={['boterham']} rules={[]} opts={{ font: 'verdana', large: false, syllables: false }} />);
    expect(html).not.toContain('bo·ter·ham');
    expect(html).toContain('boterham');
  });
});
