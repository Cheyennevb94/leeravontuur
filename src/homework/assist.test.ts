// Huiswerkassistent: vakherkenning, opsplitsen, gecontroleerde oplossingen,
// hulpkaarten en feedback. De teksten lijken op wat de lokale OCR (Tesseract)
// of de online coach echt teruggeeft, inclusief typische leesfouten.
import { describe, expect, it } from 'vitest';
import { splitExercises, guessSubject } from './analyze';
import { classifyText, areaToSubject } from './classify';
import { findMathTasks, solveMathTask, checkAnswer, flemishTime, evalSimple, normalizeMath } from './mathParse';
import { buildHelp, feedbackFor, looksUnclear } from './assist';

const SHEETS = {
  optellen: 'Rekenen – week 12\nNaam: ________ Datum: ______\n1. Reken uit. Schrijf de tussenstappen.\n245 + 132 =\n318 + 254 =\n476 + 198 =',
  aftrekken: 'Trek af. Gebruik de brug als het nodig is.\n683 — 251 =\n502 − 178 =\n90 - 37 =',
  tafels: 'Tafels van 6 en 7\n7x8=      6 x 4 =\n7 × 9 =      6 X 6 =',
  deelsommen: 'Deeltafels. Vul aan.\n63:9=      48 : 6 =\n36 ÷ 4 =     56 : 7 =\n7 x __ = 42',
  breuken: 'Breuken\nKleur en reken.\n1/4 van 12 =\n½ van 18 =\nDe helft van 30 is …',
  klok: 'Hoe laat is het? Schrijf het op.\n[klok: kleine wijzer bij 3, grote wijzer bij 12]\n[klok: kleine wijzer bij 7, grote wijzer bij 6]',
  geld: 'Geld. Hoeveel betaal je?\n€ 2,50 + € 1,20 =\n€ 5,00 - € 3,75 =',
  meetkunde: 'Meetkunde\nWelke figuur is een vierhoek? Omcirkel.\nTeken een rechte hoek en een stompe hoek.\nEen rechthoek is 6 cm lang en 4 cm breed. Bereken de omtrek.',
  vraagstuk: '2. Vraagstuk. Jan heeft 24 knikkers. Hij geeft er 9 weg aan zijn zus. Hoeveel knikkers heeft hij nog?\n\nAntwoord: Jan heeft nog ____ knikkers.',
  spelling: 'Spelling: ei of ij?\nVul aan.\nde tr__n\nh_ is ziek\nhet __s is koud\nde b_ vliegt',
  dictee: 'Dictee week 14\nboom\nbomen\nvogel\nvogels\nbakker\nbakkers\nzon\nzonnen',
  lezen: 'Lees de tekst.\nOp woensdag gaat Mila met haar opa naar het bos. Ze zoeken paddenstoelen en kastanjes. Opa vertelt dat je paddenstoelen nooit mag opeten, want sommige zijn giftig. Mila vindt een grote kastanje en stopt hem in haar zak. Thuis maken ze samen een mannetje van kastanjes.\n\n1. Met wie gaat Mila naar het bos?\n2. Waarom mag je paddenstoelen niet opeten?\n3. Wat maken ze thuis?',
  // Handgeschreven antwoorden: OCR maakt er typisch rommel van (O voor 0, l voor 1, losse tekens).
  handgeschreven: 'Reken uit.\n34 + 25 = 59\n13 - 5 = 9\n9 x 8 = 7Z\n4O + 2O = 6O',
  gemengd: 'Werkblad week 15\n1. Reken uit.\n356 + 127 =\n8 x 7 =\n2. Spelling: d of t? Maak het woord langer.\nde hon_ blaft\nhet paar_ loopt\n3. WO: Welk dier is een zoogdier? Een koe, een kip of een vis?',
  onleesbaar: '~ ,. ;; "\\ ¦ ~~ ._ ,\n|| ., ´ ^'
} as const;

