// Twaalf kalendergestuurde avonturenwerelden (één per maand van het schooljaar).
// Kleuren zijn getest op contrast met donkere tekst (zie worlds.test.ts).

export interface MonthWorld {
  month: number; // JS-maand 0..11
  id: string;
  name: string;
  emoji: string;
  /** Lucht, grond, pad en accent voor de kaart. */
  sky: string;
  ground: string;
  path: string;
  accent: string;
  /** Decoratie langs het pad (puur versiering, aria-hidden). */
  decor: string[];
  /** Eindmissie van de maand, positief geformuleerd. */
  finale: string;
}

export const MONTH_WORLDS: MonthWorld[] = [
  { month: 8, id: 'leerbos', name: 'Het magische leerbos', emoji: '🌳', sky: '#dff3e4', ground: '#b9e4c2', path: '#f4e3c1', accent: '#2f7d4a', decor: ['🌳', '🍄', '🦉', '🌲', '🐿️', '🍂'], finale: 'Vind de wijze uil in het hart van het bos.' },
  { month: 9, id: 'drakenland', name: 'Drakenland', emoji: '🐉', sky: '#ffe6d6', ground: '#f6c7a6', path: '#fff1dc', accent: '#b4441f', decor: ['🐉', '🏔️', '🔥', '🏰', '🥚', '🌋'], finale: 'Help de kleine draak zijn eerste vuurwerk te maken.' },
  { month: 10, id: 'dinowereld', name: 'De dinosauruswereld', emoji: '🦕', sky: '#e8f1d8', ground: '#cfe0a8', path: '#f3ead0', accent: '#5b7a1f', decor: ['🦕', '🦖', '🌴', '🥚', '🪨', '🌿'], finale: 'Breng het dino-ei veilig naar het nest.' },
  { month: 11, id: 'sneeuwrijk', name: 'Het sneeuwkoninkrijk', emoji: '❄️', sky: '#e3f0fb', ground: '#ffffff', path: '#cfe3f5', accent: '#245e93', decor: ['❄️', '⛄', '🏔️', '🦌', '🌲', '🏰'], finale: 'Zet de sterren op de toren van het ijspaleis.' },
  { month: 0, id: 'ruimte', name: 'Het ruimteavontuur', emoji: '🚀', sky: '#e4e2f7', ground: '#cfcaf0', path: '#f4f2ff', accent: '#4b3fa5', decor: ['🚀', '🪐', '⭐', '🌙', '👽', '☄️'], finale: 'Land veilig op de planeet van de sterrenkaart.' },
  { month: 1, id: 'kasteel', name: 'Het betoverde kasteel', emoji: '🏰', sky: '#f3e3f3', ground: '#e3c6e6', path: '#fbf0fb', accent: '#7d2f82', decor: ['🏰', '🪄', '🦄', '🌹', '🗝️', '📜'], finale: 'Open de toverdeur met de gouden sleutel.' },
  { month: 2, id: 'safari', name: 'De wilde safari', emoji: '🦒', sky: '#fff1d1', ground: '#f0d99a', path: '#fff8e6', accent: '#8a5a00', decor: ['🦒', '🦁', '🐘', '🌳', '🦓', '🌾'], finale: 'Tel alle dieren bij de grote waterplaats.' },
  { month: 3, id: 'onderwater', name: 'De onderwaterwereld', emoji: '🐠', sky: '#d9f2f4', ground: '#a9dfe4', path: '#eefafb', accent: '#0d6c78', decor: ['🐠', '🐙', '🐢', '🪸', '🐚', '🫧'], finale: 'Vind de parel in de grote schelp.' },
  { month: 4, id: 'wolkenrijk', name: 'Het wolkenrijk', emoji: '☁️', sky: '#e6f0ff', ground: '#f7fbff', path: '#dbe7fb', accent: '#2d5aa8', decor: ['☁️', '🌈', '🎈', '🕊️', '🪁', '☀️'], finale: 'Klim langs de regenboog naar het wolkenkasteel.' },
  { month: 5, id: 'kampioenen', name: 'Het kampioenenrijk', emoji: '🏆', sky: '#fff4cf', ground: '#e6e3a6', path: '#fffbe8', accent: '#7a5d00', decor: ['🏆', '⚽', '🥇', '🚩', '🎯', '🏅'], finale: 'Kijk terug op alles wat je dit jaar leerde.' },
  { month: 6, id: 'schateiland', name: 'Het zomerse schateiland', emoji: '🏝️', sky: '#dff6f2', ground: '#f6e2b0', path: '#fff6df', accent: '#0f6e62', decor: ['🏝️', '🦜', '🐚', '⛵', '🦀', '🌴'], finale: 'Graaf de zomerschat op. Oefenen is in de zomer altijd vrij.' },
  { month: 7, id: 'vakantie', name: 'Het vakantieavontuur', emoji: '🎒', sky: '#ffeede', ground: '#d9edc8', path: '#fff7ee', accent: '#9b4a12', decor: ['🎒', '⛺', '🚲', '🍦', '🗺️', '🌻'], finale: 'Maak je rugzak klaar voor het nieuwe schooljaar.' }
];

export function worldForMonth(month: number): MonthWorld {
  return MONTH_WORLDS.find((w) => w.month === month) ?? MONTH_WORLDS[0];
}
