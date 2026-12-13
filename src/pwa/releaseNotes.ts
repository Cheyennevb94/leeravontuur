// "Wat is er nieuw?" in de app. Kort en in eenvoudige taal; de volledige lijst staat in CHANGELOG.md.
// Nieuwste versie bovenaan. Voeg bij elke publicatie een blok toe.
export interface ReleaseNote { version: string; date: string; items: string[] }

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '7.1.0-alpha.1',
    date: '13 december 2026',
    items: [
      'Testversie: drie nieuwe avatarstijlen om te vergelijken (/?stijlen=1). Je eigen avatar verandert nog niet.',
      'Nieuw: “Probeer zonder account”, een korte rondleiding met Leeshulp, een rekensom met groepjes en een avatar.',
      'De welkomstlink (/?welkom=1) toont nu ook met een bestaand profiel een knop “Verder naar mijn profiel”.'
    ]
  },
  {
    version: '7.0.0-alpha.7',
    date: '13 december 2026',
    items: ['Deelbare demolink: wie /?demo=1 opent, ziet meteen de demo met verzonnen voorbeelden. Er wordt niets bewaard.']
  },
  {
    version: '7.0.0-alpha.6',
    date: '9 december 2026',
    items: [
      'Leesmodus: rustig lettertype (ook OpenDyslexic), grotere letters, meer ruimte, leesliniaal en voorlezen.',
      'Nieuw: het lees- en spellingatelier met 19 onderdelen en Lumi die geduldig helpt.',
      'Negen rustige spelletjes zonder klok.',
      'Voor ouders: persoonlijke leerondersteuning, leeranalyse en aangepaste werkboeken.',
      'Welkomstpagina en een demo zonder account (met verzonnen voorbeelden).',
      'Updates komen vanzelf als de app even dicht is, nooit tijdens een les.'
    ]
  },
  {
    version: '7.0.0-alpha.5',
    date: '8 december 2026',
    items: [
      'Gezin en apparaten koppelen, synchroniseren en verder werken op een ander toestel.',
      '3D-avatarstudio, kledingkast, huisdieren en twaalf 3D-werelden.',
      'Donkere modus, betere voorleesstem en een coach die één stap tegelijk uitlegt.'
    ]
  }
];

export const latestNote = () => RELEASE_NOTES[0];
