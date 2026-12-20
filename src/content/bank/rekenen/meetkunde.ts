// Meetkunde (vlakke figuren, ruimtefiguren, hoeken, lijnen), symmetrie en omtrek.
import { check, dataCheck, fixed, inp, int, mc, numDis, pick, sample, shuffle, signOf, T, yesNo, nw, type Rand } from '../util';
import type { Template, Topic } from '../types';

/** Vlakke figuren (handmatig nagekeken). rechte = aantal rechte hoeken (standaardvorm). */
export const SHAPES = [
  { naam: 'driehoek', zijden: 3, hoeken: 3, rechte: 0 },
  { naam: 'vierkant', zijden: 4, hoeken: 4, rechte: 4 },
  { naam: 'rechthoek', zijden: 4, hoeken: 4, rechte: 4 },
  { naam: 'ruit', zijden: 4, hoeken: 4, rechte: 0 },
  { naam: 'vijfhoek', zijden: 5, hoeken: 5, rechte: 0 },
  { naam: 'zeshoek', zijden: 6, hoeken: 6, rechte: 0 },
  { naam: 'achthoek', zijden: 8, hoeken: 8, rechte: 0 },
  { naam: 'cirkel', zijden: 0, hoeken: 0, rechte: 0 }
] as const;
/** Ruimtefiguren: vlakken, ribben, hoekpunten (veelvlakken voldoen aan V − R + H = 2, getest). */
export const SOLIDS = [
  { naam: 'kubus', vlakken: 6, ribben: 12, punten: 8, veelvlak: true },
  { naam: 'balk', vlakken: 6, ribben: 12, punten: 8, veelvlak: true },
  { naam: 'piramide met een vierkant grondvlak', vlakken: 5, ribben: 8, punten: 5, veelvlak: true },
  { naam: 'driehoekig prisma', vlakken: 5, ribben: 9, punten: 6, veelvlak: true },
  { naam: 'cilinder', vlakken: 3, ribben: 2, punten: 0, veelvlak: false },
  { naam: 'kegel', vlakken: 2, ribben: 1, punten: 1, veelvlak: false },
  { naam: 'bol', vlakken: 1, ribben: 0, punten: 0, veelvlak: false }
] as const;
const OBJ_SOLID = [
  ['een dobbelsteen', 'kubus'], ['een voetbal', 'bol'], ['een blik soep', 'cilinder'], ['een schoendoos', 'balk'], ['een ijshoorntje', 'kegel'],
  ['een wc-rol', 'cilinder'], ['een sinaasappel', 'bol'], ['een melkbrik', 'balk'], ['een feesthoedje', 'kegel'], ['een suikerklontje', 'kubus'], ['een knikker', 'bol'], ['een kaars (rond)', 'cilinder']
] as const;
const OBJ_SHAPE = [
  ['het verkeersbord "voorrang verlenen"', 'driehoek'], ['het stopbord', 'achthoek'], ['een deur', 'rechthoek'], ['een wiel', 'cirkel'], ['een euromunt', 'cirkel'],
  ['een vakje van een dambord', 'vierkant'], ['een blad van je schrift', 'rechthoek'], ['een punt pizza (ongeveer)', 'driehoek'], ['een bijenraat-cel', 'zeshoek'], ['het bord van een zebrapad (blauw)', 'vierkant']
] as const;
const DEFS = [
  { vraag: 'Een hoek die kleiner is dan een rechte hoek, heet een …', ans: 'scherpe hoek' },
  { vraag: 'Een hoek die groter is dan een rechte hoek (maar geen rechte lijn), heet een …', ans: 'stompe hoek' },
  { vraag: 'De hoek van een blad papier is een …', ans: 'rechte hoek' },
  { vraag: 'Twee lijnen die elkaar nooit raken, hoe ver je ze ook doortrekt, zijn …', ans: 'evenwijdige lijnen' },
  { vraag: 'Twee lijnen die een rechte hoek maken, zijn …', ans: 'loodrechte lijnen' },
  { vraag: 'Twee lijnen die elkaar kruisen, zijn …', ans: 'snijdende lijnen' }
];
const DEF_OPTS = ['scherpe hoek', 'stompe hoek', 'rechte hoek', 'evenwijdige lijnen', 'loodrechte lijnen', 'snijdende lijnen'];
/** Letters in een eenvoudig blokschrift: loodrechte lijnen? evenwijdige lijnen? */
export const LETTER_LINES: Record<string, { lood: boolean; even: boolean }> = {
  L: { lood: true, even: false }, T: { lood: true, even: false }, H: { lood: true, even: true }, E: { lood: true, even: true }, F: { lood: true, even: true },
  V: { lood: false, even: false }, Z: { lood: false, even: true }, N: { lood: false, even: true }, A: { lood: false, even: false }
};
const hoekSoort = (h: number) => { const g = (h % 12) * 30; const a = Math.min(g, 360 - g); return a < 90 ? 'scherpe hoek' : a === 90 ? 'rechte hoek' : a < 180 ? 'stompe hoek' : 'gestrekte hoek'; };
const RICHTING = ['noorden', 'oosten', 'zuiden', 'westen'];
const plain = SHAPES.filter((s) => s.naam !== 'cirkel');

