// Ingebouwde woordenlijsten voor het offline basisdictee. Eigen selectie per
// spellingcategorie (geen kopie van een schoolmethode). Leerkrachtcontrole:
// zie CURRICULUM.md. Elke zin bevat het woord letterlijk (getest).
import type { Grade } from '../domain/types';

export interface BuiltinList {
  id: string;
  grade: Grade;
  title: string;
  category: string;
  words: { text: string; sentence: string }[];
}

const L = (id: string, grade: Grade, title: string, category: string, pairs: [string, string][]): BuiltinList => ({
  id: `ingebouwd-${id}`,
  grade,
  title,
  category,
  words: pairs.map(([text, sentence]) => ({ text, sentence }))
});

export const BUILTIN_LISTS: BuiltinList[] = [
  L('2-klank', 2, 'Korte klanken', 'klinkers', [
    ['kat', 'De kat ligt in de zon.'], ['bal', 'Ik gooi de bal naar papa.'], ['vis', 'De vis zwemt in de kom.'],
    ['pot', 'In de pot zit soep.'], ['bus', 'We nemen de bus naar school.'], ['pen', 'Ik schrijf met een pen.'],
    ['kip', 'De kip legt een ei.'], ['mug', 'Er zoemt een mug in mijn kamer.'], ['zon', 'De zon schijnt vandaag.'], ['tak', 'De vogel zit op een tak.']
  ]),
  L('2-lang', 2, 'Lange klanken', 'klinkers', [
    ['maan', 'De maan is rond vannacht.'], ['boom', 'De boom heeft groene blaadjes.'], ['been', 'Mijn been doet pijn.'],
    ['vuur', 'Het vuur is heet.'], ['roos', 'Oma plant een rode roos.'], ['raam', 'Ik kijk door het raam.'],
    ['zeep', 'Was je handen met zeep.'], ['muur', 'De muur is wit.'], ['boot', 'De boot vaart op zee.'], ['haan', 'De haan kraait vroeg.']
  ]),
  L('2-eiij', 2, 'ei en ij', 'ei-ij', [
    ['ei', 'Ik eet een ei bij het ontbijt.'], ['trein', 'De trein rijdt snel.'], ['klein', 'Een muis is klein.'],
    ['ijs', 'In de zomer eet ik graag ijs.'], ['rijst', 'We eten rijst met groenten.'], ['wijs', 'De uil is wijs.'],
    ['geit', 'De geit eet gras.'], ['tijd', 'Het is tijd om te slapen.'], ['plein', 'Op het plein spelen kinderen.'], ['pijl', 'Volg de pijl naar de uitgang.']
  ]),
  L('2-auou', 2, 'au en ou', 'au-ou', [
    ['koud', 'In de winter is het koud.'], ['blauw', 'De lucht is blauw.'], ['goud', 'De ring is van goud.'],
    ['saus', 'Wil je saus op je frietjes?'], ['hout', 'De tafel is van hout.'], ['pauw', 'De pauw heeft mooie veren.'],
    ['zout', 'Er zit zout op de chips.'], ['auto', 'Papa wast de auto.'], ['oud', 'Mijn opa is oud.'], ['nauw', 'Het straatje is nauw.']
  ]),
  L('2-verklein', 2, 'Verkleinwoorden', 'verkleinwoord', [
    ['huisje', 'Het huisje staat in het bos.'], ['boompje', 'We planten een boompje.'], ['balletje', 'De hond speelt met een balletje.'],
    ['visje', 'Ik vang een visje.'], ['stoeltje', 'Het kind zit op een stoeltje.'], ['bloemetje', 'Ik geef mama een bloemetje.'],
    ['kopje', 'Oma drinkt een kopje thee.'], ['raampje', 'Doe het raampje open.'], ['boekje', 'Ik lees een boekje.'], ['zakje', 'Het snoep zit in een zakje.']
  ]),
  L('3-dubbel', 3, 'Dubbele medeklinkers', 'dubbel', [
    ['ballen', 'In de kast liggen drie ballen.'], ['kippen', 'De kippen lopen in de tuin.'], ['bellen', 'De kinderen blazen bellen.'],
    ['zonnen', 'Op de tekening staan twee zonnen.'], ['potten', 'De potten staan op de plank.'], ['bussen', 'Er rijden veel bussen in de stad.'],
    ['pennen', 'Ik heb drie pennen in mijn etui.'], ['takken', 'De takken van de boom zijn kaal.'], ['vissen', 'De vissen zwemmen in het meer.'], ['mutsen', 'In de winter dragen we mutsen.']
  ]),
  L('3-dt', 3, 'Woorden op d of t', 'd-t', [
    ['hond', 'De hond blaft naar de kat.'], ['paard', 'Het paard rent in de wei.'], ['bed', 'Ik slaap in mijn bed.'],
    ['brood', 'We eten brood met kaas.'], ['hoed', 'Opa draagt een hoed.'], ['kat', 'De kat slaapt op de bank.'],
    ['nest', 'De vogel bouwt een nest.'], ['hand', 'Geef me een hand.'], ['vriend', 'Mijn vriend speelt met mij.'], ['licht', 'Doe het licht maar uit.']
  ]),
  L('3-meervoud', 3, 'Meervouden', 'meervoud', [
    ['boeken', 'Ik heb veel boeken.'], ['tafels', 'In de klas staan tafels.'], ['bomen', 'In het park staan hoge bomen.'],
    ['schoenen', 'Mijn schoenen zijn nieuw.'], ['appels', 'Mama koopt appels.'], ['manen', 'Sommige planeten hebben veel manen.'],
    ['fietsen', 'Voor de school staan fietsen.'], ['auto\'s', 'Er rijden twee auto\'s voorbij.'], ['huizen', 'In mijn straat staan veel huizen.'], ['vogels', 'De vogels zingen in de tuin.']
  ]),
  L('3-zinnen', 3, 'Hoofdletters en leestekens', 'hoofdletter', [
    ['Lien', 'Lien gaat naar de bakker.'], ['Gent', 'Mijn tante woont in Gent.'], ['België', 'Wij wonen in België.'],
    ['Antwerpen', 'We gaan met de trein naar Antwerpen.'], ['maandag', 'Op maandag hebben we turnen.'], ['juf', 'De juf leest een verhaal voor.'],
    ['Waar', 'Waar is mijn jas?'], ['Help', 'Help, mijn ballon vliegt weg!'], ['Schelde', 'De Schelde stroomt door Antwerpen.'], ['december', 'In december is het koud.']
  ])
];

export function builtinFor(grade: Grade): BuiltinList[] {
  return BUILTIN_LISTS.filter((l) => l.grade === grade).concat(BUILTIN_LISTS.filter((l) => l.grade !== grade));
}
