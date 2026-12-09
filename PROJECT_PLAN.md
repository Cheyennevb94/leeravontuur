# Projectplan – Mijn Leeravontuur 4.1

## Doel
Een rustige, positieve en veilige leerapp voor kinderen van 7–9 jaar (2de en 3de leerjaar, Vlaanderen), met een volledig jaarprogramma, spelletjes, beloningen zonder druk, een ouderomgeving en een apart Arabisch-traject. Alles werkt lokaal en offline.

## Architectuur
| Laag | Keuze | Waarom |
|---|---|---|
| UI | React 19 + TypeScript + Vite 8 | modulair, snel, getypeerd |
| Stijl | Tailwind CSS 4 + CSS-variabelen per thema | 9 werelden zonder dubbele componenten |
| Iconen | lucide-react | consistente, toegankelijke lijniconen |
| Lettertype | Atkinson Hyperlegible (leesbaarheid), Noto Naskh Arabic (RTL) | lokaal gebundeld, werkt offline |
| Opslag | IndexedDB (`idb`), versie-upgrades + recordmigraties | grote hoeveelheden resultaten, transacties |
| Offline | vite-plugin-pwa (Workbox, precache) | volledig offline na eerste bezoek |
| Tests | Vitest (+ fake-indexeddb), Playwright (+ axe-core) | logica, inhoud, flows, toegankelijkheid, screenshots |

Navigatie gebeurt via een eenvoudige route-state in `AppContext` (geen router nodig; geen URL's met kindgegevens).

## Fasen en status (zie PROGRESS.md voor details)
1. Audit bestaande code – geen eerdere code gevonden (bevestigd door gebruiker).
2. Skills en architectuur – klaar.
3. Profielen en themasysteem – klaar.
4. Curriculum en lesinhoud – klaar als eerste versie, inhoudelijke controle door leerkracht nog nodig.
5. Educatieve spelletjes – 14 spellen.
6. Gamification en beloningen – klaar.
7. Ouderdashboard – klaar.
8. Arabisch en Koran – structuur en letter-/klinkerlessen klaar; Koranteksten bewust niet opgenomen.
9. PDF-werkboeken – via afdrukvenster (A4), 8 werkboeken + losse weekbladen.
10. PWA en offline – klaar en getest.
11. Kwaliteitscontrole – unit, e2e, axe, 3 schermformaten, onafhankelijke codereview verwerkt.

## Volgende stappen (voorstel)
- Inhoudelijke review door een Vlaamse leerkracht (lagere school) en een bevoegde Arabisch-/Koranleerkracht.
- Koppeling van leerdoelen aan specifieke minimumdoelcodes (onderwijsdoelen.be) en het gebruikte leerplan van de school.
- Meer handgeschreven leesteksten en WO-feiten om herhaling te verminderen.
- Eigen illustraties (nu emoji) en audio-opnames i.p.v. spraaksynthese.
- Optioneel: versleutelde back-up met wachtwoord.


## 4.1 – fasen
1. Inventaris skills/API/prijzen ✅ · 2. Supabase (tabellen, functies) 🟡 · 3. AI-beheer en kosten ✅ · 4. Scanner en Arabisch ✅ · 5. Pratende coach ✅ · 6. Dictee en handschrift ✅ · 7. Testcentrum en gsm ✅ · 8. PWA/Android ✅ · 9. QA en documentatie ✅ · 10. GitHub, Vercel, HTTPS ⬜


## Verbeterfase na audit (8 december 2026)
Volgorde: veiligheid en sync → avatar → 3D-werelden → UI → stem/coach/rapport → review → tests → docs. Zie `AUDIT_FASE_8DEC.md` en `VERSLAG_AUDIT_8DEC.md`. Volgende stap: fysieke test op Samsung-tablet en Android-gsm, daarna publicatie na goedkeuring.

## Inclusieve fase (9 december 2026)
Leesmodus en persoonlijke leerondersteuning (`src/support`), lees- en spellingatelier (`src/literacy`), rustige spelletjes (`src/games/inclusive`), leeranalyse (`src/domain/learningAnalysis.ts`), aangepaste werkboeken (`src/print/adapt.ts`), welkomstpagina en demo (`src/screens/welcome`, `src/demo`). Automatische updates zonder onderbreking (`src/pwa/update.ts`). Werkwijze vanaf 9/12: geteste, veilige verbeteringen gaan automatisch naar productie (zie DEPLOYMENT.md §5).
