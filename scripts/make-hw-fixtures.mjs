// Maakt realistische testfoto's van huiswerkbladen (tests/ocr/hw/*.png):
// papier met schaduw, lichte draaiing, ruis, "handgeschreven" antwoorden in
// blauwe inkt met wiebelende letters. Eigen, verzonnen inhoud.
// Gebruik: node scripts/make-hw-fixtures.mjs   (CHROME_PATH optioneel)
import { chromium } from 'playwright';

const hand = (s, seed = 1) => [...s].map((c, i) => {
  const r = Math.sin(seed * 97 + i * 13.7);
  return `<span style="display:inline-block;transform:rotate(${(r * 7).toFixed(1)}deg) translateY(${(r * 3).toFixed(1)}px);font-size:${30 + Math.round(r * 4)}px">${c === ' ' ? '&nbsp;' : c}</span>`;
}).join('');
const H = (s, seed) => `<span class="hand">${hand(s, seed)}</span>`;
const clock = (h, m) => {
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
  const nums = Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * 30 - 90) * Math.PI / 180; return `<text x="${50 + 38 * Math.cos(a)}" y="${54 + 38 * Math.sin(a)}" font-size="10" text-anchor="middle">${i + 1}</text>`; }).join('');
  return `<svg width="120" height="120" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#fff" stroke="#222" stroke-width="3"/>${nums}<line x1="50" y1="50" x2="${50 + 22 * Math.sin(ha * Math.PI / 180)}" y2="${50 - 22 * Math.cos(ha * Math.PI / 180)}" stroke="#222" stroke-width="5" stroke-linecap="round"/><line x1="50" y1="50" x2="${50 + 34 * Math.sin(ma * Math.PI / 180)}" y2="${50 - 34 * Math.cos(ma * Math.PI / 180)}" stroke="#222" stroke-width="3" stroke-linecap="round"/></svg>`;
};

