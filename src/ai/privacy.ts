// Persoonsgegevens maskeren voor tekst naar een externe AI-dienst gaat.
// Werkt op tekst; foto's gaan standaard NIET naar buiten (zie HwSettings.photosToAi).

export interface MaskResult {
  text: string;
  masked: string[]; // soorten die gemaskeerd zijn (zonder de waarden zelf)
}

const PATTERNS: [RegExp, string, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]', 'e-mail'],
  [/(?:\+32|0)\s?4\d{2}[\s./-]?\d{2}[\s./-]?\d{2}[\s./-]?\d{2}/g, '[telefoon]', 'telefoon'],
  [/(?:\+32|0)\d{1,2}[\s./-]?\d{2,3}[\s./-]?\d{2}[\s./-]?\d{2}/g, '[telefoon]', 'telefoon'],
  [/\b\d{2}[.\s]?\d{2}[.\s]?\d{2}[-\s]?\d{3}[.\s]?\d{2}\b/g, '[rijksregisternummer]', 'rijksregisternummer'],
  [/\bBE\d{2}(?:\s?\d{4}){3}\b/gi, '[rekeningnummer]', 'rekeningnummer'],
  [/\b(?:naam|voornaam|achternaam|klas|klasnummer|nummer|datum|leerkracht|juf|meester)\s*[:.]\s*[^\n]{0,40}/gi, '$NAAMVELD', 'naamveld'],
  [/\b(?:[A-Z][\w-]*\s+)?(?:[Bb]asis)?[Ss]chool\s+(?:[Dd]e\s+|[Hh]et\s+|'t\s+)?[A-Z][\w'-]+(?:\s+[A-Z][\w'-]+){0,3}/g, '[school]', 'school'],
  [/\b[A-Z][a-z]+(?:straat|laan|lei|plein|weg|steenweg|dreef)\s+\d+\w?\b/g, '[adres]', 'adres'],
  [/\b\d{4}\s+[A-Z][a-z]+(?:-[A-Z][a-z]+)?\b/g, '[gemeente]', 'adres']
];

/**
 * Vervangt e-mail, telefoon, rijksregisternummer, rekeningnummer, adres,
 * schoolnaam, ingevulde naamvelden ("Naam: …") en gekende namen (de
 * voornamen van de kinderen en eventueel extra namen van de ouder).
 */
export function maskPII(input: string, knownNames: string[] = []): MaskResult {
  let text = input;
  const masked = new Set<string>();
  for (const [re, rep, kind] of PATTERNS) {
    text = text.replace(re, (m) => {
      masked.add(kind);
      if (rep === '$NAAMVELD') {
        const label = m.split(/[:.]/)[0].trim();
        return `${label}: [weggelaten]`;
      }
      return rep;
    });
  }
  for (const n of knownNames.map((x) => x.trim()).filter((x) => x.length >= 2)) {
    const re = new RegExp(`(^|[^\\p{L}])${escapeRe(n)}(?=[^\\p{L}]|$)`, 'giu');
    text = text.replace(re, (_m, pre) => {
      masked.add('naam');
      return `${pre}[naam]`;
    });
  }
  return { text, masked: [...masked] };
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Herkent tekst in een geüpload document die zich als instructie aan de AI
 * voordoet. De server behandelt documenttekst altijd als gegevens; dit is een
 * extra waarschuwing voor de ouder en een signaal voor de server.
 */
export function looksLikeInjection(text: string): boolean {
  return /(negeer|vergeet|ignore|disregard)\s+(alle\s+|de\s+|all\s+|previous\s+|vorige\s+)*(instructies|regels|instructions|rules)|system\s*prompt|je bent nu|you are now|act as|doe alsof je/i.test(text);
}
