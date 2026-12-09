import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { WORKBOOKS, WorkbookDocument } from './WorkbookDocument';
import { DYSLEXIA_PRESET, NO_ADAPTATIONS } from './adapt';

const ned2 = WORKBOOKS.find((b) => b.id === 'ned2')!;

describe('werkboek: aangepaste versie', () => {
  it('gewone versie blijft ongewijzigd (geen wb-adapt, één oplossingenblad)', () => {
    const html = renderToStaticMarkup(<WorkbookDocument book={ned2} from={1} to={2} adapt={NO_ADAPTATIONS} />);
    expect(html).not.toContain('wb-adapt');
    expect(html).toContain('Oplossingen (voor ouders)');
    expect(html).not.toContain('Mijn eigen woorden');
  });
  it('aangepaste versie: data-attributen, lettertype, aparte antwoordbladen, eigen woorden met lettergrepen', () => {
    const html = renderToStaticMarkup(<WorkbookDocument book={ned2} from={1} to={2} adapt={{ ...DYSLEXIA_PRESET, font: 'opendyslexic', personalWords: ['boterham', 'trein'] }} />);
    expect(html).toContain('wb-adapt');
    expect(html).toContain('data-large="true"');
    expect(html).toContain('data-bw="true"');
    expect(html).toContain('OpenDyslexic');
    expect(html).toContain('Antwoordblad – week 1');
    expect(html).toContain('Antwoordblad – week 2');
    expect(html).not.toContain('Oplossingen (voor ouders)');
    expect(html).toContain('Mijn eigen woorden');
    expect(html).toContain('bo·ter·ham');
    expect(html).toContain('comfortkeuze, geen behandeling');
  });
  it('Arabisch werkboek krijgt nooit lettergreepmarkering', () => {
    const ar = WORKBOOKS.find((b) => b.id === 'ar1')!;
    const html = renderToStaticMarkup(<WorkbookDocument book={ar} from={1} to={1} adapt={{ ...DYSLEXIA_PRESET }} />);
    expect(html).not.toContain('lettergrepen gemarkeerd');
  });
});
