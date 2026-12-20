// Frans (kennismaking, 3de leerjaar): begroeten, getallen 1-10, kleuren, dieren,
// familie en klas. Eigen databank in de stijl van src/content/french (Belgisch
// Frans). Synoniemen (bonjour/salut, maman/mère) staan nooit samen in de koppels,
// zodat een "foute" keuze nooit toch juist is. needsReview: leerkracht Frans kijkt na.
import type { Topic } from '../types';
import { factTemplates, type Theme } from '../facts';

const FR: Theme[] = [
  {
    id: 'begroeten', hint: 'Zeg het Franse woord hardop. Aan welk Nederlands woord doet het je denken?',
    mc: [
      { q: 'Wat zeg je in het Frans als je ’s morgens iemand begroet?', a: 'bonjour', w: ['bonne nuit', 'au revoir', 'merci'], visual: '👋' },
      { q: 'Hoe vraag je in het Frans hoe het gaat?', a: 'Ça va ?', w: ['Merci !', 'Au revoir !', 'Bonne nuit !'] },
      { q: 'Hoe zeg je in het Frans: "Ik heet Lotte."?', a: 'Je m’appelle Lotte.', w: ['J’ai Lotte.', 'Merci Lotte.', 'Au revoir Lotte.'] }
    ],
    pairs: [
      { a: 'bonjour', b: 'goeiedag' }, { a: 'au revoir', b: 'tot ziens' }, { a: 'merci', b: 'dank je' }, { a: 's’il te plaît', b: 'alsjeblieft' },
      { a: 'oui', b: 'ja' }, { a: 'non', b: 'nee' }, { a: 'bonne nuit', b: 'slaapwel' }
    ],
    ask: 'Wat betekent "{a}"?', rev: 'Hoe zeg je "{b}" in het Frans?', say: '"{a}" betekent "{b}".',
    cats: [
      { name: 'goeiedag te zeggen', label: 'woorden om goeiedag te zeggen', items: ['bonjour', 'bonsoir', 'coucou'] },
      { name: 'afscheid te nemen', label: 'woorden om afscheid te nemen', items: ['au revoir', 'à bientôt', 'à demain', 'bonne nuit'] }
    ],
    catAsk: 'Welk woord gebruik je om {cat}?'
  },
  {
    id: 'getallen', hint: 'Tel eerst in het Frans: un, deux, trois, quatre, cinq, six, sept, huit, neuf, dix.',
    mc: [
      { q: 'deux + deux = ?', a: 'quatre', w: ['trois', 'cinq', 'six'] },
      { q: 'cinq + cinq = ?', a: 'dix', w: ['neuf', 'huit', 'six'] },
      { q: 'trois + trois = ?', a: 'six', w: ['sept', 'cinq', 'huit'] },
      { q: 'dix − un = ?', a: 'neuf', w: ['huit', 'dix', 'sept'] },
      { q: 'quatre + trois = ?', a: 'sept', w: ['six', 'huit', 'cinq'] }
    ],
    pairs: [
      { a: 'un', b: '1' }, { a: 'deux', b: '2' }, { a: 'trois', b: '3' }, { a: 'quatre', b: '4' }, { a: 'cinq', b: '5' },
      { a: 'six', b: '6' }, { a: 'sept', b: '7' }, { a: 'huit', b: '8' }, { a: 'neuf', b: '9' }, { a: 'dix', b: '10' }
    ],
    ask: 'Welk getal is "{a}"?', rev: 'Hoe zeg je {b} in het Frans?', say: '"{a}" is {b}.',
    cats: [
      { name: 'even getal', items: ['deux', 'quatre', 'six', 'huit', 'dix'] },
      { name: 'oneven getal', items: ['un', 'trois', 'cinq', 'sept', 'neuf'] }
    ],
    catAsk: 'Welk Frans getal is een {cat}?'
  },
  {
    id: 'kleuren', hint: 'Sommige kleuren lijken op het Nederlands: rose = roze.',
    mc: [
      { q: 'Welke kleur heeft een banaan? Kies het Franse woord.', a: 'jaune', w: ['bleu', 'noir', 'rouge'], visual: '🍌' },
      { q: 'Welke kleur heeft sneeuw? Kies het Franse woord.', a: 'blanc', w: ['noir', 'rouge', 'vert'], visual: '❄️' },
      { q: 'Welke kleur heeft een kikker meestal? Kies het Franse woord.', a: 'vert', w: ['rose', 'jaune', 'blanc'], visual: '🐸' }
    ],
    pairs: [
      { a: 'rouge', b: 'rood' }, { a: 'bleu', b: 'blauw' }, { a: 'vert', b: 'groen' }, { a: 'jaune', b: 'geel' }, { a: 'noir', b: 'zwart' },
      { a: 'blanc', b: 'wit' }, { a: 'rose', b: 'roze' }, { a: 'gris', b: 'grijs' }, { a: 'brun', b: 'bruin' }
    ],
    ask: 'Welke kleur is "{a}"?', rev: 'Hoe zeg je "{b}" in het Frans?', say: '"{a}" is {b}.',
    cats: [
      { name: 'kleur van de Belgische vlag', items: ['noir', 'jaune', 'rouge'] },
      { name: 'kleur die niet in de Belgische vlag staat', items: ['bleu', 'vert', 'rose', 'gris', 'blanc'] }
    ],
    catAsk: 'Welk woord is een {cat}?'
  },
  {
    id: 'dieren', hint: 'Het lidwoord le of la hoort bij het woord. Leer ze samen.',
    mc: [
      { q: 'Welk dier zegt in het Frans "miaou"?', a: 'le chat', w: ['le chien', 'la vache', 'le cheval'], visual: '🐈' },
      { q: 'Welk dier zegt in het Frans "ouaf ouaf"?', a: 'le chien', w: ['le chat', 'la souris', 'le poisson'], visual: '🐕' },
      { q: 'Welk dier zegt in het Frans "meuh"?', a: 'la vache', w: ['le lapin', 'le chat', 'la souris'], visual: '🐄' }
    ],
    pairs: [
      { a: 'le chat', b: 'de kat' }, { a: 'le chien', b: 'de hond' }, { a: 'le cheval', b: 'het paard' }, { a: 'la vache', b: 'de koe' },
      { a: 'le cochon', b: 'het varken' }, { a: 'le lapin', b: 'het konijn' }, { a: 'le poisson', b: 'de vis' }, { a: 'la souris', b: 'de muis' }, { a: 'le mouton', b: 'het schaap' }
    ],
    ask: 'Welk dier is "{a}"?', rev: 'Hoe zeg je "{b}" in het Frans?', say: '"{a}" is {b}.',
    cats: [
      { name: '"le"', label: 'woorden met "le"', items: ['chat', 'chien', 'cheval', 'cochon', 'lapin', 'mouton'] },
      { name: '"la"', label: 'woorden met "la"', items: ['vache', 'souris', 'poule', 'chèvre', 'grenouille'] }
    ],
    catAsk: 'Welk woord krijgt {cat}?'
  },
  {
    id: 'familie-klas', hint: 'Denk aan je familie en aan je boekentas.',
    mc: [
      { q: 'Hoe zeg je in het Frans: "Ik heb een broer."?', a: 'J’ai un frère.', w: ['Je suis un frère.', 'J’ai une sœur.', 'Bonjour, frère.'] },
      { q: 'Wat zeg je tegen de juf als je iets krijgt?', a: 'Merci, madame.', w: ['Bonne nuit, madame.', 'Au revoir, papa.', 'Non, merci, papa.'] },
      { q: 'Hoe spreek je de juf beleefd aan in het Frans?', a: 'madame', w: ['monsieur', 'maman', 'mon chat'] }
    ],
    pairs: [
      { a: 'le papa', b: 'de papa' }, { a: 'le frère', b: 'de broer' }, { a: 'la sœur', b: 'de zus' }, { a: 'le livre', b: 'het boek' },
      { a: 'le crayon', b: 'het potlood' }, { a: 'la gomme', b: 'de gom' }, { a: 'l’école', b: 'de school' }, { a: 'le cartable', b: 'de boekentas' }
    ],
    ask: 'Wat betekent "{a}"?', rev: 'Hoe zeg je "{b}" in het Frans?', say: '"{a}" betekent "{b}".',
    cats: [
      { name: 'de familie', label: 'woorden voor de familie', items: ['maman', 'papa', 'frère', 'sœur', 'grand-mère', 'grand-père'] },
      { name: 'de klas', label: 'woorden voor de klas', items: ['livre', 'crayon', 'gomme', 'cahier', 'cartable', 'table'] }
    ],
    catAsk: 'Welk woord hoort bij {cat}?'
  }
];

export const FRANS: Topic = {
  id: 'fr-kennismaking', subject: 'frans', title: 'Frans: eerste woordjes', goal: 'bank-fr-kennismaking', grades: [3, 4], periods: [1, 3], needsReview: true,
  intro: 'Bonjour ! We leren eerste Franse woordjes: begroeten, tellen tot tien, kleuren, dieren, familie en de klas.',
  levels: { 1: 'twee keuzes', 2: 'drie keuzes', 3: 'vier keuzes', 4: 'vier keuzes, alle thema’s', 5: 'vier keuzes, alle thema’s' },
  templates: factTemplates('fr-kennismaking', FR)
};