const SHEETS = {
  optellen: `<h2>Rekenen – week 12</h2><p>Naam: ____________ Datum: ________</p><p><b>1. Reken uit. Schrijf de tussenstappen.</b></p><p>245 + 132 = ______</p><p>318 + 254 = ______</p><p>476 + 198 = ______</p>`,
  aftrekken: `<h2>Rekenen</h2><p><b>Trek af. Gebruik de brug als het nodig is.</b></p><p>683 − 251 = ______</p><p>502 − 178 = ______</p><p>90 − 37 = ______</p>`,
  tafels: `<h2>Tafels van 6 en 7</h2><p><b>Reken uit.</b></p><table><tr><td>7 × 8 = ____</td><td>6 × 4 = ____</td></tr><tr><td>7 × 9 = ____</td><td>6 × 6 = ____</td></tr></table>`,
  deelsommen: `<h2>Deeltafels</h2><p><b>Vul aan.</b></p><table><tr><td>63 : 9 = ____</td><td>48 : 6 = ____</td></tr><tr><td>36 : 4 = ____</td><td>56 : 7 = ____</td></tr></table>`,
  breuken: `<h2>Breuken</h2><p><b>Reken uit.</b></p><p>1/4 van 12 = ____</p><p>1/2 van 18 = ____</p><p>3/4 van 20 = ____</p>`,
  klok: `<h2>Kloklezen</h2><p><b>Hoe laat is het? Schrijf het op.</b></p><div>${clock(3, 0)}${clock(7, 30)}${clock(9, 15)}</div><p>__________ &nbsp; __________ &nbsp; __________</p>`,
  geld: `<h2>Rekenen met geld</h2><p><b>Hoeveel betaal je samen? Hoeveel krijg je terug?</b></p><p>€ 2,50 + € 1,20 = ______</p><p>€ 5,00 − € 3,75 = ______</p>`,
  meetkunde: `<h2>Meetkunde</h2><p><b>1. Welke figuur is een vierhoek? Omcirkel.</b></p><svg width="420" height="90"><polygon points="10,80 50,10 90,80" fill="none" stroke="#222" stroke-width="3"/><rect x="130" y="15" width="70" height="65" fill="none" stroke="#222" stroke-width="3"/><circle cx="280" cy="48" r="35" fill="none" stroke="#222" stroke-width="3"/></svg><p><b>2. Een rechthoek is 6 cm lang en 4 cm breed. Bereken de omtrek.</b></p>`,
  vraagstuk: `<h2>Vraagstukken</h2><p><b>Lees goed en reken.</b></p><p>Jan heeft 24 knikkers. Hij geeft er 9 weg aan zijn zus. Hoeveel knikkers heeft hij nog?</p><p>Bewerking: ________________</p><p>Antwoord: Jan heeft nog ____ knikkers.</p>`,
  spelling: `<h2>Spelling: ei of ij?</h2><p><b>Vul aan met ei of ij.</b></p><p>de tr__n &nbsp;&nbsp; h__ is ziek &nbsp;&nbsp; het __s is koud</p><p>de b__ vliegt &nbsp;&nbsp; een kl__ne muis &nbsp;&nbsp; de w__de</p>`,
  dictee: `<h2>Dictee week 14</h2><p>${H('1. de boom', 3)}</p><p>${H('2. twee bomen', 5)}</p><p>${H('3. een vogel', 7)}</p><p>${H('4. de bakker', 9)}</p><p>${H('5. de zon schijnt', 11)}</p>`,
  lezen: `<h2>Begrijpend lezen</h2><p><b>Lees de tekst.</b></p><p style="max-width:820px">Op woensdag gaat Mila met haar opa naar het bos. Ze zoeken paddenstoelen en kastanjes. Opa vertelt dat je paddenstoelen nooit mag opeten, want sommige zijn giftig. Mila vindt een grote kastanje en stopt hem in haar zak. Thuis maken ze samen een mannetje van kastanjes.</p><p>1. Met wie gaat Mila naar het bos?</p><p>2. Waarom mag je paddenstoelen niet opeten?</p><p>3. Wat maken ze thuis?</p>`,
  handgeschreven: `<h2>Rekenen</h2><p><b>Reken uit.</b></p><p>34 + 25 = ${H('59', 2)}</p><p>13 − 5 = ${H('9', 4)}</p><p>9 × 8 = ${H('72', 6)}</p><p>40 + 20 = ${H('60', 8)}</p>`,
  gemengd: `<h2>Werkblad week 15</h2><p><b>1. Reken uit.</b></p><p>356 + 127 = ____ &nbsp;&nbsp;&nbsp; 8 × 7 = ____</p><p><b>2. Spelling: d of t? Maak het woord langer.</b></p><p>de hon__ blaft &nbsp;&nbsp; het paar__ loopt</p><p><b>3. WO: Welk dier is een zoogdier? Een koe, een kip of een vis?</b></p>`,
  onleesbaar: `<h2>Rekenen</h2><p>245 + 132 = ____</p><p>Jan heeft 24 knikkers.</p>`
};

const css = `body{margin:0;background:#6b5d4f;width:1100px;height:1000px;display:grid;place-items:center;overflow:hidden}
.paper{width:900px;min-height:760px;padding:40px 50px;background:linear-gradient(115deg,#fbf8ef 0%,#efe9dc 60%,#ddd5c3 100%);box-shadow:0 20px 40px rgba(0,0,0,.45);font-family:'DejaVu Sans';color:#222;transform:rotate(-1.6deg) skewX(.8deg)}
h2{font-size:30px;margin:0 0 14px} p,td{font-size:25px;margin:12px 0} td{padding:6px 50px 6px 0}
.hand{font-family:'DejaVu Serif';font-style:italic;color:#1d3c99;letter-spacing:2px}
.noise{position:fixed;inset:0;opacity:.10;background-image:radial-gradient(#000 1px,transparent 1px);background-size:3px 3px;pointer-events:none}`;

const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1100, height: 1000 } });
for (const [k, v] of Object.entries(SHEETS)) {
  const blur = k === 'onleesbaar' ? 'filter:blur(7px) brightness(.55) contrast(.6);' : 'filter:blur(.4px);';
  await p.setContent(`<style>${css}</style><div class="paper" style="${blur}">${v}</div><div class="noise"></div>`);
  await p.screenshot({ path: `tests/ocr/hw/${k}.png` });
}
await b.close();
console.log('ok', Object.keys(SHEETS).length);
