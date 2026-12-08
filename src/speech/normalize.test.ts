import { describe, expect, it } from 'vitest';
import { cardinalWords, fractionWords, normalizeForSpeech as n, ordinalWords } from './normalize';

describe('getallen in woorden', () => {
  it('hoofdtelwoorden', () => {
    expect(cardinalWords(0)).toBe('nul');
    expect(cardinalWords(21)).toBe('eenentwintig');
    expect(cardinalWords(22)).toBe('tweeëntwintig');
    expect(cardinalWords(23)).toBe('drieëntwintig');
    expect(cardinalWords(85)).toBe('vijfentachtig');
    expect(cardinalWords(100)).toBe('honderd');
    expect(cardinalWords(345)).toBe('driehonderdvijfenveertig');
    expect(cardinalWords(2000)).toBe('tweeduizend');
  });
  it('rangtelwoorden', () => {
    expect([1, 2, 3, 4, 8, 12, 19, 20, 21, 100, 101, 1000].map(ordinalWords)).toEqual(['eerste', 'tweede', 'derde', 'vierde', 'achtste', 'twaalfde', 'negentiende', 'twintigste', 'eenentwintigste', 'honderdste', 'honderdeerste', 'duizendste']);
  });
  it('breuken', () => {
    expect(fractionWords(1, 2)).toBe('een half');
    expect(fractionWords(3, 4)).toBe('drie vierde');
    expect(fractionWords(1, 3)).toBe('één derde');
    expect(fractionWords(5, 8)).toBe('vijf achtste');
    expect(fractionWords(3, 2)).toBe('drie halve');
    expect(fractionWords(25, 100)).toBe('25 honderdste'); // grote tellers blijven cijfers
  });
});

