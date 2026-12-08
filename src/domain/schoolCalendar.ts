// Vlaamse schoolkalender (gewoon basisonderwijs).
//
// Bron: vlaanderen.be › Onderwijs en vorming › Schoolvakanties (geraadpleegd
// 8 december 2026). Regels: het schooljaar loopt van 1 september tot 31
// augustus; eerste schooldag = 1 september (zaterdag/zondag → maandag erna);
// laatste schooldag = 30 juni (zaterdag/zondag → vrijdag ervoor).
// Vakanties en feestdagen staan hieronder alleen voor schooljaren die we in de
// officiële bron gecontroleerd hebben. Voor andere schooljaren tonen we enkel
// wat uit de vaste regels volgt en zeggen we eerlijk dat ouders de rest kunnen
// aanvullen. Zie SCHOOL_CALENDAR.md.
//
// Alles werkt met datums als 'YYYY-MM-DD' in de tijdzone Europe/Brussels.
import { addDays } from './dates';

export type PeriodKind = 'vakantie' | 'feestdag' | 'studiedag' | 'facultatief' | 'andere';
export interface Period { id: string; kind: PeriodKind; name: string; from: string; to: string; source: 'officieel' | 'ouder' }

export interface SchoolYear {
  startYear: number;
  label: string; // '2026–2027'
  firstDay: string;
  lastDay: string;
  periods: Period[];
  /** true als vakanties en feestdagen in de officiële bron gecontroleerd zijn. */
  verified: boolean;
}

const off = (id: string, kind: PeriodKind, name: string, from: string, to = from): Period => ({ id, kind, name, from, to, source: 'officieel' });

/** Gecontroleerd in de officiële bron (vlaanderen.be, 8/12/2026). */
const OFFICIAL: Record<number, Period[]> = {
  2026: [
    off('2026-herfst', 'vakantie', 'Herfstvakantie', '2026-11-02', '2026-11-08'),
    off('2026-wapenstilstand', 'feestdag', 'Wapenstilstand', '2026-11-11'),
    off('2026-kerst', 'vakantie', 'Kerstvakantie', '2026-12-21', '2027-01-03'),
    off('2026-krokus', 'vakantie', 'Krokusvakantie', '2027-02-08', '2027-02-14'),
    off('2026-pasen', 'vakantie', 'Paasvakantie', '2027-03-29', '2027-04-11'),
    off('2026-1mei', 'feestdag', 'Dag van de Arbeid', '2027-05-01'),
    off('2026-hemelvaart', 'feestdag', 'Hemelvaart', '2027-05-06', '2027-05-07'),
    off('2026-pinksteren', 'feestdag', 'Pinkstermaandag', '2027-05-17'),
    off('2026-zomer', 'vakantie', 'Zomervakantie', '2027-07-01', '2027-08-31')
  ],
  2027: [
    off('2027-herfst', 'vakantie', 'Herfstvakantie', '2027-11-01', '2027-11-07'),
    off('2027-wapenstilstand', 'feestdag', 'Wapenstilstand', '2027-11-11'),
    off('2027-kerst', 'vakantie', 'Kerstvakantie', '2027-12-27', '2028-01-09'),
    off('2027-krokus', 'vakantie', 'Krokusvakantie', '2028-02-28', '2028-03-05'),
    off('2027-pasen', 'vakantie', 'Paasvakantie', '2028-04-03', '2028-04-17'),
    off('2027-1mei', 'feestdag', 'Dag van de Arbeid', '2028-05-01'),
    off('2027-hemelvaart', 'feestdag', 'Hemelvaart', '2028-05-25', '2028-05-26'),
    off('2027-pinksteren', 'feestdag', 'Pinkstermaandag', '2028-06-05'),
    off('2027-zomer', 'vakantie', 'Zomervakantie', '2028-07-01', '2028-08-31')
  ]
};

export const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
/** Maanden in de volgorde van het schooljaar (JS-maandnummers 0..11). */
export const SCHOOL_MONTH_ORDER = [8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7];