const MEET: Template[] = [
  T('zijden', (r) => { const s = pick(r, plain); return { q: inp(`Hoeveel zijden heeft een ${s.naam}?`, s.zijden, { hint: 'Tel de rechte lijnen rondom.', explain: `Een ${s.naam} heeft ${s.zijden} zijden.` }), check: { fmt: 'n', expr: String(s.zijden), ref: `vorm:${s.naam}` } }; }),
  T('hoeken', (r) => { const s = pick(r, SHAPES); return { q: inp(`Hoeveel hoeken heeft een ${s.naam}?`, s.hoeken, { hint: 'Tel de punten waar twee zijden samenkomen.', explain: `Een ${s.naam} heeft ${s.hoeken} hoeken.` }), check: { fmt: 'n', expr: String(s.hoeken), ref: `vorm:${s.naam}` } }; }),
  T('vorm-uit-zijden', (r) => { const s = pick(r, plain.filter((x) => !['vierkant', 'rechthoek', 'ruit'].includes(x.naam))); return { q: mc(r, `Welke figuur heeft ${s.zijden} zijden?`, s.naam, plain.filter((x) => x.zijden !== s.zijden).map((x) => x.naam), { hint: 'Kijk naar het woord: vijf-hoek, zes-hoek …', explain: `Een ${s.naam} heeft ${s.zijden} zijden.` }), check: dataCheck(`vorm:${s.naam}`) }; }),
  T('n-hoek-naam', (r) => { const n = pick(r, [5, 6, 8]); const nm = { 5: 'vijfhoek', 6: 'zeshoek', 8: 'achthoek' }[n]!; return { q: mc(r, `Een figuur met ${n} hoeken heet een …`, nm, ['vijfhoek', 'zeshoek', 'achthoek', 'driehoek'].filter((x) => x !== nm), { hint: 'Het aantal hoeken zit in de naam.', explain: `${n} hoeken: ${nm}.` }), check: dataCheck(`vorm:${nm}`) }; }),
  T('samen-zijden', (r) => { const [a, b] = sample(r, plain, 2); const x = int(r, 1, 3), y = int(r, 1, 3); return { q: inp(`Hoeveel zijden hebben ${x} × een ${a.naam} en ${y} × een ${b.naam} samen?`, x * a.zijden + y * b.zijden, { hint: 'Tel per figuur, dan samen.', explain: `${x} × ${a.zijden} + ${y} × ${b.zijden} = ${x * a.zijden + y * b.zijden}.` }), check: check(`${x}*${a.zijden}+${y}*${b.zijden}`) }; }),
  T('rechte-hoeken', (r) => { const s = pick(r, plain); return { q: inp(`Hoeveel rechte hoeken heeft een ${s.naam} (gewone vorm)?`, s.rechte, { hint: 'Een rechte hoek is zoals de hoek van een blad papier.', explain: `Een ${s.naam} heeft ${s.rechte} rechte hoeken.` }), check: { fmt: 'n', expr: String(s.rechte), ref: `vorm:${s.naam}` } }; }),
  T('klopt-hoeken', (r) => { const s = pick(r, SHAPES); const shown = r() < 0.5 ? s.hoeken : s.hoeken + 1; return { q: yesNo(`Een ${s.naam} heeft ${nw(shown, 'hoek', 'hoeken')}. Klopt dat?`, shown === s.hoeken, { hint: 'Teken de figuur in gedachten.', explain: `Een ${s.naam} heeft ${nw(s.hoeken, 'hoek', 'hoeken')}.` }), check: check(`${s.hoeken}==${shown}`, 'bool') }; }),
  T('definitie', (r) => { const d = pick(r, DEFS); return { q: mc(r, d.vraag, d.ans, DEF_OPTS.filter((x) => x !== d.ans), { hint: 'Denk aan een blad papier: dat heeft rechte hoeken.', explain: `Juist: ${d.ans}.` }), check: dataCheck(`def:${d.ans}`) }; }),
  T('klok-hoek', (r) => { const h = pick(r, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); const ans = hoekSoort(h); return { q: mc(r, `Om ${h} uur maken de wijzers een …`, ans, ['scherpe hoek', 'rechte hoek', 'stompe hoek', 'gestrekte hoek'].filter((x) => x !== ans), { hint: 'Om 3 uur is het een rechte hoek.', explain: `Om ${h} uur is het een ${ans}.`, visual: `clock:${h}:0` }), check: dataCheck(`klokhoek:${h}`) }; }),
  T('letter-loodrecht', (r) => { const l = pick(r, Object.keys(LETTER_LINES)); return { q: yesNo(`Heeft de hoofdletter ${l} loodrechte lijnen (een rechte hoek)?`, LETTER_LINES[l].lood, { hint: 'Zoek een hoek zoals bij een blad papier.', explain: `De letter ${l} ${LETTER_LINES[l].lood ? 'heeft' : 'heeft geen'} loodrechte lijnen.`, visual: l }), check: dataCheck(`letter:${l}`) }; }),
  T('letter-evenwijdig', (r) => { const l = pick(r, Object.keys(LETTER_LINES)); return { q: yesNo(`Heeft de hoofdletter ${l} evenwijdige lijnen?`, LETTER_LINES[l].even, { hint: 'Evenwijdig: lijnen die naast elkaar lopen en elkaar nooit raken.', explain: `De letter ${l} ${LETTER_LINES[l].even ? 'heeft' : 'heeft geen'} evenwijdige lijnen.`, visual: l }), check: dataCheck(`letter:${l}`) }; }),
  T('vlakken', (r) => { const s = pick(r, SOLIDS); return { q: inp(`Hoeveel vlakken heeft een ${s.naam}? (Tel ook gebogen vlakken.)`, s.vlakken, { hint: 'Tel alle kanten waarop je hem kan neerleggen of aanraken.', explain: `Een ${s.naam} heeft ${s.vlakken} vlak${s.vlakken === 1 ? '' : 'ken'}.` }), check: { fmt: 'n', expr: String(s.vlakken), ref: `ruimte:${s.naam}` } }; }),
  T('ribben', (r) => { const s = pick(r, SOLIDS.filter((x) => x.veelvlak)); return { q: inp(`Hoeveel ribben heeft een ${s.naam}?`, s.ribben, { hint: 'Een ribbe is een rand waar twee vlakken samenkomen.', explain: `Een ${s.naam} heeft ${s.ribben} ribben.` }), check: { fmt: 'n', expr: String(s.ribben), ref: `ruimte:${s.naam}` } }; }),
  T('hoekpunten', (r) => { const s = pick(r, SOLIDS.filter((x) => x.veelvlak)); return { q: inp(`Hoeveel hoekpunten heeft een ${s.naam}?`, s.punten, { hint: 'Tel de punten.', explain: `Een ${s.naam} heeft ${s.punten} hoekpunten.` }), check: { fmt: 'n', expr: String(s.punten), ref: `ruimte:${s.naam}` } }; }),
  T('voorwerp-ruimte', (r) => { const [o, s] = pick(r, OBJ_SOLID); return { q: mc(r, `Welke vorm heeft ${o}?`, s, ['kubus', 'balk', 'bol', 'cilinder', 'kegel'].filter((x) => x !== s), { hint: 'Kan het rollen? Heeft het hoeken?', explain: `${o[0].toUpperCase()}${o.slice(1)} heeft de vorm van een ${s}.` }), check: dataCheck(`obj:${o}`) }; }),
  T('voorwerp-vlak', (r) => { const [o, s] = pick(r, OBJ_SHAPE); return { q: mc(r, `Welke vorm heeft ${o}?`, s, ['driehoek', 'vierkant', 'rechthoek', 'cirkel', 'achthoek', 'zeshoek'].filter((x) => x !== s), { hint: 'Tel de zijden.', explain: `${o[0].toUpperCase()}${o.slice(1)}: ${s}.` }), check: dataCheck(`obj:${o}`) }; }),
  T('rollen', (r) => { const s = pick(r, SOLIDS); const rolt = ['bol', 'cilinder', 'kegel'].includes(s.naam); return { q: yesNo(`Kan een ${s.naam} rollen?`, rolt, { hint: 'Heeft hij een gebogen vlak?', explain: rolt ? `Ja, een ${s.naam} heeft een gebogen vlak.` : `Nee, een ${s.naam} heeft enkel platte vlakken.` }), check: dataCheck(`ruimte:${s.naam}`) }; }),
  T('tel-figuren', (r) => { const pool = ['🔺', '🟥', '⚪']; const xs = Array.from({ length: int(r, 6, 10) }, () => pick(r, pool)); const t = pick(r, pool); const k = xs.filter((x) => x === t).length; const [ev, nm] = ({ '🔺': ['driehoek', 'driehoeken'], '🟥': ['vierkant', 'vierkanten'], '⚪': ['cirkel', 'cirkels'] } as Record<string, [string, string]>)[t]; return { q: inp(`Hoeveel ${nm} zie je?`, k, { hint: 'Tel er één voor één, wijs mee.', explain: k === 0 ? `Er zijn geen ${nm}.` : k === 1 ? `Er is 1 ${ev}.` : `Er zijn ${k} ${nm}.`, visual: xs.join('') }), check: check(String(xs.filter((x) => x === t).length)) }; }),
  T('rooster', (r) => { const col = int(r, 0, 3), row = int(r, 1, 3); const cols = 'ABCD'; const grid = ['   A B C D', ...[1, 2, 3].map((rw) => `${rw}  ` + [0, 1, 2, 3].map((c) => (c === col && rw === row ? '★' : '·')).join(' '))].join('\n'); const ans = `${cols[col]}${row}`; return { q: mc(r, 'Op welk vakje staat de ster?', ans, [`${cols[(col + 1) % 4]}${row}`, `${cols[col]}${(row % 3) + 1}`, `${cols[(col + 2) % 4]}${(row % 3) + 1}`], { hint: 'Eerst de letter bovenaan, dan het getal links.', explain: `Kolom ${cols[col]}, rij ${row}: ${ans}.`, visual: grid }), check: dataCheck(`rooster:${ans}`) }; }),
  T('kwartslag', (r) => { const s = int(r, 0, 3); const k = pick(r, [1, 2, 3]); const dir = pick(r, ['rechts', 'links']); const e = (((s + (dir === 'rechts' ? k : -k)) % 4) + 4) % 4; const what = k === 1 ? 'een kwartslag' : k === 2 ? 'een halve draai' : 'drie kwartslagen'; return { q: mc(r, `Je kijkt naar het ${RICHTING[s]}. Je draait ${what} naar ${dir}. Waar kijk je nu?`, RICHTING[e], RICHTING.filter((x) => x !== RICHTING[e]), { hint: 'Noorden, oosten, zuiden, westen: zo draai je naar rechts.', explain: `Je kijkt nu naar het ${RICHTING[e]}.`, visual: '🧭' }), check: dataCheck(`draai:${s}:${k}:${dir}`) }; }),
  T('gelijke-zijden', (r) => { const s = pick(r, [['vierkant', 4], ['ruit', 4], ['rechthoek', 2]] as const); return { q: inp(s[0] === 'rechthoek' ? 'Een rechthoek (geen vierkant) heeft 2 lange zijden. Hoeveel korte zijden heeft hij?' : `Hoeveel even lange zijden heeft een ${s[0]}?`, s[1], { hint: 'Teken de figuur in gedachten.', explain: s[0] === 'rechthoek' ? 'Een rechthoek heeft 2 lange en 2 korte zijden.' : `Alle ${s[1]} zijden van een ${s[0]} zijn even lang.` }), check: { fmt: 'n', expr: String(s[1]), ref: `vorm:${s[0]}` } }; }),
  T('meeste-hoeken', (r) => { const xs = sample(r, plain.filter((x) => !['vierkant', 'rechthoek', 'ruit'].includes(x.naam)), 3); const best = xs.reduce((a, b) => (b.hoeken > a.hoeken ? b : a)); return { q: mc(r, 'Welke figuur heeft de meeste hoeken?', best.naam, xs.map((x) => x.naam), { hint: 'Tel de hoeken van elke figuur.', explain: `Een ${best.naam} heeft ${best.hoeken} hoeken.` }), check: dataCheck(`vorm:${best.naam}`) }; }),
  T('altijd-recht', (r) => { const s = pick(r, ['driehoek', 'vierkant', 'rechthoek', 'ruit', 'vijfhoek'] as const); const ja = s === 'vierkant' || s === 'rechthoek'; return { q: yesNo(`Heeft een ${s} altijd rechte hoeken?`, ja, { hint: 'Kan je de figuur ook scheef tekenen?', explain: ja ? `Ja, een ${s} heeft altijd 4 rechte hoeken.` : `Nee, een ${s} heeft niet altijd rechte hoeken.` }), check: dataCheck(`vorm:${s}`) }; }),
  T('vlakken-samen', (r) => { const n = int(r, 2, 4); return { q: inp(`Hoeveel vlakken hebben ${n} dobbelstenen samen?`, 6 * n, { hint: 'Een dobbelsteen is een kubus met 6 vlakken.', explain: `${n} × 6 = ${6 * n}.`, visual: '🎲' }), check: check(`${n}*6`) }; }),
  T('stip-dobbelsteen', (r) => { const top = int(r, 1, 6); return { q: inp(`Op een gewone dobbelsteen zijn de ogen van tegenoverliggende vlakken samen altijd 7. Bovenaan zie je ${top}. Hoeveel ogen liggen onderaan?`, 7 - top, { hint: 'Samen 7.', explain: `7 − ${top} = ${7 - top}.`, visual: '🎲' }), check: check(`7-${top}`) }; }),
  T('hoeken-samen', (r) => { const [a, b] = sample(r, plain, 2); return { q: inp(`Een ${a.naam} en een ${b.naam}: hoeveel hoeken samen?`, a.hoeken + b.hoeken, { hint: 'Tel de hoeken van elke figuur.', explain: `${a.hoeken} + ${b.hoeken} = ${a.hoeken + b.hoeken}.` }), check: check(`${a.hoeken}+${b.hoeken}`) }; }),
  T('geen-hoeken', (r) => { const xs = shuffle(r, ['cirkel', ...sample(r, plain.map((x) => x.naam), 3)]); return { q: mc(r, 'Welke figuur heeft geen hoeken?', 'cirkel', xs, { hint: 'Welke figuur is helemaal rond?', explain: 'Een cirkel heeft geen hoeken.' }), check: dataCheck('vorm:cirkel') }; }),
  T('balk-of-kubus', (r) => { const kubus = r() < 0.5; return { q: mc(r, kubus ? 'Welke ruimtefiguur heeft 6 vierkante vlakken die allemaal even groot zijn?' : 'Welke ruimtefiguur heeft 6 rechthoekige vlakken, zoals een schoendoos?', kubus ? 'kubus' : 'balk', ['kubus', 'balk', 'cilinder', 'piramide'].filter((x) => x !== (kubus ? 'kubus' : 'balk')), { hint: 'Denk aan een dobbelsteen en een schoendoos.', explain: kubus ? 'Een kubus heeft 6 gelijke vierkanten.' : 'Een balk heeft rechthoekige vlakken.' }), check: dataCheck(kubus ? 'ruimte:kubus' : 'ruimte:balk') }; }),
  T('wijzers-recht', (r) => { const h = pick(r, [3, 9]); return { q: yesNo(`Maken de wijzers om ${h} uur een rechte hoek?`, true, { hint: 'Kijk naar de klok.', explain: `Om ${h} uur staan de wijzers loodrecht op elkaar.`, visual: `clock:${h}:0` }), check: dataCheck(`klokhoek:${h}`) }; }),
  T('wijzers-niet-recht', (r) => { const h = pick(r, [1, 2, 4, 5, 7, 8, 10, 11]); return { q: yesNo(`Maken de wijzers om ${h} uur een rechte hoek?`, false, { hint: 'Een rechte hoek zie je om 3 uur en om 9 uur.', explain: `Om ${h} uur is het een ${hoekSoort(h)}.`, visual: `clock:${h}:0` }), check: dataCheck(`klokhoek:${h}`) }; })
];

