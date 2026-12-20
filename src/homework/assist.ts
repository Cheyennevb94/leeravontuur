// Huiswerkassistent: per opdracht een gestructureerde hulpkaart.
// 1 herkende opdracht · 2 vak · 3 onderwerp · 4 eenvoudige uitleg · 5 visuele
// uitleg · 6 gesproken uitleg · 7 hints van klein naar groot · 8 gecontroleerde
// oplossing · 9 vergelijkbare oefeningen · 10 feedback op het antwoord.
// Alles lokaal en deterministisch. Rekenantwoorden worden hier zelf berekend.
import type { Visual } from '../coach/localCoach';
import { AREA_LABEL, isMathArea, topicOf, type HwArea } from './classify';
import { apply, checkAnswer, findMathTasks, flemishTime, solveMathTask, type MathSolution, type MathTask, type Op } from './mathParse';
import type { Exercise } from './types';
import { rng, int } from '../domain/rng';

export interface PracticeItem { text: string; answer: string }

export interface ExerciseHelp {
  recognized: string;
  area: HwArea;
  areaLabel: string;
  topic: string;
  explanation: string;
  visual?: Visual;
  /** Tekst om voor te lezen (kort, zonder tekens die een stem raar uitspreekt). */
  spoken: string;
  hints: string[];
  /** Enkel als de app het antwoord zelf kon berekenen. */
  solution?: MathSolution;
  /** Een voorstel (bv. bewerking van een vraagstuk) dat NIET gecontroleerd is. */
  suggestion?: string;
  similar: PracticeItem[];
  /** Oefenbank-topic om verder te oefenen (zie src/content/bank). */
  bankTopic?: string;
  task?: MathTask;
  /** De tekst lijkt onvolledig of onleesbaar: niets verzinnen. */
  unclear: boolean;
}

const sym = (op: Op) => (op === 'x' ? '×' : op);
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));