describe('vak herkennen (nooit standaard Nederlands)', () => {
  const MATH = ['optellen', 'aftrekken', 'tafels', 'deelsommen', 'breuken', 'klok', 'geld', 'vraagstuk', 'handgeschreven'] as const;
  for (const k of MATH) {
    it(`${k} → wiskunde`, () => {
      const g = classifyText(SHEETS[k]);
      expect(['rekenen', 'meetkunde']).toContain(g.area);
      expect(guessSubject(SHEETS[k]).subject).toBe('rekenen');
    });
  }
  it('meetkunde → meetkunde (wiskunde)', () => {
    expect(classifyText(SHEETS.meetkunde).area).toBe('meetkunde');
    expect(areaToSubject('meetkunde')).toBe('rekenen');
  });
  it('spelling, dictee en begrijpend lezen worden onderscheiden', () => {
    expect(classifyText(SHEETS.spelling).area).toBe('spelling');
    expect(classifyText(SHEETS.dictee).area).toBe('dictee');
    expect(classifyText(SHEETS.lezen).area).toBe('begrijpend-lezen');
  });
  it('Arabisch', () => expect(classifyText('اَلْحَمْدُ بَ تَ ثَ').area).toBe('arabisch'));
  it('onleesbaar of leeg → onbekend, niet Nederlands', () => {
    expect(classifyText(SHEETS.onleesbaar).area).toBe('onbekend');
    expect(classifyText('').area).toBe('onbekend');
    expect(guessSubject('xq zz').subject).toBe('onbekend');
  });
  it('regressie: rekenblad met veel Nederlandse opdrachtzinnen blijft rekenen', () => {
    const t = 'Wiskunde – Cijferen en kloklezen\nLees eerst de opdracht. Schrijf de uitkomst in het vakje. Kleur de juiste uitkomst in de kleur van de ballon. Werk netjes en kijk alles na.\n456\n+ 237\n\n802\n— 365\n\nVul aan: 36 :4=\n7x\n=42 %vanl18=\nMeet de lijnen in cm. Hoevee\ncm is de lijn langer?';
    expect(classifyText(t).area).toBe('rekenen');
    for (const e of splitExercises(t)) expect(e.area).not.toBe('nederlands');
  });
  it('gemengd werkblad: meerdere vakken per opdracht', () => {
    const g = classifyText(SHEETS.gemengd);
    expect(g.also.length).toBeGreaterThan(0);
    const areas = new Set(splitExercises(SHEETS.gemengd).map((e) => e.area));
    expect(areas.has('rekenen')).toBe(true);
    expect(areas.has('spelling')).toBe(true);
    expect(areas.has('wo')).toBe(true);
  });
});

describe('opsplitsen in opdrachten', () => {
  it('elke som een eigen opdracht met de opdrachtzin erbij, naam/datum en titel weg', () => {
    const ex = splitExercises(SHEETS.optellen);
    expect(ex.map((e) => e.text)).toEqual(['245 + 132 =', '318 + 254 =', '476 + 198 =']);
    expect(ex[0].instruction).toMatch(/Reken uit/);
    expect(ex.every((e) => e.area === 'rekenen' && e.topic === 'optellen en aftrekken tot 1000')).toBe(true);
  });
  it('twee sommen op één regel worden twee opdrachten', () => {
    expect(splitExercises(SHEETS.tafels).filter((e) => e.kind === 'som')).toHaveLength(4);
  });
  it('onder elkaar cijferen wordt herkend', () => {
    const ex = splitExercises('Cijfer.\n456\n+ 237\n\n802\n— 365');
    expect(ex).toHaveLength(2);
    expect(ex[0].topic).toBe('cijferen');
    expect(solveMathTask(findMathTasks(ex[1].text)[0])!.answer).toBe(437);
  });
  it('vraagstuk blijft één opdracht samen met de antwoordzin', () => {
    const ex = splitExercises(SHEETS.vraagstuk);
    expect(ex).toHaveLength(1);
    expect(ex[0].topic).toBe('vraagstukken');
    expect(ex[0].text).toMatch(/Antwoord/);
  });
  it('leestekst en vragen: vragen krijgen de tekst als context', () => {
    const ex = splitExercises(SHEETS.lezen);
    const qs = ex.filter((e) => e.context);
    expect(qs).toHaveLength(3);
    expect(qs.every((q) => q.area === 'begrijpend-lezen')).toBe(true);
  });
});