export const MEETKUNDE: Topic = {
  id: 'rek-meetkunde', subject: 'rekenen', title: 'Figuren, hoeken en lijnen', goal: 'bank-rek-meetkunde', grades: [2, 4], periods: [1, 3],
  intro: 'Vlakke figuren (driehoek, vierkant, rechthoek, cirkel), ruimtefiguren (kubus, balk, bol) en hoeken en lijnen.',
  levels: { 1: 'figuren herkennen', 2: 'zijden en hoeken tellen', 3: 'ruimtefiguren', 4: 'hoeken en lijnen', 5: 'alles door elkaar' },
  maxNumber: 100, needsReview: true,
  templates: MEET
};

// ───────────────────────── Symmetrie ─────────────────────────
/** Hoofdletters in blokschrift met een verticale symmetrieas (handmatig nagekeken). */
export const SYM_LETTERS = ['A', 'H', 'I', 'M', 'O', 'T', 'U', 'V', 'W', 'X', 'Y'];
export const NONSYM_LETTERS = ['F', 'G', 'J', 'L', 'N', 'P', 'Q', 'R', 'S', 'Z'];
const AXES = [['vierkant', 4], ['rechthoek (geen vierkant)', 2], ['gelijkzijdige driehoek', 3], ['regelmatige zeshoek', 6], ['ruit (geen vierkant)', 2], ['hart', 1], ['gelijkbenige driehoek', 1]] as const;
const MIRROR_EMOJI = ['🍎', '🍌', '🍇', '⭐', '🌙', '🐟', '🌸', '🚗', '🎈'];

