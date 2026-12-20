// Register van alle topics van de oefenbank. Volgorde = volgorde in overzichten.
import type { Topic } from './types';
import { CIJFEREN, PLUSMIN } from './rekenen/plusmin';
import { BREUKEN, GETALLEN, GETALLENLIJN } from './rekenen/getallen';
import { GELDTOPIC, KALENDERTOPIC, KLOKLEZEN } from './rekenen/tijdgeld';
import { GEWICHT, INHOUD, LENGTE } from './rekenen/meten';
import { MEETKUNDE, OMTREK, SYMMETRIE } from './rekenen/meetkunde';
import { GRAFIEKEN, VRAAGSTUKKEN } from './rekenen/data';
import { DEELTAFELS, MAALDEEL, TAFELS } from './rekenen/tafels';
import { AU_OU, D_T, EI_IJ, G_CH } from './taal/klanken';
import { KLANKGROEPEN, LEESTEKENS, MEERVOUD, VERKLEINWOORD } from './taal/vormen';
import { BEGRIJPEND, DICTEE, TECHNISCH } from './taal/lezen';
import { WOORDENSCHAT, WOORDSOORTEN, ZINNEN_TOPIC } from './taal/taalbeschouwing';
import { WO_LICHAAM, WO_NATUUR, WO_TIJDRUIMTE, WO_VERKEER } from './wo/wo';
import { FRANS } from './frans/frans';

export const TOPICS: readonly Topic[] = [PLUSMIN, CIJFEREN, TAFELS, DEELTAFELS, MAALDEEL, GETALLEN, GETALLENLIJN, BREUKEN, KLOKLEZEN, KALENDERTOPIC, GELDTOPIC, LENGTE, GEWICHT, INHOUD, MEETKUNDE, SYMMETRIE, OMTREK, GRAFIEKEN, VRAAGSTUKKEN,
  EI_IJ, AU_OU, G_CH, D_T, VERKLEINWOORD, MEERVOUD, KLANKGROEPEN, LEESTEKENS, DICTEE, BEGRIJPEND, TECHNISCH, WOORDSOORTEN, ZINNEN_TOPIC, WOORDENSCHAT,
  WO_VERKEER, WO_NATUUR, WO_LICHAAM, WO_TIJDRUIMTE, FRANS];