describe('gecontroleerde oplossingen', () => {
  const sol = (t: string) => solveMathTask(findMathTasks(t)[0]);
  it('bewerkingen, ook met OCR-tekens', () => {
    expect(sol('683 — 251 =')!.answer).toBe(432);
    expect(sol('7x8=')!.answer).toBe(56);
    expect(sol('36 ÷ 4 =')!.answer).toBe(9);
    expect(sol('6 X 6 =')!.answer).toBe(36);
    expect(sol('4O + 2O =')!.answer).toBe(60);
  });
  it('ontbrekend getal', () => {
    expect(sol('7 x __ = 42')!.answer).toBe(6);
    expect(sol('… + 25 = 70')!.answer).toBe(45);
    expect(sol('80 - ___ = 35')!.answer).toBe(45);
    expect(sol('__ : 4 = 8')!.answer).toBe(32);
  });
  it('rest bij delen', () => expect(sol('17 : 5 =')!.expression).toBe('17 : 5 = 3 rest 2'));
  it('breuken', () => {
    expect(sol('1/4 van 12 =')!.answer).toBe(3);
    expect(sol('½ van 18')!.answer).toBe(9);
    expect(sol('3/4 van 20')!.answer).toBe(15);
    expect(sol('de helft van 30')!.answer).toBe(15);
  });
  it('geld met komma', () => {
    expect(sol('€ 2,50 + € 1,20 =')!.answer).toBe(3.7);
    expect(sol('€ 5,00 - € 3,75 =')!.expression).toBe('€ 5 - € 3,75 = € 1,25');
  });
  it('klok in Vlaamse kloktaal', () => {
    expect(sol('[klok: kleine wijzer bij 3, grote wijzer bij 12]')!.answer).toBe('3 uur');
    expect(flemishTime(3, 30)).toBe('half 4');
    expect(flemishTime(8, 15)).toBe('kwart over 8');
    expect(flemishTime(8, 45)).toBe('kwart voor 9');
    expect(flemishTime(2, 20)).toBe('10 voor half 3');
  });
  it('omtrek van een rechthoek', () => expect(sol('Een rechthoek is 6 cm lang en 4 cm breed. Bereken de omtrek.')!.answer).toBe(20));
  it('vraagstuk: nooit een automatische oplossing, wel een voorstel', () => {
    const t = findMathTasks(SHEETS.vraagstuk)[0];
    expect(t.type).toBe('vraagstuk');
    expect(solveMathTask(t)).toBeNull();
    expect(t.type === 'vraagstuk' && t.guess).toEqual({ op: '-', a: 24, b: 9 });
  });
  it('geen negatieve of onmogelijke uitkomsten', () => {
    expect(sol('5 - 9 =')).toBeNull();
    expect(sol('7 : 0 =')).toBeNull();
  });
  it('AI-uitdrukkingen narekenen', () => {
    expect(evalSimple('7 × 6 = 42')).toBe(42);
    expect(evalSimple('€ 2,50 + € 1,20')).toBe(3.7);
    expect(evalSimple('drie')).toBeNull();
  });
  it('normaliseren verandert geen woorden', () => expect(normalizeMath('Lotte telt 10 bloemen')).toBe('Lotte telt 10 bloemen'));
});