function symStory(id: string, text: (n: number) => string, visual: string): Template {
  return T(`verhaal-${id}`, (r) => { const n = int(r, 2, 9); return { q: inp(text(n), 2 * n, { hint: 'Symmetrisch: de andere helft is precies hetzelfde.', explain: `${n} + ${n} = ${2 * n}.`, visual }), check: check(`2*${n}`) }; });
}

const SYM: Template[] = [
  T('letter-symmetrisch', (r) => { const a = pick(r, SYM_LETTERS); return { q: mc(r, 'Welke letter is symmetrisch met een verticale as (links = rechts)?', a, sample(r, NONSYM_LETTERS, 3), { hint: 'Plooi de letter in gedachten in het midden, van boven naar onder.', explain: `${a} is links en rechts hetzelfde.` }), check: dataCheck(`sym:${a}`) }; }),
  T('letter-niet-symmetrisch', (r) => { const a = pick(r, NONSYM_LETTERS); return { q: mc(r, 'Welke letter is NIET symmetrisch met een verticale as?', a, sample(r, SYM_LETTERS, 3), { hint: 'Zoek de letter waarvan links en rechts verschillen.', explain: `${a} is links en rechts niet hetzelfde.` }), check: dataCheck(`nonsym:${a}`) }; }),
  T('letter-ja-nee', (r) => { const sym = r() < 0.5; const a = pick(r, sym ? SYM_LETTERS : NONSYM_LETTERS); return { q: yesNo(`Is de hoofdletter ${a} symmetrisch met een verticale as?`, sym, { hint: 'Zet een spiegel in het midden.', explain: sym ? `Ja, ${a} is symmetrisch.` : `Nee, ${a} is niet symmetrisch.`, visual: a }), check: dataCheck(`${sym ? 'sym' : 'nonsym'}:${a}`) }; }),
  T('assen', (r) => { const [s, n] = pick(r, AXES); return { q: inp(`Hoeveel symmetrieassen heeft een ${s}?`, n, { hint: 'Op hoeveel manieren kan je hem plooien zodat de helften precies op elkaar passen?', explain: `Een ${s} heeft ${n} symmetrieas${n === 1 ? '' : 'sen'}.` }), check: { fmt: 'n', expr: String(n), ref: `assen:${s}` } }; }),
  T('spiegel-emoji', (r) => { const xs = sample(r, MIRROR_EMOJI, 3); const ans = [...xs].reverse().join(''); return { q: mc(r, `Wat zie je in de spiegel? ${xs.join('')} |`, ans, [xs.join(''), [xs[1], xs[0], xs[2]].join(''), [xs[2], xs[0], xs[1]].join('')], { hint: 'Wat het dichtst bij de spiegel staat, zie je eerst.', explain: `In de spiegel: ${ans}.` }), check: dataCheck(`spiegel:${xs.join('')}`) }; }),
  T('spiegel-getallen', (r) => { const xs = sample(r, ['1', '2', '3', '4', '5', '6', '7', '8', '9'], 4); const ans = [...xs].reverse().join(' '); return { q: mc(r, `Spiegel de rij aan de streep: ${xs.join(' ')} | ? Welke rij komt rechts?`, ans, [xs.join(' '), [xs[1], xs[0], xs[3], xs[2]].join(' '), [xs[3], xs[1], xs[2], xs[0]].join(' ')], { hint: 'Het cijfer naast de streep komt eerst.', explain: `${xs.join(' ')} | ${ans}`, }), check: dataCheck(`spiegel:${xs.join('')}`) }; }),
  T('palindroom-getal', (r) => { const a = int(r, 1, 9), b = int(r, 0, 9); const p = `${a}${b}${a}`; const a2 = (a % 9) + 1; const ds = [`${a}${b}${a2}`, `${a}${(b + 1) % 10}${a2}`, `${a2}${b}${a}`]; return { q: mc(r, 'Welk getal lees je van achter naar voor hetzelfde (symmetrisch getal)?', p, ds, { hint: 'Lees elk getal ook eens van rechts naar links.', explain: `${p} blijft ${p} als je het omdraait.` }), check: dataCheck(`palin:${p}`) }; }),
  T('palindroom-woord', (r) => { const w = pick(r, ['lepel', 'kajak', 'non', 'pap', 'mam', 'neen', 'kok', 'negen', 'raar', 'redder', 'tot']); const ds = sample(r, ['lepels', 'kajuit', 'noot', 'paap', 'mama', 'nee', 'koek', 'boot', 'raam', 'ladder'].filter((x) => x.split('').reverse().join('') !== x), 3); return { q: mc(r, 'Welk woord lees je van achter naar voor hetzelfde?', w, ds, { hint: 'Lees de letters ook van rechts naar links.', explain: `${w} blijft ${w}.` }), check: dataCheck(`palin:${w}`) }; }),
  T('halve-figuur', (r) => { const rows = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => (r() < 0.5 ? '⬛' : '⬜'))); const k = rows.flat().filter((x) => x === '⬛').length || 1; if (!rows.flat().includes('⬛')) rows[0][0] = '⬛'; return { q: inp('Dit is de linkerhelft van een symmetrische figuur. De as staat rechts. Hoeveel zwarte vakjes heeft de hele figuur?', 2 * k, { hint: 'De rechterhelft is het spiegelbeeld: evenveel zwarte vakjes.', explain: `${k} + ${k} = ${2 * k}.`, visual: rows.map((rw) => rw.join('') + '┃').join('\n') }), check: check(`2*${k}`) }; }),
  T('halve-figuur-wit', (r) => { const rows = Array.from({ length: 2 }, () => Array.from({ length: 3 }, () => (r() < 0.5 ? '⬛' : '⬜'))); const k = rows.flat().filter((x) => x === '⬜').length; return { q: inp('Dit is de helft van een symmetrische figuur (de as staat rechts). Hoeveel witte vakjes heeft de hele figuur?', 2 * k, { hint: 'Spiegel in gedachten.', explain: `${k} + ${k} = ${2 * k}.`, visual: rows.map((rw) => rw.join('') + '┃').join('\n') }), check: check(`2*${k}`) }; }),
  T('vorm-symmetrisch', (r) => { const sym = r() < 0.6; const s = sym ? pick(r, ['vierkant', 'rechthoek', 'cirkel', 'hart', 'gelijkzijdige driehoek']) : pick(r, ['letter F', 'letter G', 'letter R', 'cijfer 7', 'cijfer 4']); return { q: yesNo(`Heeft een ${s} minstens één symmetrieas?`, sym, { hint: 'Kan je hem zo plooien dat de helften op elkaar passen?', explain: sym ? `Ja, een ${s} is symmetrisch.` : `Nee, een ${s} heeft geen symmetrieas.` }), check: dataCheck(`symvorm:${s}`) }; }),
  T('cirkel-assen', () => ({ q: fixed('Hoeveel symmetrieassen heeft een cirkel?', 'heel veel', ['0', '1', '2', 'heel veel'], { hint: 'Door het middelpunt kan je overal plooien.', explain: 'Elke lijn door het middelpunt is een symmetrieas: heel veel!' }), check: dataCheck('assen:cirkel') })),
  T('meeste-assen', (r) => { const xs = sample(r, AXES.filter((a, i, arr) => arr.findIndex((b) => b[1] === a[1]) === i), 3); const best = xs.reduce((a, b) => (b[1] > a[1] ? b : a)); return { q: mc(r, 'Welke figuur heeft de meeste symmetrieassen?', best[0], xs.map((x) => x[0]), { hint: 'Tel de plooilijnen van elke figuur.', explain: `Een ${best[0]} heeft ${best[1]} assen.` }), check: dataCheck(`assen:${best[0]}`) }; }),
  T('spiegel-woord', (r) => { const w = pick(r, ['OTTO', 'MAM', 'AHA', 'TOT', 'WOW']); return { q: yesNo(`Je zet een spiegel rechts naast het woord ${w}. Zie je in de spiegel hetzelfde woord?`, true, { hint: 'Spiegel elke letter én de volgorde.', explain: `${w} bestaat uit symmetrische letters en leest omgekeerd hetzelfde.` }), check: dataCheck(`palin:${w}`) }; }),
  T('spiegel-woord-nee', (r) => { const w = pick(r, ['BOOT', 'FIETS', 'LAMP', 'ROOS', 'ZON']); return { q: yesNo(`Je zet een spiegel rechts naast het woord ${w}. Zie je in de spiegel hetzelfde woord?`, false, { hint: 'Leest het woord omgekeerd hetzelfde?', explain: `Nee, ${w} leest omgekeerd anders.` }), check: dataCheck(`nonpalin:${w}`) }; }),
  T('as-tekenen', (r) => { const [s, n] = pick(r, AXES.filter((a) => a[1] >= 2)); const k = int(r, 1, n - 1); return { q: inp(`Je tekende al ${k} symmetrieas${k > 1 ? 'sen' : ''} in een ${s}. Hoeveel moet je er nog tekenen?`, n - k, { hint: `Een ${s} heeft ${n} assen.`, explain: `${n} − ${k} = ${n - k}.` }), check: check(`${n}-${k}`) }; }),
  symStory('vlinder', (n) => `Een vlinder heeft ${n} stippen op de linkervleugel. Hij is symmetrisch. Hoeveel stippen heeft hij in totaal?`, '🦋'),
  symStory('lieveheersbeestje', (n) => `Een lieveheersbeestje heeft ${n} stippen links. Rechts evenveel. Hoeveel stippen samen?`, '🐞'),
  symStory('huis', (n) => `Een symmetrisch huis heeft ${n} ramen links van de deur. Hoeveel ramen heeft het huis?`, '🏠'),
  symStory('kerstboom', (n) => `Een symmetrische kerstboom heeft ${n} ballen links. Hoeveel ballen hangen er in totaal?`, '🎄'),
  symStory('masker', (n) => `Op de linkerkant van een symmetrisch masker staan ${n} pareltjes. Hoeveel pareltjes zijn er in totaal?`, '🎭'),
  symStory('gezicht', (n) => `Een clown heeft ${n} sproeten op zijn linkerwang en evenveel rechts. Hoeveel sproeten samen?`, '🤡'),
  symStory('vlag', (n) => `Een symmetrische vlag heeft ${n} sterren links van de as. Hoeveel sterren heeft de vlag?`, '🏳️'),
  symStory('blad', (n) => `Een blad heeft ${n} nerven links van de middennerf en evenveel rechts. Hoeveel nerven zijn er naast de middennerf?`, '🍃'),
  symStory('tapijt', (n) => `Een symmetrisch tapijt heeft ${n} bloemen aan de linkerkant. Hoeveel bloemen in totaal?`, '🧶'),
  symStory('taart', (n) => `Op een symmetrische taart staan links ${n} kaarsjes. Hoeveel kaarsjes staan er op de taart?`, '🎂'),
  symStory('robot', (n) => `Een symmetrische robot heeft ${n} knopjes links. Hoeveel knopjes heeft hij?`, '🤖'),
  symStory('kasteel', (n) => `Een symmetrisch zandkasteel heeft ${n} torentjes links van de poort. Hoeveel torentjes samen?`, '🏰'),
  symStory('uil', (n) => `Een uil heeft ${n} veertjes getekend op de linkerkant. De tekening is symmetrisch. Hoeveel veertjes samen?`, '🦉'),
  symStory('vliegtuig', (n) => `Een vliegtuig heeft ${n} raampjes aan elke kant. Hoeveel raampjes samen?`, '✈️')
];

