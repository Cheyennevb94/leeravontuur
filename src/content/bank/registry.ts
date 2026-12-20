// Register van alle topics van de oefenbank. Volgorde = volgorde in overzichten.
import type { Topic } from './types';
import { CIJFEREN, PLUSMIN } from './rekenen/plusmin';
import { BREUKEN, GETALLEN, GETALLENLIJN } from './rekenen/getallen';
import { GELDTOPIC, KALENDERTOPIC, KLOKLEZEN } from './rekenen/tijdgeld';
import { GEWICHT, INHOUD, LENGTE } from './rekenen/meten';
import { MEETKUNDE, OMTREK, SYMMETRIE } from './rekenen/meetkunde';
import { GRAFIEKEN, VRAAGSTUKKEN } from './rekenen/data';
import { DEELTAFELS, MAALDEEL, TAFELS } from './rekenen/tafels';

export const TOPICS: readonly Topic[] = [PLUSMIN, CIJFEREN, TAFELS, DEELTAFELS, MAALDEEL, GETALLEN, GETALLENLIJN, BREUKEN, KLOKLEZEN, KALENDERTOPIC, GELDTOPIC, LENGTE, GEWICHT, INHOUD, MEETKUNDE, SYMMETRIE, OMTREK, GRAFIEKEN, VRAAGSTUKKEN];
