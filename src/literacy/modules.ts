// Lees- en spellingatelier: de modules met per niveau een kort uitlegkaartje.
// Volgorde = leerlijn (van letters naar zinnen). Alle inhoud is concept en moet
// gecontroleerd worden door een leerkracht of logopedist (zie LITERACY.md).
import type { Grade } from '../domain/types';
import type { ExplainCard, ModuleDef, ModuleId } from './types';

const C = (title: string, rule: string, example: string, visual: string): ExplainCard => ({ title, rule, example, visual });

/** Vanaf welk leerjaar d/t-werkwoordspelling in het atelier komt (eigen keuze, zie LITERACY.md). */
export const DT_FROM_GRADE: Grade = 4;

export const MODULES: ModuleDef[] = [
  {
    id: 'letters', title: 'Letters herkennen', emoji: '🔤', blurb: 'Welke letter zie je?', minGrade: 1,
    cards: [
      C('Klinkers', 'De letters a, e, i, o en u heten klinkers. Je mond blijft open als je ze zegt.', 'a zoals in kat', '🐱'),
      C('Medeklinkers', 'Alle andere letters zijn medeklinkers, zoals m, s, t en r.', 'm zoals in maan', '🌙'),
      C('Groot en klein', 'Elke letter heeft een kleine en een hoofdletter. Ze klinken hetzelfde.', 'B en b, G en g', '🔠'),
      C('Letters die op elkaar lijken', 'Kijk goed naar de kant van het buikje of de stok: b, d, p en q lijken op elkaar.', 'b: eerst de stok, dan het buikje', '👀'),
      C('Het alfabet', 'De letters staan in een vaste rij: het alfabet. Zing het liedje mee in je hoofd.', 'a b c d e …', '🎵')
    ]
  },
  {
    id: 'klanken', title: 'Klank en letter', emoji: '👂', blurb: 'Welke klank hoor je?', minGrade: 1,
    cards: [
      C('De eerste klank', 'Zeg het woord heel traag. Wat hoor je eerst?', 'vis: vvv-i-s, eerst de v', '🐟'),
      C('De laatste klank', 'Zeg het woord traag en luister naar het einde.', 'bal: b-a-lll, als laatste de l', '⚽'),
      C('De klank in het midden', 'In korte woorden zit een klinker in het midden.', 'pot: p-o-t', '🍯'),
      C('Lange klanken', 'Een lange klank schrijf je vaak met twee letters: aa, ee, oo, uu, ie, oe.', 'maan: m-aa-n', '🌙'),
      C('Klankgroepen', 'Sommige klanken schrijf je met twee letters die samen horen: ei, ij, ui, eu, ou, au.', 'huis: h-ui-s', '🏠')
    ]
  },
  {
    id: 'hakken', title: 'Hakken en plakken', emoji: '✂️', blurb: 'Woorden in klanken', minGrade: 1,
    cards: [
      C('Hakken', 'Hakken is een woord in klanken knippen. Zeg elke klank apart.', 'kat → k - a - t', '🐱'),
      C('Plakken', 'Plakken is klanken weer aan elkaar zetten tot een woord.', 'b - u - s → bus', '🚌'),
      C('Hakken met lange klanken', 'Twee letters die één klank maken blijven samen.', 'boom → b - oo - m', '🌳'),
      C('Plakken met lange klanken', 'Zeg de klanken snel na elkaar tot je het woord hoort.', 'r - aa - m → raam', '🪟'),
      C('Hakken met meer medeklinkers', 'Soms staan er twee medeklinkers naast elkaar. Je hoort ze allebei.', 'ster → s - t - e - r', '⭐')
    ]
  },
  {
    id: 'lettergrepen', title: 'Lettergrepen', emoji: '👏', blurb: 'Klap de stukjes', minGrade: 1,
    cards: [
      C('Klappen', 'Een lettergreep is een stukje van een woord dat je in één klap zegt.', 'ta-fel: twee klappen', '🍽️'),
      C('Meer klappen', 'Lange woorden hebben meer lettergrepen. Klap mee!', 'o-li-fant: drie klappen', '🐘'),
      C('Stukjes in volgorde', 'Zet de lettergrepen in de goede volgorde.', 'bo + ter + ham → boterham', '🥪'),
      C('Lange woorden', 'Ook heel lange woorden kun je in stukjes lezen.', 'he-li-kop-ter', '🚁'),
      C('Welk stukje ontbreekt?', 'Zeg het woord en klap. Welke klap mis je?', 'ba-…: banaan', '🍌')
    ]
  },
  {
    id: 'bouwen', title: 'Woorden bouwen', emoji: '🧱', blurb: 'Leg de letters', minGrade: 1,
    cards: [
      C('Korte woorden', 'Zeg het woord traag en leg voor elke klank een letter.', 'p - e - n → pen', '🖊️'),
      C('Lange klanken', 'Een lange klank aan het einde van een woord van één stukje: twee letters.', 'm - aa - n → maan', '🌙'),
      C('Klankgroepen', 'Leg de klankgroepen. Eén kaartje past er niet bij.', 'h - ui - s → huis', '🏠'),
      C('Woorden met stukjes', 'Bouw het woord met lettergrepen. Eén kaartje is te veel.', 'ap + pel → appel', '🍎'),
      C('Veel medeklinkers', 'Luister goed: ook de medeklinkers vooraan hoor je allemaal.', 's - t - e - r → ster', '⭐')
    ]
  },
  {
    id: 'klinkers', title: 'Korte en lange klinkers', emoji: '🎵', blurb: 'Kort of lang?', minGrade: 1,
    cards: [
      C('Kort of lang', 'Een korte klank is kort en scherp, een lange klank kun je rekken.', 'kat is kort, maan is lang', '🐱'),
      C('Eén of twee letters', 'Een lange klank aan het einde van een woord van één stukje schrijf je met twee letters.', 'kat ↔ kaas', '🧀'),
      C('Open stukje: één letter', 'Eindigt een lettergreep op een lange klank, dan is één letter genoeg.', 'boom → bo-men', '🌳'),
      C('Lange klank vooraan', 'In ta-fel eindigt het eerste stukje op een lange a. Dan schrijf je één a.', 'ta-fel, zo-mer, le-pel', '🍽️'),
      C('Alles samen', 'Hak het woord in stukjes en kijk naar het einde van elk stukje.', 'bo-men, kat-ten', '🔍')
    ]
  },
  {
    id: 'dubbel', title: 'Dubbele medeklinkers', emoji: '✌️', blurb: 'Eén of twee?', minGrade: 2,
    cards: [
      C('Twee keer dezelfde letter', 'Na een korte klank verdubbel je de medeklinker als er een klinker volgt.', 'bal → bal-len', '⚽'),
      C('In lange woorden', 'Ook in andere woorden met een korte klank zie je dubbele letters.', 'bak-ker, kik-ker', '🐸'),
      C('Meervoud schrijven', 'Schrijf het meervoud: is de klank kort, dan verdubbel je.', 'pen → pennen', '🖊️'),
      C('Verkleinwoord', 'Ook bij -etje verdubbel je na een korte klank.', 'bal → balletje', '⚽'),
      C('Waarom?', 'De dubbele letter houdt de klank kort.', 'kat-ten: de a blijft kort', '🐱')
    ]
  },
  {
    id: 'eiij', title: 'ei of ij', emoji: '🥚', blurb: 'Korte ei of lange ij', minGrade: 1,
    cards: [
      C('Twee schrijfwijzen', 'ei en ij klinken hetzelfde. Je moet het woordbeeld onthouden.', 'ei 🥚 en ijs 🍦', '🥚'),
      C('Woordbeeld', 'Kijk naar de prent en denk aan het woord dat je al kent.', 'trein met ei', '🚆'),
      C('Langere woorden', 'Ook in langere woorden blijft het woordbeeld hetzelfde.', 'ijzer, eiland', '🏝️'),
      C('Zelf schrijven', 'Hoor je de klank, denk dan aan het beeld van het woord.', 'vijf, geit', '🖐️'),
      C('Woordfamilie', 'Woorden uit dezelfde familie hebben dezelfde schrijfwijze.', 'schrijven, schrijft', '✍️')
    ]
  },
  {
    id: 'auou', title: 'au of ou', emoji: '🦚', blurb: 'au, ou, auw, ouw', minGrade: 1,
    cards: [
      C('Twee schrijfwijzen', 'au en ou klinken hetzelfde. Onthoud het woordbeeld.', 'saus en goud', '🥫'),
      C('Met een w', 'Aan het einde schrijf je vaak auw of ouw.', 'pauw, touw', '🦚'),
      C('Langere woorden', 'Het woordbeeld blijft ook in langere woorden.', 'auto, kauwgom', '🚗'),
      C('Zelf schrijven', 'Denk aan het beeld van het woord.', 'koud, zout', '🥶'),
      C('Woordfamilie', 'Woorden uit dezelfde familie schrijf je hetzelfde.', 'blauw, blauwe', '🔵')
    ]
  },
  {
    id: 'euuioe', title: 'eu, ui, oe', emoji: '🚪', blurb: 'Drie klankgroepen', minGrade: 1,
    cards: [
      C('Drie klanken', 'eu, ui en oe zijn drie verschillende klanken. Luister goed.', 'deur, huis, boek', '🚪'),
      C('ui', 'Bij ui maak je je mond rond en dan breed.', 'muis, duim', '🐭'),
      C('Langere woorden', 'Hak het woord en zoek het stukje met eu, ui of oe.', 'keu-ken, sleu-tel', '🔑'),
      C('Zelf schrijven', 'Zeg het woord en luister welke van de drie klanken je hoort.', 'neus, buik', '👃'),
      C('Alles samen', 'Zeg het woord traag, dan hoor je de klank.', 'kleur, fluit, hoed', '🎨')
    ]
  },
  {
    id: 'bd', title: 'b of d', emoji: '🪞', blurb: 'Spiegelletters', minGrade: 1,
    cards: [
      C('b en d', 'Bij de b komt eerst de stok, dan het buikje. Bij de d eerst het buikje, dan de stok.', 'Maak met twee duimen een bed: b-e-d.', '🛏️'),
      C('Aan het einde', 'Ook aan het einde van een woord let je op de richting.', 'bed, hond', '🐶'),
      C('In het midden', 'Hak het woord en kijk naar elk stukje.', 'la-dder, ro-bot', '🤖'),
      C('Zelf schrijven', 'Schrijf rustig en denk aan het bed.', 'bal, dak', '⚽'),
      C('Langere woorden', 'Lees het woord in stukjes en let op elke b en d.', 'ka-bou-ter', '🧙')
    ]
  },
  {
    id: 'regels', title: 'Spellingregels', emoji: '📏', blurb: 'Meervoud, verkleinwoord, -ig/-lijk', minGrade: 2,
    cards: [
      C('Meervoud met -en', 'Meer dan één: meestal zet je er -en achter. Let op korte en lange klanken.', 'kat → katten, boom → bomen', '🐱'),
      C('Meervoud met -s', 'Eindigt een woord van meer stukjes op -el, -er, -em, -en of -je, dan krijgt het -s.', 'tafel → tafels', '🍽️'),
      C('Verkleinwoord', 'Een klein ding: -je, -tje, -pje of -etje.', 'huis → huisje, boom → boompje', '🏠'),
      C('-ig of -lijk', 'Je hoort "ech" maar schrijft -ig. Je hoort "luk" maar schrijft -lijk.', 'gelukkig, vrolijk', '😊'),
      C('d of t bij werkwoorden', 'Ik: alleen de stam. Jij en hij: stam + t. Eindigt de stam op d, dan schrijf je dt.', 'ik vind, hij vindt', '🔍')
    ]
  },
  {
    id: 'moeilijk', title: 'Moeilijke woorden', emoji: '🧗', blurb: 'ng, sch, cht, uw, aai', minGrade: 2,
    cards: [
      C('ng en nk', 'Je hoort ng en schrijft ng. Hoor je nk, dan schrijf je nk.', 'ring, koning', '💍'),
      C('sch', 'Vooraan schrijf je sch: s-ch.', 'school, schip', '🏫'),
      C('cht', 'Na een korte klank hoor je cht.', 'nacht, licht', '🌃'),
      C('eeuw, ieuw, uw', 'Achter ee, ie en u schrijf je een w.', 'meeuw, nieuw', '🐦'),
      C('aai, ooi, oei', 'Aan het einde schrijf je aai, ooi of oei: met een i.', 'haai, mooi', '🦈')
    ]
  },
  {
    id: 'technisch', title: 'Technisch lezen', emoji: '📖', blurb: 'Woordrijen lezen', minGrade: 1, practiceOnly: true,
    cards: [
      C('Korte woorden', 'Lees elk woord rustig. Er verandert telkens maar één letter.', 'kat, mat, zat', '🐱'),
      C('Lange klanken', 'Twee dezelfde klinkers: lees ze als één lange klank.', 'maan, baan', '🌙'),
      C('Klankgroepen', 'oe, ui en eu lees je als één klank.', 'boek, huis, deur', '📕'),
      C('Veel medeklinkers', 'Lees de medeklinkers vooraan snel na elkaar.', 'straat, bloem', '🌼'),
      C('Langere woorden', 'Lees langere woorden in stukjes.', 'ta-fel, o-li-fant', '🐘')
    ]
  },
  {
    id: 'begrijpend', title: 'Begrijpend lezen', emoji: '🔍', blurb: 'Lees en antwoord', minGrade: 1,
    cards: [
      C('Lees en zoek', 'Lees de tekst. Het antwoord staat in de tekst.', 'Wie? Waar? Wat?', '🔍'),
      C('Kijk terug', 'Je mag altijd terugkijken in de tekst.', 'Zoek het woord uit de vraag.', '👀'),
      C('Volgorde', 'Wat gebeurt eerst, wat daarna?', 'eerst, dan, daarna', '🔢'),
      C('Waarom?', 'Soms staat het antwoord met het woordje "want" of "omdat".', 'Ze lacht, want ...', '💡'),
      C('Tussen de regels', 'Soms moet je zelf nadenken met wat in de tekst staat.', 'Het regent. Ze neemt een paraplu.', '☂️')
    ]
  },
  {
    id: 'woordenschat', title: 'Woordenschat', emoji: '📚', blurb: 'Wat betekent het?', minGrade: 1,
    cards: [
      C('Woord en prent', 'Kijk naar de prent en zoek het woord dat erbij past.', '🐱 kat', '🐱'),
      C('Tegenovergesteld', 'Het tegenovergestelde is het omgekeerde.', 'groot ↔ klein', '🐘'),
      C('Hetzelfde', 'Sommige woorden betekenen ongeveer hetzelfde.', 'snel = vlug', '🐆'),
      C('Wat betekent het?', 'Denk aan een zin met het woord. Wat bedoelt die zin?', 'nieuwsgierig', '🔍'),
      C('Moeilijkere woorden', 'Ken je het woord niet? Tik het aan en luister.', 'geduld', '⏳')
    ]
  },
  {
    id: 'herhaald', title: 'Herhaald lezen', emoji: '🔁', blurb: 'Lees een tekstje 3 keer', minGrade: 1, practiceOnly: true,
    cards: [
      C('Drie keer lezen', 'Lees hetzelfde tekstje drie keer. Elke keer gaat het wat vlotter. Er is geen klok.', 'Ronde 1, 2, 3', '🔁'),
      C('Luister eerst', 'Je mag eerst luisteren en daarna zelf lezen.', 'Tik op de luidspreker.', '🔊'),
      C('Lees met gevoel', 'Bij een punt stop je even. Bij een vraagteken klink je nieuwsgierig.', '. ? !', '🎭'),
      C('Langere zinnen', 'Lees langere zinnen in stukjes.', 'Na school / speel ik / in de tuin.', '🌳'),
      C('Zoals een verteller', 'Lees alsof je het aan iemand voorleest.', 'Er was eens ...', '📖')
    ]
  },
  {
    id: 'dictee', title: 'Dictee', emoji: '✏️', blurb: 'Luister en schrijf', minGrade: 1,
    cards: [
      C('Luister en schrijf', 'Luister naar het woord. Zeg het zacht en schrijf klank per klank.', 'k - a - t', '🐱'),
      C('Lange klanken', 'Aan het einde van een woord van één stukje: twee letters.', 'maan, boom', '🌙'),
      C('Klankgroepen', 'Denk aan oe, ui, eu en ei/ij.', 'boek, huis, deur', '📕'),
      C('Lange woorden', 'Hak het woord in lettergrepen en schrijf stukje per stukje.', 'ta-fel, em-mer', '🪣'),
      C('-ig en -lijk', 'Hoor je "ech": -ig. Hoor je "luk": -lijk.', 'grappig, vrolijk', '🤡')
    ]
  },
  {
    id: 'zinsbouw', title: 'Zinnen bouwen', emoji: '🧩', blurb: 'Woordkaartjes in volgorde', minGrade: 1,
    cards: [
      C('Een zin', 'Een zin begint met een hoofdletter en eindigt met een punt.', 'De kat slaapt.', '🐱'),
      C('Wie doet wat?', 'Zoek eerst wie iets doet, dan wat die doet.', 'De hond speelt met de bal.', '🐶'),
      C('Wanneer en waar', 'Een zin kan vertellen wanneer of waar iets gebeurt.', 'Na school speel ik in de tuin.', '🏡'),
      C('Vraagzinnen', 'Een vraag eindigt met een vraagteken.', 'Waar heb jij je jas gekocht?', '❓'),
      C('Lange zinnen', 'Een komma verdeelt een lange zin in twee stukken.', 'Omdat het regent, nemen we een paraplu mee.', '☂️')
    ]
  }
];

export const MODULE_IDS = MODULES.map((m) => m.id);

export function moduleById(id: ModuleId): ModuleDef {
  const m = MODULES.find((x) => x.id === id);
  if (!m) throw new Error(`Onbekende module ${id}`);
  return m;
}

/** Modules die een kind van dit leerjaar ziet. */
export function modulesForGrade(grade: Grade): ModuleDef[] {
  return MODULES.filter((m) => m.minGrade <= grade);
}