/** Vandaag als YYYY-MM-DD in de tijdzone Europe/Brussels. */
export function brusselsDay(d: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  } catch {
    const y = d.getFullYear();
    return `${y}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}

const utc = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
/** 0 = maandag … 6 = zondag. */
export const weekday = (iso: string) => (new Date(utc(iso)).getUTCDay() + 6) % 7;
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86400000);
export const monthIndex = (iso: string) => Number(iso.slice(5, 7)) - 1;

/** Startjaar van het schooljaar waarin de datum valt (september t.e.m. augustus). */
export function schoolYearStart(iso: string): number {
  const y = Number(iso.slice(0, 4));
  return monthIndex(iso) >= 8 ? y : y - 1;
}

export function schoolYear(startYear: number, extra: Period[] = []): SchoolYear {
  let first = `${startYear}-09-01`;
  if (weekday(first) === 5) first = addDays(first, 2);
  else if (weekday(first) === 6) first = addDays(first, 1);
  let last = `${startYear + 1}-06-30`;
  if (weekday(last) === 5) last = addDays(last, -1);
  else if (weekday(last) === 6) last = addDays(last, -2);
  const known = OFFICIAL[startYear];
  const periods = known ?? [off(`${startYear}-zomer`, 'vakantie', 'Zomervakantie', `${startYear + 1}-07-01`, `${startYear + 1}-08-31`)];
  const inYear = extra.filter((p) => p.to >= `${startYear}-09-01` && p.from <= `${startYear + 1}-08-31`);
  return { startYear, label: `${startYear}–${startYear + 1}`, firstDay: first, lastDay: last, periods: [...periods, ...inYear].sort((a, b) => a.from.localeCompare(b.from)), verified: !!known };
}

/** Maandag van de week waarin het schooljaar begint: begin van leerweek 1. */
export function yearWeekOneMonday(y: SchoolYear): string {
  return addDays(y.firstDay, -weekday(y.firstDay));
}

export interface CalendarWeek {
  /** 1..52: pedagogische weekeenheid die bij deze kalenderweek hoort. */
  week: number;
  monday: string;
  sunday: string;
  /** JS-maand (0..11) waarin het grootste deel van de schooldagen valt (donderdag). */
  month: number;
  /** Vakantie die (een deel van) deze week bedekt. */
  holiday?: Period;
  /** Vrije dagen en studiedagen in deze week (geen volledige vakantie). */
  freeDays: Period[];
}

/** De 52 weken van het schooljaar, vanaf de week van 1 september. */
export function calendarWeeks(y: SchoolYear): CalendarWeek[] {
  const m0 = yearWeekOneMonday(y);
  const out: CalendarWeek[] = [];
  for (let i = 0; i < 52; i++) {
    const monday = addDays(m0, i * 7);
    const sunday = addDays(monday, 6);
    const friday = addDays(monday, 4);
    const thursday = addDays(monday, 3);
    // Weken die over 31 augustus heen lopen horen nog bij dit schooljaar.
    const month = thursday > `${y.startYear + 1}-08-31` ? 7 : monthIndex(thursday);
    const overlaps = y.periods.filter((p) => p.from <= sunday && p.to >= monday);
    // Een vakantie telt voor de week als ze de meeste schooldagen (ma–vr) bedekt.
    const holiday = overlaps.find((p) => p.kind === 'vakantie' && daysBetween(p.from > monday ? p.from : monday, p.to < friday ? p.to : friday) >= 2);
    const freeDays = overlaps.filter((p) => p !== holiday && p.kind !== 'vakantie');
    out.push({ week: i + 1, monday, sunday, month, holiday, freeDays });
  }
  return out;
}

export interface SchoolToday {
  today: string;
  year: SchoolYear;
  /** Pedagogische week 1..52 volgens de kalender. */
  week: number;
  month: number;
  monthName: string;
  holiday?: Period;
  /** Vrije dag vandaag (feestdag, studiedag, weekend telt niet). */
  freeToday?: Period;
  isWeekend: boolean;
}

/** Waar staan we vandaag in het schooljaar? Hardcodeert geen datum. */
export function schoolToday(today: string = brusselsDay(), extra: Period[] = []): SchoolToday {
  const year = schoolYear(schoolYearStart(today), extra);
  const days = daysBetween(yearWeekOneMonday(year), today);
  const week = Math.min(52, Math.max(1, Math.floor(days / 7) + 1));
  const month = monthIndex(today);
  const holiday = year.periods.find((p) => p.kind === 'vakantie' && p.from <= today && p.to >= today);
  const freeToday = year.periods.find((p) => p.kind !== 'vakantie' && p.from <= today && p.to >= today);
  return { today, year, week, month, monthName: MONTHS[month], holiday, freeToday, isWeekend: weekday(today) >= 5 };
}

/** Korte datum, bv. '7 dec'. */
export function shortDate(iso: string): string {
  return `${Number(iso.slice(8, 10))} ${MONTHS[monthIndex(iso)].slice(0, 3)}`;
}

/** Valt de datum in een vakantie of op een vrije dag? */
export function isFreeDay(iso: string, y: SchoolYear): Period | undefined {
  return y.periods.find((p) => p.from <= iso && p.to >= iso);
}