describe('spraaknormalisatie (Vlaams)', () => {
  it('rekentekens', () => {
    expect(n('3 × 4')).toBe('3 keer 4');
    expect(n('3 x 4 = 12')).toBe('3 keer 4 is 12');
    expect(n('3x4=')).toBe('3 keer 4 is');
    expect(n('5 * 3')).toBe('5 keer 3');
    expect(n('12 : 3')).toBe('12 gedeeld door 3');
    expect(n('12 ÷ 4')).toBe('12 gedeeld door 4');
    expect(n('12/3 =')).toBe('12 gedeeld door 3 is');
    expect(n('8 + 5 = 13')).toBe('8 plus 5 is 13');
    expect(n('13 − 5')).toBe('13 min 5');
    expect(n('13 - 5 = 8')).toBe('13 min 5 is 8');
    expect(n('13-5=')).toBe('13 min 5 is');
    expect(n('7 < 9 en 9 > 7')).toBe('7 is kleiner dan 9 en 9 is groter dan 7');
  });
  it('open plekken worden "hoeveel"', () => {
    expect(n('8 + 5 = ?')).toBe('8 plus 5 is hoeveel?');
    expect(n('8 + ___ = 13')).toBe('8 plus hoeveel is 13');
    expect(n('6 x … = 24')).toBe('6 keer hoeveel is 24');
  });
  it('maaltafels klinken zoals kinderen ze opzeggen', () => {
    expect(n('3 x 4')).toBe('3 keer 4');
    expect(n('7 × 8 = 56')).toBe('7 keer 8 is 56');
    expect(n('1 x 5 = 5, 2 x 5 = 10, 3 x 5 = 15')).toBe('1 keer 5 is 5, 2 keer 5 is 10, 3 keer 5 is 15');
    expect(n('… × 6 = 42')).toBe('hoeveel keer 6 is 42');
    expect(n('Oefen 3x per week.')).toBe('Oefen 3 keer per week.');
  });
  it('geld', () => {
    expect(n('€ 2,50')).toBe('2 euro 50');
    expect(n('Een boek kost €12,-.')).toBe('Een boek kost 12 euro.');
    expect(n('€ 0,50')).toBe('50 cent');
    expect(n('€ 2,05')).toBe('2 euro 5');
    expect(n('3,20 euro')).toBe('3 euro 20');
    expect(n('€ 1.250,00')).toBe('1250 euro');
    expect(n('20 c')).toBe('20 cent');
    expect(n('€2')).toBe('2 euro');
    expect(n('2,50 €')).toBe('2 euro 50');
    expect(n('Je betaalt € 5 en krijgt € 1,25 terug.')).toBe('Je betaalt 5 euro en krijgt 1 euro 25 terug.');
  });
  it('breuken', () => {
    expect(n('1/2 van de taart')).toBe('een half van de taart');
    expect(n('3/4')).toBe('drie vierde');
    expect(n('Kleur 2/3 van de strook.')).toBe('Kleur twee derde van de strook.');
    expect(n('1/4 van 12 = ?')).toBe('één vierde van 12 is hoeveel?');
    expect(n('½ + ¼')).toBe('een half plus één vierde');
    expect(n('2 1/2 liter')).toBe('2 en een half liter');
  });
  it('rangtelwoorden', () => {
    expect(n('Ik zit in het 2de leerjaar.')).toBe('Ik zit in het tweede leerjaar.');
    expect(n('de 1ste, 3de en 8ste')).toBe('de eerste, derde en achtste');
    expect(n('het 3e leerjaar')).toBe('het derde leerjaar');
  });
  it('tijden', () => {
    expect(n('om 14:30')).toBe('om 14 uur 30');
    expect(n('om 8:05 uur')).toBe('om 8 uur 5');
    expect(n('om 14u30')).toBe('om 14 uur 30');
    expect(n('om 9u')).toBe('om 9 uur');
    expect(n('om 15:00')).toBe('om 15 uur');
    expect(n('Het is 7:45.')).toBe('Het is 7 uur 45.');
    expect(n('van 8.30 u tot 15.20 u')).toBe('van 8 uur 30 tot 15 uur 20');
  });
  it('maateenheden en procent', () => {
    expect(n('5 cm')).toBe('5 centimeter');
    expect(n('2kg en 3 l')).toBe('2 kilogram en 3 liter');
    expect(n('1 m is 100 cm')).toBe('1 meter is 100 centimeter');
    expect(n('10 min')).toBe('10 minuten');
    expect(n('10 min 3')).toBe('10 min 3');
    expect(n('50 km/u')).toBe('50 kilometer per uur');
    expect(n('4 m²')).toBe('4 vierkante meter');
    expect(n('25%')).toBe('25 procent');
  });
  it('haakjes rond een berekening', () => {
    expect(n('(3 + 4) × 2')).toBe('haakje openen 3 plus 4 haakje sluiten keer 2');
    expect(n('Lees (stil) de tekst.')).toBe('Lees (stil) de tekst.');
  });
  it('datums', () => {
    expect(n('12/03/2026')).toBe('12 maart 2026');
    expect(n('1-9-2026')).toBe('1 september 2026');
    expect(n('vrijdag 12/12')).toBe('vrijdag 12 december');
    expect(n('31/13/2026')).toBe('31/13/2026');
  });
  it('Belgische notatie van getallen', () => {
    expect(n('1.000 + 250')).toBe('1000 plus 250');
    expect(n('2,5 kg')).toBe('2 komma 5 kilogram');
    expect(n('1.250.000')).toBe('1250000');
    expect(n('Oefening 1.2')).toBe('Oefening 1.2');
  });
  it('afkortingen', () => {
    expect(n('bv. 5 appels, zie blz. 12')).toBe('bijvoorbeeld 5 appels, zie bladzijde 12');
  });
  it('gewone zinnen blijven gewoon', () => {
    const s = 'De kat slaapt op de mat. Waar is de hond?';
    expect(n(s)).toBe(s);
    expect(n('Splits 8 in 5 en …?')).toBe('Splits 8 in 5 en …?');
    expect(n('Hoe gaat het? Goed!')).toBe('Hoe gaat het? Goed!');
    expect(n('Tel per 10: 34, 44, …')).toBe('Tel per 10: 34, 44, …');
    expect(n('Opdracht 3: lees de tekst.')).toBe('Opdracht 3: lees de tekst.');
    expect(n('12:3 =')).toBe('12 gedeeld door 3 is');
  });
  it('Arabische tekst blijft volledig ongemoeid', () => {
    const ar = 'بِسْمِ 3 + 4 = 7';
    expect(n(ar)).toBe(ar);
    expect(n('مَدْرَسَة')).toBe('مَدْرَسَة');
  });
});