export const SYMMETRIE: Topic = {
  id: 'rek-symmetrie', subject: 'rekenen', title: 'Symmetrie', goal: 'bank-rek-symmetrie', grades: [2, 4], periods: [2, 3],
  intro: 'Een figuur is symmetrisch als je hem zo kan plooien dat de twee helften precies op elkaar passen. De plooilijn is de symmetrieas.',
  levels: { 1: 'symmetrie herkennen', 2: 'spiegelen', 3: 'symmetrieassen tellen', 4: 'figuren aanvullen', 5: 'alles door elkaar' },
  maxNumber: 100, needsReview: true,
  templates: SYM
};

// ───────────────────────── Omtrek ─────────────────────────
const H_OMTREK = 'De omtrek is de lengte van de hele rand: tel alle zijden op.';
const sideMax = (L: number) => (L <= 1 ? 9 : L <= 3 ? 20 : 50);
function rect(r: Rand, L: number) { const x = int(r, 2, sideMax(L)); let y = int(r, 1, sideMax(L)); if (y === x) y = x - 1; return { a: Math.max(x, y), b: Math.min(x, y) }; }

function omStory(id: string, text: (a: number, b: number) => string, unit: string, visual: string): Template {
  return T(`verhaal-${id}`, (r, L) => { const { a, b } = rect(r, L); return { q: inp(text(a, b), 2 * (a + b), { hint: H_OMTREK, explain: `${a} + ${b} + ${a} + ${b} = ${2 * (a + b)} ${unit}.`, visual }), check: check(`${a}+${b}+${a}+${b}`) }; });
}