describe('hulpkaart per opdracht', () => {
  it('rekenopdracht: uitleg, hints, oplossing, vergelijkbare oefeningen met juiste antwoorden', () => {
    const [ex] = splitExercises('Reken uit.\n7 x 8 =');
    const h = buildHelp(ex, 3);
    expect(h.areaLabel).toBe('Rekenen');
    expect(h.topic).toBe('tafels');
    expect(h.explanation).toMatch(/groepjes/);
    expect(h.hints.length).toBeGreaterThanOrEqual(2);
    expect(h.solution).toMatchObject({ answer: 56, verified: true });
    expect(h.similar).toHaveLength(3);
    for (const s of h.similar) {
      const t = findMathTasks(s.text.replace('…', ''))[0] ?? findMathTasks(s.text)[0];
      if (t) expect(String(solveMathTask(t)?.answer)).toBe(s.answer);
    }
    expect(h.bankTopic).toBe('rek-tafels');
    expect(h.spoken).toMatch(/maal/);
  });
  it('alle 15 soorten huiswerk geven een kaart; wiskunde krijgt nooit taaluitleg', () => {
    for (const [k, sheet] of Object.entries(SHEETS)) {
      const ex = splitExercises(sheet);
      if (k === 'onleesbaar') { expect(ex.every((e) => buildHelp(e).unclear)).toBe(true); continue; }
      expect(ex.length, k).toBeGreaterThan(0);
      for (const e of ex) {
        const h = buildHelp(e);
        expect(h.explanation, `${k}: ${e.text}`).not.toBe('');
        if (h.area === 'rekenen' || h.area === 'meetkunde') expect(h.explanation).not.toMatch(/belangrijkste woord|zin per zin/);
      }
    }
  });
  it('onleesbaar: niets verzinnen', () => {
    expect(looksUnclear('~ ,. ;;')).toBe(true);
    expect(looksUnclear('=42 %vanl18=')).toBe(true);
    const h = buildHelp({ id: 'x', text: '~ ,. ;; ¦', kind: 'tekst' });
    expect(h.unclear).toBe(true);
    expect(h.solution).toBeUndefined();
    expect(h.similar).toHaveLength(0);
  });
  it('feedback: juist, nog niet (zonder antwoord te verklappen), onleesbaar', () => {
    const h = buildHelp(splitExercises('63 : 9 =')[0]);
    expect(feedbackFor(h, '7', 0).status).toBe('juist');
    const f = feedbackFor(h, '8', 0);
    expect(f.status).toBe('kijk-nog-eens');
    expect(f.say).not.toMatch(/\b7\b/);
    expect(feedbackFor(h, 'zeven?', 0).status).toBe('onleesbaar');
    expect(checkAnswer(findMathTasks('[klok: kleine wijzer bij 7, grote wijzer bij 6]')[0], 'half 8')).toBe('juist');
  });
  it('spelling en lezen: geen verzonnen oplossing, wel uitleg en oefenbank', () => {
    const sp = splitExercises(SHEETS.spelling).map((e) => buildHelp(e)).find((h) => !h.unclear)!;
    expect(sp.area).toBe('spelling');
    expect(sp.solution).toBeUndefined();
    expect(sp.bankTopic).toBe('nl-eiij');
    const q = splitExercises(SHEETS.lezen).find((e) => e.context)!;
    expect(buildHelp(q).bankTopic).toBe('nl-begrijpend-lezen');
  });
});

describe('reviewbevindingen 20/12 (regressie)', () => {
  const sol = (t: string) => { const x = findMathTasks(t)[0]; return x ? solveMathTask(x) : null; };
  it('kloktijd is nooit een deling', () => {
    expect(findMathTasks('Hoe laat is het?\n8:30 = ......')[0]).toMatchObject({ type: 'klok', h: 8, m: 30 });
    expect(sol('14:15 =')!.answer).toBe('kwart over 2');
    expect(findMathTasks('8:15 + 30 min =')).toHaveLength(0);
    expect(sol('63:9=')!.answer).toBe(7);
    expect(sol('20:10=')!.answer).toBe(2);
  });
  it('Belgisch duizendtal met punt', () => {
    expect(sol('1.000 - 250 =')!.answer).toBe(750);
    expect(sol('1.000 + 0 =')!.answer).toBe(1000);
    expect(sol('€ 2.50 + € 1,20 =')!.answer).toBe(3.7);
  });
  it('vergelijken enkel als het blad erom vraagt, nooit in een rij of na een som', () => {
    expect(findMathTasks('Tel verder. 10 … 20 … 30')).toHaveLength(0);
    expect(findMathTasks('Taal - blz. 12 ... 14')).toHaveLength(0);
    expect(findMathTasks('Vergelijk: 12 + 3 … 15').every((t) => t.type !== 'vergelijk')).toBe(true);
    expect(sol('Vergelijk met < of >.\n45 … 54')!.answer).toBe('<');
  });
  it('rest moet erbij; klok in woorden telt', () => {
    const t = findMathTasks('17 : 5 =')[0];
    expect(checkAnswer(t, '3 rest 2')).toBe('juist');
    expect(checkAnswer(t, '3 r 2')).toBe('juist');
    expect(checkAnswer(t, '3')).toBe('kijk-nog-eens');
    const k = findMathTasks('[klok: kleine wijzer bij 3, grote wijzer bij 6]')[0];
    expect(checkAnswer(k, 'half vier')).toBe('juist');
    expect(checkAnswer(k, '3:30')).toBe('juist');
    expect(checkAnswer(k, '15.30')).toBe('juist');
  });
  it('3/4 = is leesbaar', () => expect(looksUnclear('3/4 =')).toBe(false));
});