/** Ziet de opdracht eruit als OCR-ruis (losse tekens, weinig echte woorden)? */
export function looksUnclear(text: string): boolean {
  const t = text.trim();
  if (t.length < 3) return true;
  if (findMathTasks(t).length) return false;
  if (/\d+\s*\/\s*\d+/.test(t)) return false; // breuk zoals 3/4
  const words = t.match(/\p{L}{2,}/gu) ?? [];
  const junk = (t.match(/[^\p{L}\d\s.,:;!?'"()€%/=+\-–—×x_…]/gu) ?? []).length;
  if (words.length === 0) return true;
  // Kapotte som: rekentekens maar geen leesbare som.
  if (/[=+×]/.test(t) && words.length <= 3 && t.length < 30) return true;
  // Losse hoofdletterklodders ("ALO", "JOE EE") zijn OCR-ruis, geen woorden.
  if (words.every((w) => w.length <= 4 && w === w.toUpperCase()) && t.length < 20) return true;
  return junk / t.length > 0.15;
}

/** Topic uit de hulp → topic in de oefenbank. */
export function bankTopicFor(topic: string, area: HwArea): string | undefined {
  const m: [RegExp, string][] = [
    [/^tafels$|vermenigvuldigen/, 'rek-tafels'], [/deeltafels|^delen$/, 'rek-deeltafels'], [/ontbrekend getal/, 'rek-maaldeel'],
    [/optellen en aftrekken/, 'rek-plusmin'], [/cijferen/, 'rek-cijferen'], [/getallenlijn/, 'rek-getallenlijn'], [/getallenkennis/, 'rek-getallenkennis'],
    [/breuken/, 'rek-breuken'], [/kloklezen/, 'rek-klok'], [/kalender/, 'rek-kalender'], [/geldrekenen/, 'rek-geld'], [/lengtematen/, 'rek-lengte'],
    [/gewichtsmaten/, 'rek-gewicht'], [/inhoudsmaten/, 'rek-inhoud'], [/symmetrie/, 'rek-symmetrie'], [/omtrek/, 'rek-omtrek'], [/vlakke figuren|hoeken/, 'rek-meetkunde'],
    [/tabellen en grafieken/, 'rek-grafieken'], [/vraagstukken/, 'rek-vraagstukken'],
    [/ei of ij/, 'nl-eiij'], [/au of ou/, 'nl-auou'], [/g of ch/, 'nl-gch'], [/d of t/, 'nl-dt'], [/verkleinwoorden/, 'nl-verkleinwoord'], [/meervoud/, 'nl-meervoud'],
    [/klankgroepen/, 'nl-klankgroepen'], [/hoofdletters/, 'nl-hoofdletters'], [/woordsoorten/, 'nl-woordsoorten'], [/zinsdelen|^taal$/, 'nl-zinnen'], [/woordenschat|rijmen/, 'nl-woordenschat'],
    [/begrijpend lezen/, 'nl-begrijpend-lezen'], [/^dictee$/, 'nl-dictee'], [/^spelling$/, 'nl-dictee'],
    [/verkeer/, 'wo-verkeer'], [/menselijk lichaam/, 'wo-lichaam'], [/natuur/, 'wo-natuur'], [/^tijd$|^ruimte$/, 'wo-tijdruimte']
  ];
  if (area === 'arabisch' || area === 'overig' || area === 'onbekend') return undefined;
  return m.find(([re]) => re.test(topic))?.[1];
}

// ---------- Vergelijkbare oefeningen (berekend, nooit verzonnen antwoorden) ----------
function similarFor(t: MathTask, seed: number): PracticeItem[] {
  const r = rng(seed);
  const out: PracticeItem[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 20 && out.length < 3; i++) {
    let item: PracticeItem | null = null;
    switch (t.type) {
      case 'bewerking': case 'cijferen': {
        const a0 = t.type === 'bewerking' ? (t.a ?? t.c ?? 10) : t.a;
        const b0 = t.type === 'bewerking' ? (t.b ?? t.c ?? 5) : t.b;
        const op = t.op;
        const near = (n: number) => Math.max(1, Math.round(n * (0.6 + r() * 0.8)));
        if (op === 'x' || op === ':') {
          const small = Math.min(10, Math.max(2, Math.round(op === 'x' ? Math.min(a0, b0) : b0)));
          const f = int(r, 2, 10), g = small === 0 ? 2 : int(r, 2, 10);
          item = op === 'x' ? { text: `${f} × ${g} = …`, answer: String(f * g) } : { text: `${f * g} : ${g} = …`, answer: String(f) };
          if (t.type === 'bewerking' && t.unknown !== 'c') item = op === 'x' ? { text: `${f} × … = ${f * g}`, answer: String(g) } : { text: `${f * g} : … = ${f}`, answer: String(g) };
        } else {
          let a = near(a0), b = near(b0);
          if (op === '-' && b > a) [a, b] = [b, a];
          if (t.type === 'bewerking' && t.unit === '€') {
            const ca = int(r, 50, 900), cb = int(r, 20, Math.max(30, op === '-' ? ca - 10 : 500));
            const res = apply(ca / 100, op, cb / 100)!;
            item = { text: `€ ${fmt(ca / 100)} ${sym(op)} € ${fmt(cb / 100)} = …`, answer: `€ ${fmt(res)}` };
          } else if (t.type === 'bewerking' && t.unknown === 'a') item = { text: `… ${sym(op)} ${b} = ${apply(a, op, b)}`, answer: String(a) };
          else if (t.type === 'bewerking' && t.unknown === 'b') item = { text: `${a} ${sym(op)} … = ${apply(a, op, b)}`, answer: String(b) };
          else item = { text: `${a} ${sym(op)} ${b} = …${t.type === 'cijferen' ? ' (onder elkaar)' : ''}`, answer: String(apply(a, op, b)) };
        }
        break;
      }
      case 'deel-van': {
        const d = [2, 3, 4, 5][int(r, 0, 3)], k = int(r, 2, 10), n = d === 2 ? 1 : int(r, 1, d - 1);
        item = { text: `${n}/${d} van ${d * k} = …`, answer: String(n * k) };
        break;
      }
      case 'klok': {
        const h = int(r, 1, 12), m = [0, 15, 30, 45][int(r, 0, 3)];
        item = { text: `Hoe zeg je ${h}:${String(m).padStart(2, '0')} in woorden?`, answer: flemishTime(h, m) };
        break;
      }
      case 'omtrek': {
        const l = int(r, 3, 12), b = int(r, 2, 9);
        item = { text: `Een rechthoek is ${l} ${t.unit} lang en ${b} ${t.unit} breed. Hoe groot is de omtrek?`, answer: `${2 * (l + b)} ${t.unit}` };
        break;
      }
      case 'vergelijk': {
        const a = int(r, 10, 999), b = int(r, 10, 999);
        item = { text: `${a} … ${b}  (kies <, > of =)`, answer: a < b ? '<' : a > b ? '>' : '=' };
        break;
      }
      case 'vraagstuk': {
        const n = int(r, 3, 9), k = int(r, 2, 6);
        const stories: PracticeItem[] = [
          { text: `Lotte heeft ${n * k} stickers. Ze verdeelt ze eerlijk over ${k} vriendinnen. Hoeveel stickers krijgt elke vriendin?`, answer: String(n) },
          { text: `In een doos zitten ${n} koekjes. Mama koopt ${k} dozen. Hoeveel koekjes zijn dat samen?`, answer: String(n * k) },
          { text: `Rayan heeft ${n * 10} knikkers. Hij verliest er ${k * 3}. Hoeveel knikkers heeft hij nog?`, answer: String(n * 10 - k * 3) }
        ];
        item = stories[i % 3];
        break;
      }
    }
    if (item && !seen.has(item.text)) { seen.add(item.text); out.push(item); }
  }
  return out;
}

// ---------- Uitleg per soort ----------
function mathHelp(t: MathTask): Pick<ExerciseHelp, 'explanation' | 'hints' | 'visual' | 'suggestion'> {
  switch (t.type) {
    case 'bewerking': {
      const { op } = t;
      if (t.unknown !== 'c') {
        const known = t.unknown === 'a' ? t.b! : t.a!;
        const inv = op === '+' ? 'min' : op === '-' ? (t.unknown === 'a' ? 'plus' : 'min') : op === 'x' ? 'gedeeld door' : (t.unknown === 'a' ? 'maal' : 'gedeeld door');
        return {
          explanation: `Er ontbreekt een getal. Je kent de uitkomst (${fmt(t.c!)}). Zoek het getal dat op de lege plek past.`,
          hints: [`Lees de som hardop met "hoeveel" op de lege plek.`, `Je kan het omgekeerde doen: ${fmt(t.c!)} ${inv} ${fmt(known)}.`, op === 'x' || op === ':' ? `Zeg de tafel van ${fmt(known)} op tot je ${fmt(t.c!)} hoort.` : `Controleer: zet jouw getal op de lege plek en reken de som uit.`],
          visual: op === 'x' || op === ':' ? { kind: 'groepjes', groups: Math.min(10, known), size: Math.max(1, Math.min(10, Math.round(t.c! / Math.max(1, known)))) } : { kind: 'getallenlijn', from: 0, to: t.c!, jumps: [] }
        };
      }
      const a = t.a!, b = t.b!;
      if (t.unit === '€') return { explanation: 'Dit is geldrekenen. Reken eerst de euro\'s, dan de centen. 100 cent is 1 euro.', hints: ['Schrijf de bedragen in centen als dat makkelijker is.', 'Tel eerst de hele euro\'s.', 'Tel dan de centen. Kom je boven 100 cent? Dan heb je een euro meer.'] };
      if (op === '+') return { explanation: `Je telt ${fmt(a)} en ${fmt(b)} samen.`, hints: ['Begin met de honderdtallen, dan de tientallen, dan de eenheden.', 'Splits het tweede getal als dat helpt.', 'Ga je over een tiental of honderdtal? Maak eerst het volle tiental.'], visual: a < 1000 && b < 1000 ? { kind: 'mab', numbers: [a, b] } : undefined };
      if (op === '-') return { explanation: `Je neemt ${fmt(b)} weg van ${fmt(a)}.`, hints: ['Trek eerst de honderdtallen af, dan de tientallen, dan de eenheden.', 'Lukt een stap niet? Ga eerst terug naar het volle tiental.', 'Controleer: tel je antwoord en het kleinste getal samen.'], visual: a <= 100 ? { kind: 'getallenlijn', from: a, to: a - b, jumps: [b] } : { kind: 'mab', numbers: [a] } };
      if (op === 'x') return { explanation: `${a} × ${b} betekent ${a} groepjes van ${b}.`, hints: [`Welke tafel is dit? De tafel van ${Math.min(a, b) <= 10 ? (b <= 10 ? b : a) : b}.`, 'Ken je een maalsom die dichtbij ligt? Bijvoorbeeld 5 keer of 10 keer.', `Tel de groepjes één voor één bij elkaar.`], visual: a <= 10 && b <= 10 ? { kind: 'groepjes', groups: a, size: b } : undefined };
      return { explanation: `${a} : ${b} betekent: verdeel ${a} eerlijk in groepjes van ${b}.`, hints: [`Denk aan de tafel van ${b}.`, `Welk getal keer ${b} is ${a}?`, 'Blijft er iets over? Dat is de rest.'], visual: a <= 60 && b <= 10 ? { kind: 'verdelen', total: a, size: b, grouped: false } : undefined };
    }
    case 'cijferen':
      return { explanation: `Cijferen: zet de getallen netjes onder elkaar, eenheden onder eenheden. Begin rechts.`, hints: ['Begin bij de eenheden (rechts).', t.op === '+' ? 'Is het samen 10 of meer? Schrijf de eenheden en zet 1 boven de volgende kolom.' : 'Is het bovenste cijfer te klein? Ontleen 1 uit de kolom links.', 'Doe daarna de tientallen en de honderdtallen.'], visual: { kind: 'mab', numbers: [t.a, t.b].filter((x) => x < 1000) } };
    case 'deel-van':
      return { explanation: `${t.n}/${t.d} van ${t.whole}: verdeel ${t.whole} in ${t.d} gelijke delen${t.n > 1 ? ` en neem er ${t.n}` : ' en neem er één'}.`, hints: [`Deel eerst: ${t.whole} : ${t.d}.`, t.n > 1 ? `Neem dat ${t.n} keer.` : 'Eén deel is je antwoord.', 'Teken een strook en verdeel de stippen.'], visual: { kind: 'breuk', parts: t.d, colored: t.n, whole: t.whole, dots: t.whole <= 40 } };
    case 'klok':
      return { explanation: 'De kleine wijzer wijst het uur aan. De grote wijzer wijst de minuten aan.', hints: ['Kijk eerst naar de kleine wijzer: bij welk getal staat hij?', 'Kijk dan naar de grote wijzer. Op de 12 = juist uur. Op de 6 = half. Op de 3 = kwart over. Op de 9 = kwart voor.', 'Bij "half" zeg je het volgende uur: half 4 is 3 uur 30.'] };
    case 'omtrek':
      return { explanation: 'De omtrek is de lengte van de rand rondom de figuur. Tel alle zijden samen.', hints: ['Hoeveel zijden heeft de figuur?', 'Schrijf alle zijden op, ook die even lang zijn.', 'Tel ze op en vergeet de maat niet (cm, m…).'] };
    case 'vergelijk':
      return { explanation: 'Vergelijk de getallen. Het open deel van < of > wijst naar het grootste getal.', hints: ['Kijk eerst naar de honderdtallen.', 'Zijn die gelijk? Kijk dan naar de tientallen, dan de eenheden.'] };
    case 'vraagstuk': {
      const g = t.guess;
      return {
        explanation: 'Dit is een vraagstuk. Lees het verhaal en zoek uit wat je weet en wat je moet zoeken.',
        hints: ['Wat weet je? Zoek de getallen in het verhaal.', `Wat wordt er gevraagd? Lees de vraag: "${t.question}"`, 'Welke bewerking past: erbij (+), eraf (−), keer (×) of verdelen (:)?', 'Maak een tekening of schrijf de bewerking op. Schrijf je antwoord in een zin.'],
        suggestion: g ? `Misschien: ${g.a} ${sym(g.op)} ${g.b}. Kijk zelf of dat past bij het verhaal.` : undefined
      };
    }
  }
}

const TEXT_HELP: Record<string, { explanation: string; hints: string[] }> = {
  'ei of ij': { explanation: 'Ei en ij klinken hetzelfde. Je moet het woord kennen of opzoeken.', hints: ['Ken je het woord? Schrijf het zoals je het in een boek zag.', 'Lange ij staat bijvoorbeeld in "ijs" en "tijd". Korte ei in "ei" en "trein".', 'Twijfel je? Zoek het op in de woordenlijst van de klas.'] },
  'au of ou': { explanation: 'Au en ou klinken hetzelfde. Er zijn weetwoorden.', hints: ['Op het einde van een woord schrijf je meestal "ou" (vrouw, koud) of "auw" (blauw).', 'Ken je het woord uit je leesboek?', 'Zoek het op in de woordenlijst.'] },
  'd of t op het einde': { explanation: 'Hoor je een t op het einde? Maak het woord langer om te horen of het een d of t is.', hints: ['Maak het woord langer: hond → honden.', 'Hoor je nu een d of een t?', 'Schrijf dan dezelfde letter in het korte woord.'] },
  'g of ch': { explanation: 'G en ch klinken soms hetzelfde. Maak het woord langer om het te horen.', hints: ['Maak het woord langer: berg → bergen.', 'Is het een weetwoord met ch (lacht, licht)?', 'Zoek het op als je twijfelt.'] },
  verkleinwoorden: { explanation: 'Een verkleinwoord maak je met -je, -tje, -pje, -etje of -kje.', hints: ['Zeg het woord met "klein" ervoor.', 'Eindigt het woord op een m? Dan vaak -pje (boompje).', 'Korte klank + l, n of r? Dan vaak -etje (balletje).'] },
  meervoud: { explanation: 'Meervoud is meer dan één. Je maakt het met -en of -s.', hints: ['Zeg "twee …" voor het woord.', 'Hoor je -en of -s?', 'Let op klankgroepen: één boom, twee bomen.'] },
  'klankgroepen en lettergrepen': { explanation: 'Klap het woord in stukjes. Eindigt een stukje op een klinker, dan is het open.', hints: ['Klap het woord in lettergrepen.', 'Eindigt het stukje op een klinker? Open klankgroep: één klinker schrijven (bo-men).', 'Eindigt het op een medeklinker? Gesloten: korte klank (bol-len).'] },
  'hoofdletters en leestekens': { explanation: 'Een zin begint met een hoofdletter en eindigt met een punt, vraagteken of uitroepteken.', hints: ['Waar begint de zin?', 'Is het een vraag? Dan een vraagteken.', 'Namen van mensen en steden krijgen ook een hoofdletter.'] },
  spelling: { explanation: 'Schrijf het woord in stukjes, klank per klank.', hints: ['Zeg het woord langzaam.', 'Klap het in stukjes.', 'Ken je een regel die past? Of is het een weetwoord?'] },
  woordsoorten: { explanation: 'Een zelfstandig naamwoord is een ding, dier of persoon (de/het ervoor). Een werkwoord is iets wat je doet.', hints: ['Kun je "de" of "het" ervoor zetten? Dan is het een zelfstandig naamwoord.', 'Kun je "ik" ervoor zetten? Dan is het een werkwoord.', 'Zegt het hoe iets is (groot, rood)? Bijvoeglijk naamwoord.'] },
  zinsdelen: { explanation: 'De persoonsvorm verandert als je de zin in een vraag zet. Het onderwerp doet iets.', hints: ['Maak er een vraag van. Welk woord staat nu vooraan?', 'Wie of wat doet iets? Dat is het onderwerp.'] },
  woordenschat: { explanation: 'Zoek wat het woord betekent. Kijk naar de zin rond het woord.', hints: ['Lees de zin met het woord nog eens.', 'Ken je een woord dat erop lijkt?', 'Vraag het of zoek het op.'] },
  rijmen: { explanation: 'Woorden rijmen als het einde hetzelfde klinkt.', hints: ['Zeg het woord hardop.', 'Verander enkel de eerste klank: maan → baan.'] },
  taal: { explanation: 'Lees de opdracht goed. Wat moet je doen met de woorden of zinnen?', hints: ['Zoek het werkwoord in de opdracht: schrijf, kleur, verbind, omcirkel…', 'Doe het eerste voorbeeld samen met iemand.'] },
  'begrijpend lezen': { explanation: 'Lees eerst de vraag. Zoek dan in de tekst waar het antwoord staat.', hints: ['Lees de vraag. Wie, wat, waar, wanneer of waarom?', 'Zoek de belangrijke woorden uit de vraag in de tekst.', 'Lees die zin en de zin erna nog eens. Daar staat het antwoord meestal.'] },
  dictee: { explanation: 'Oefen de woorden in stukjes: kijk, zeg, bedek, schrijf, controleer.', hints: ['Kijk naar het woord en zeg het.', 'Bedek het woord en schrijf het.', 'Controleer letter per letter.'] },
  verkeer: { explanation: 'In het verkeer let je goed op en volg je de regels voor voetgangers en fietsers.', hints: ['Waar ben je: op het voetpad, het fietspad of de straat?', 'Wat zegt het bord of het licht?', 'Wat is het veiligst?'] },
  'menselijk lichaam': { explanation: 'Denk aan je eigen lichaam. Wat doet dat deel?', hints: ['Waar zit dat deel in je lichaam?', 'Wat zou er gebeuren zonder dat deel?'] },
  natuur: { explanation: 'Kijk goed naar de natuur rond jou: planten, dieren en seizoenen.', hints: ['Welk seizoen of welk dier gaat het over?', 'Wat heb je daarover al gezien of gelezen?'] }
};

/** Bouwt de hulpkaart voor één opdracht. */
export function buildHelp(ex: Exercise, seed = 1): ExerciseHelp {
  const task = findMathTasks(ex.text)[0];
  const area: HwArea = ex.area ?? (task ? 'rekenen' : 'onbekend');
  const topic = ex.topic ?? topicOf(area, ex.text, task);
  const unclear = looksUnclear(ex.text);
  const recognized = ex.text;
  let explanation = '';
  let hints: string[] = [];
  let visual: Visual | undefined;
  let suggestion: string | undefined;
  let solution: MathSolution | undefined;
  let similar: PracticeItem[] = [];
  if (task && isMathArea(area)) {
    const h = mathHelp(task);
    ({ explanation, hints, visual, suggestion } = h);
    solution = solveMathTask(task) ?? undefined;
    similar = similarFor(task, seed);
  } else if (isMathArea(area)) {
    explanation = topic === 'kloklezen'
      ? 'Ik kan de klok op de foto niet lezen. Kijk zelf: de kleine wijzer is het uur, de grote wijzer de minuten.'
      : 'Dit is een rekenopdracht. Lees wat je moet doen en zoek de getallen.';
    hints = topic === 'kloklezen' ? mathHelp({ type: 'klok', h: 1, m: 0, raw: '' }).hints : ['Welke getallen staan er?', 'Wat moet je met de getallen doen: erbij, eraf, keer of verdelen?', 'Schrijf de bewerking op en reken ze uit.'];
  } else if (area === 'arabisch') {
    explanation = 'Dit is Arabisch. Ik kan de letters en klinkertekens benoemen, maar de uitspraak leer je van je juf of meester.';
    hints = ['Lees van rechts naar links.', 'Zoek de klinkertekens boven en onder de letters.', 'Luister naar de opname of de uitleg van je leerkracht.'];
  } else {
    const h = TEXT_HELP[topic] ?? TEXT_HELP[area === 'begrijpend-lezen' ? 'begrijpend lezen' : area === 'dictee' ? 'dictee' : area === 'spelling' ? 'spelling' : 'taal'];
    if (area === 'wo' || area === 'overig' || area === 'onbekend') {
      const wo = TEXT_HELP[topic];
      explanation = wo?.explanation ?? 'Lees de opdracht rustig. Wat moet je doen?';
      hints = wo?.hints ?? ['Zoek het werkwoord in de opdracht: schrijf, kleur, verbind…', 'Wat weet je al over dit onderwerp?', 'Vraag het aan je juf, mama of papa als je twijfelt.'];
    } else ({ explanation, hints } = h);
  }
  if (ex.aiHelp?.explanation && !task) explanation = ex.aiHelp.explanation;
  if (ex.aiHelp?.hints.length && !task) hints = ex.aiHelp.hints.slice(0, 4);
  if (unclear) {
    explanation = 'Ik kan deze opdracht niet goed lezen. Ik ga niets verzinnen. Verbeter de tekst, neem een scherpere foto of vraag hulp aan een volwassene.';
    hints = [];
    solution = undefined;
    similar = [];
  }
  const areaLabel = AREA_LABEL[area];
  const spoken = `${areaLabel}. ${explanation}`.replace(/×/g, ' maal ').replace(/(\d)\s*:\s*(\d)/g, '$1 gedeeld door $2').replace(/−|(?<=\d\s)-(?=\s\d)/g, ' min ').replace(/…/g, ' ');
  return { recognized, area, areaLabel, topic, explanation, visual, spoken, hints, solution, suggestion, similar, bankTopic: unclear ? undefined : bankTopicFor(topic, area), task, unclear };
}

/** Feedback op een antwoord van het kind: positief, nooit het juiste antwoord verklappen. */
export function feedbackFor(help: ExerciseHelp, given: string, attempt: number): { status: 'juist' | 'kijk-nog-eens' | 'onleesbaar' | 'niet-nagekeken'; say: string } {
  if (!help.task || !help.solution) return { status: 'niet-nagekeken', say: 'Dit kan ik niet zelf nakijken. Vraag een volwassene om mee te kijken. Goed dat je het probeert!' };
  const st = checkAnswer(help.task, given);
  if (st === 'juist') return { status: st, say: attempt === 0 ? 'Juist! Helemaal zelf gevonden.' : 'Juist! Knap dat je bleef proberen.' };
  if (st === 'onleesbaar') return { status: st, say: 'Ik kan je antwoord niet lezen. Typ alleen het getal.' };
  const hint = help.hints[Math.min(attempt, help.hints.length - 1)];
  return { status: st, say: `Nog niet helemaal. ${hint ? `Tip: ${hint}` : 'Kijk nog eens rustig.'}` };
}