const OMTREK_T: Template[] = [
  T('rechthoek', (r, L) => { const { a, b } = rect(r, L); return { q: inp(`Een rechthoek is ${a} cm lang en ${b} cm breed. Wat is de omtrek in cm?`, 2 * (a + b), { hint: H_OMTREK, explain: `${a} + ${b} + ${a} + ${b} = ${2 * (a + b)} cm.` }), check: check(`2*(${a}+${b})`) }; }),
  T('vierkant', (r, L) => { const a = int(r, 2, sideMax(L)); return { q: inp(`Een vierkant heeft zijden van ${a} cm. Wat is de omtrek in cm?`, 4 * a, { hint: 'Een vierkant heeft 4 even lange zijden.', explain: `4 × ${a} = ${4 * a} cm.` }), check: check(`4*${a}`) }; }),
  T('driehoek', (r, L) => { const [a, b, c] = [int(r, 3, sideMax(L)), int(r, 3, sideMax(L)), int(r, 3, sideMax(L))].sort((x, y) => x - y); const cc = Math.min(c, a + b - 1); return { q: inp(`Een driehoek heeft zijden van ${a} cm, ${b} cm en ${cc} cm. Wat is de omtrek?`, a + b + cc, { hint: H_OMTREK, explain: `${a} + ${b} + ${cc} = ${a + b + cc} cm.` }), check: check(`${a}+${b}+${cc}`) }; }),
  T('vijfhoek-regelmatig', (r, L) => { const a = int(r, 2, sideMax(L)); return { q: inp(`Een vijfhoek heeft 5 even lange zijden van ${a} cm. Wat is de omtrek?`, 5 * a, { hint: '5 zijden even lang.', explain: `5 × ${a} = ${5 * a} cm.` }), check: check(`5*${a}`) }; }),
  T('zeshoek-regelmatig', (r, L) => { const a = int(r, 2, sideMax(L)); return { q: inp(`Een regelmatige zeshoek heeft zijden van ${a} cm. Wat is de omtrek?`, 6 * a, { hint: '6 zijden even lang.', explain: `6 × ${a} = ${6 * a} cm.` }), check: check(`6*${a}`) }; }),
  T('ontbrekende-zijde', (r, L) => { const { a, b } = rect(r, L); return { q: inp(`De omtrek van een rechthoek is ${2 * (a + b)} cm. De lange zijde is ${Math.max(a, b)} cm. Hoe lang is de korte zijde?`, Math.min(a, b), { hint: 'Twee lange zijden eraf, dan de helft van wat overblijft.', explain: `${2 * (a + b)} − 2 × ${Math.max(a, b)} = ${2 * Math.min(a, b)}. De helft is ${Math.min(a, b)} cm.` }), check: check(`(${2 * (a + b)}-2*${Math.max(a, b)})/2`) }; }),
  T('zijde-vierkant', (r, L) => { const a = int(r, 2, sideMax(L)); return { q: inp(`De omtrek van een vierkant is ${4 * a} cm. Hoe lang is één zijde?`, a, { hint: 'Deel door 4.', explain: `${4 * a} : 4 = ${a} cm.` }), check: check(`${4 * a}/4`) }; }),
  T('rooster', (r) => { const a = int(r, 2, 6), b = int(r, 1, 4); return { q: inp('Elk vakje heeft zijden van 1 cm. Wat is de omtrek van de blauwe rechthoek?', 2 * (a + b), { hint: 'Tel de randjes rondom.', explain: `${a} + ${b} + ${a} + ${b} = ${2 * (a + b)} cm.`, visual: Array(b).fill('🟦'.repeat(a)).join('\n') }), check: check(`2*(${a}+${b})`) }; }),
  T('vergelijk', (r, L) => { const p = rect(r, L); const s = int(r, 2, sideMax(L)); return { q: fixed(`Welk teken past? Omtrek rechthoek ${p.a} cm × ${p.b} cm … omtrek vierkant met zijde ${s} cm`, signOf(2 * (p.a + p.b) - 4 * s), ['<', '=', '>'], { hint: 'Reken beide omtrekken uit.', explain: `${2 * (p.a + p.b)} ${signOf(2 * (p.a + p.b) - 4 * s)} ${4 * s}.` }), check: check(`2*(${p.a}+${p.b})-4*${s}`, 'cmp') }; }),
  T('klopt-het', (r, L) => { const { a, b } = rect(r, L); const shown = r() < 0.5 ? 2 * (a + b) : a + b; return { q: yesNo(`De omtrek van een rechthoek van ${a} cm op ${b} cm is ${shown} cm. Klopt dat?`, shown === 2 * (a + b), { hint: 'Tel alle vier de zijden.', explain: `De omtrek is ${2 * (a + b)} cm.` }), check: check(`2*(${a}+${b})==${shown}`, 'bool') }; }),
  T('verdubbelen', (r, L) => { const a = int(r, 2, Math.floor(sideMax(L) / 2)); return { q: inp(`Een vierkant heeft zijden van ${a} cm. Je maakt elke zijde dubbel zo lang. Wat is de nieuwe omtrek?`, 8 * a, { hint: 'Nieuwe zijde = 2 keer zo lang.', explain: `4 × ${2 * a} = ${8 * a} cm.` }), check: check(`4*2*${a}`) }; }),
  T('meter-cm', (r) => { const m = int(r, 1, 3), c = 10 * int(r, 1, 9), b = 10 * int(r, 2, 9); return { q: inp(`Een tafel is ${m} m ${c} cm lang en ${b} cm breed. Wat is de omtrek in cm?`, 2 * (m * 100 + c + b), { hint: 'Zet eerst alles in cm.', explain: `2 × (${m * 100 + c} + ${b}) = ${2 * (m * 100 + c + b)} cm.` }), check: check(`2*(${m}*100+${c}+${b})`) }; }),
  T('veelhoek', (r, L) => { const xs = Array.from({ length: int(r, 4, 6) }, () => int(r, 2, sideMax(L))); return { q: inp(`Een figuur heeft zijden van ${xs.join(' cm, ')} cm. Wat is de omtrek?`, xs.reduce((a, b) => a + b, 0), { hint: H_OMTREK, explain: `${xs.join(' + ')} = ${xs.reduce((a, b) => a + b, 0)} cm.` }), check: check(xs.join('+')) }; }),
  T('keuze', (r, L) => { const { a, b } = rect(r, L); const p = 2 * (a + b); return { q: mc(r, `Wat is de omtrek van een rechthoek van ${a} m op ${b} m?`, `${p} m`, numDis(r, p, [a + b, a * b, p + 2]).map((x) => `${x} m`), { hint: H_OMTREK, explain: `2 × (${a} + ${b}) = ${p} m.` }), check: check(`2*(${a}+${b})`, 'n', 'm') }; }),
  omStory('tuin', (a, b) => `Een tuin is ${a} m lang en ${b} m breed. Hoeveel meter hek heb je nodig voor rondom?`, 'm', '🏡'),
  omStory('zandbak', (a, b) => `Een zandbak is ${a} dm lang en ${b} dm breed. Hoeveel dm plank heb je nodig voor de rand?`, 'dm', '🏖️'),
  omStory('kader', (a, b) => `Een tekening is ${a} cm breed en ${b} cm hoog. Hoeveel cm lijst heb je nodig voor rondom?`, 'cm', '🖼️'),
  omStory('speelplaats', (a, b) => `De speelplaats is ${a} m lang en ${b} m breed. Je loopt één keer rondom. Hoeveel meter loop je?`, 'm', '🏃'),
  omStory('tafelrand', (a, b) => `Een tafel is ${a} dm lang en ${b} dm breed. Hoeveel dm sierband plak je rondom?`, 'dm', '🎀'),
  omStory('kippenren', (a, b) => `Een kippenren is ${a} m lang en ${b} m breed. Hoeveel meter gaas is nodig voor rondom?`, 'm', '🐔'),
  omStory('raam', (a, b) => `Een raam is ${a} dm breed en ${b} dm hoog. Hoeveel dm lichtjes hang je rondom?`, 'dm', '✨'),
  omStory('voetbalveld', (a, b) => `Een klein voetbalveld is ${a} m lang en ${b} m breed. Hoeveel meter krijtlijn rondom?`, 'm', '⚽'),
  omStory('dambord', (a, b) => `Een bord is ${a} cm lang en ${b} cm breed. Hoeveel cm plakband gaat er rondom?`, 'cm', '♟️'),
  omStory('zwembad', (a, b) => `Een zwembad is ${a} m lang en ${b} m breed. Hoeveel meter is de rand rondom?`, 'm', '🏊'),
  omStory('moestuin', (a, b) => `Een moestuin is ${a} m lang en ${b} m breed. Hoeveel meter touw span je rondom?`, 'm', '🥕'),
  omStory('kamer', (a, b) => `Een kamer is ${a} m lang en ${b} m breed. Hoeveel meter plint is nodig (zonder deur)?`, 'm', '🛏️'),
  omStory('foto', (a, b) => `Een foto is ${a} cm breed en ${b} cm hoog. Hoeveel cm washi-tape plak je rondom?`, 'cm', '📷'),
  omStory('tapijt', (a, b) => `Een tapijt is ${a} dm lang en ${b} dm breed. Hoeveel dm franjes naai je rondom?`, 'dm', '🧶'),
  omStory('terras', (a, b) => `Een terras is ${a} m lang en ${b} m breed. Hoeveel meter boordsteen leg je rondom?`, 'm', '🧱'),
  omStory('kaartje', (a, b) => `Een wenskaart is ${a} cm breed en ${b} cm hoog. Hoeveel cm gouden rand teken je?`, 'cm', '💌')
];

export const OMTREK: Topic = {
  id: 'rek-omtrek', subject: 'rekenen', title: 'Omtrek', goal: 'bank-rek-omtrek', grades: [3, 4], periods: [2, 3],
  intro: 'De omtrek is de lengte van de rand rondom een figuur. Tel alle zijden op.',
  levels: { 1: 'kleine figuren tot 10 cm', 2: 'zijden tot 20', 3: 'zijden tot 20, ook ontbrekende zijde', 4: 'zijden tot 50', 5: 'zijden tot 50, met m en cm' },
  maxNumber: 1000, needsReview: false,
  templates: OMTREK_T
};

