# Skills, plugins, MCP-servers en agents – 4.1

Bouwsessie 7 december 2026 (vervolg).

## Inventaris in deze sessie
- Skills: claude-api, frontend-design, dataviz, pdf/docx/xlsx/pptx, docs, code-review, security-review, simplify, run, skill-creator, deep-research, en de projectskills hieronder.
- MCP: Supabase, Vercel, memory, hearthbot (thread), Claude Docs, claude-artifacts, Figma, Canva, claude-in-chrome, remote-devices.
- Agents: claude, Explore, Plan, general-purpose, feature-dev (architect/explorer/reviewer).

## Echt gebruikt in 4.1
| Wat | Soort | Waarvoor |
|---|---|---|
| `claude-api` | skill | Model-id's en prijzen (Haiku 5.5 $0,10/$0,50; Opus 5.5 $4/$20 per miljoen tokens), effort, gestructureerde JSON-uitvoer, foutcodes |
| WebSearch / WebFetch | ingebouwd | Leeftijdsvoorwaarden en prijzen van aanbieders, Whisper/spraakopties, PWA-installatie |
| Supabase (MCP) | MCP | Bestaand project nakijken (geen tweede gemaakt), migraties toepassen |
| Vercel (MCP) | MCP | Team nakijken |
| memory, hearthbot | MCP | Projectgeheugen en communicatie |
| `leeravontuur-qa`, `-ai-security`, `-voice-ai`, `-dictee`, `-handschrift`, `-arabisch`, `-pedagogiek`, `-huiswerkcoach` | projectskills | Regels gevolgd bij elke wijziging |

## Nieuw of bijgewerkt in 4.1
- Nieuw: `leeravontuur-handschrift`, `leeravontuur-android`, `leeravontuur-deployment`.
- Hernoemd en uitgebreid: `leeravontuur-voice-ai` (was -spraak), `leeravontuur-ai-security` (was -ai-veiligheid).
- Bijgewerkt: `leeravontuur-arabisch`, `leeravontuur-pedagogiek`, `leeravontuur-qa`.

## Niet gebruikt
Figma/Canva (eigen SVG), claude-in-chrome en de pc van de gebruiker (tests in de cloud; hardware via het Testcentrum op de tablet), subagents (niet gevraagd), Claude Docs (documentatie hoort bij de code).

## Geen externe installaties
Geen Android SDK, Firefox of WebKit gedownload. Geen betaalde diensten geactiveerd.

---

## 4.0 (archief)

Bouwsessie 7 december 2026.

## Echt gebruikt
| Wat | Soort | Waarvoor |
|---|---|---|
| `claude-api` | skill | Juiste SDK-aanroep, model-id's en prijzen (Opus 5.5 / Haiku 5.5), gestructureerde uitvoer, prompt caching voor de Edge Function |
| WebSearch / WebFetch | ingebouwd | Voorwaarden en prijzen van Anthropic, OpenAI, Gemini; Tesseract.js; Web Speech API; AVG-leeftijd België |
| Supabase (MCP) | MCP | Organisatie en plan nakijken (gratis), project "leeravontuur" aanmaken na toestemming, migratie |
| Vercel (MCP) | MCP | Team nakijken; nog niets aangemaakt |
| memory, hearthbot | MCP | Projectgeheugen, voortgang en vragen aan de ouder |
| `leeravontuur-qa`, `-security`, `-design`, `-pedagogiek`, `-arabisch` | projectskills | Testvolgorde, veiligheidschecklist, ontwerp en didactiek |

## Nieuw gemaakt in 4.0
`leeravontuur-huiswerkcoach`, `leeravontuur-dictee`, `leeravontuur-spraak` (in 4.1 hernoemd naar `leeravontuur-voice-ai`), `leeravontuur-ai-veiligheid` (in 4.1 hernoemd naar `leeravontuur-ai-security`) in `.claude/skills/`.

## Niet gebruikt
Figma/Canva (eigen SVG volstaat), claude-in-chrome en de pc van de gebruiker (tests in de cloud; toesteltest volgt op de tablet), subagents (niet gevraagd).


## 3.1 (archief)

Inventaris zoals beschikbaar in de bouwsessie van 5 december 2026. Niets verzonnen: alleen wat in de sessie echt te zien was.

## Echt gebruikt
| Wat | Soort | Waarvoor |
|---|---|---|
| `frontend-design:frontend-design` | plugin-skill | Visuele richting voor startscherm, avonturenkaart, Lumi, avatars, kledingkast, stickerbord; screenshots bekijken en bijsturen |
| `dataviz` | skill | Grafieken in het ouderdashboard: vorm kiezen, mark-specs (dunne balken, 2px tussenruimte, legende, tabelweergave), kleurenpalet gevalideerd met `scripts/validate_palette.js` (4 kleuren: alle harde checks geslaagd; contrastwaarschuwing → legende + tabelweergave) |
| `anthropic-skills:pdf` | skill | Aanpak werkboeken; controle met `pypdf` (pagina's tellen) en `pdftoppm` (pagina's als beeld bekijken). PDF zelf gemaakt met Chrome omdat die Arabisch correct vormt |
| `feature-dev:code-reviewer` | agent | Onafhankelijke codereview van 3.1 (15 bevindingen, allemaal verwerkt of genoteerd in AUDIT.md) |
| `leeravontuur-qa` | projectskill | Testvolgorde en screenshotcontrole |
| `leeravontuur-inhoud` | projectskill | Regels voor nieuwe vraagstukken en leesteksten |
| WebSearch / WebFetch | ingebouwd | Stand van de Vlaamse minimumdoelen (vlaanderen.be) |
| memory, hearthbot | MCP | Projectgeheugen en communicatie in de projectthread (geen kindgegevens) |

## Nieuw gemaakt in 3.1 (projectskills in `.claude/skills/`)
leeravontuur-design, leeravontuur-pedagogiek, leeravontuur-arabisch, leeravontuur-gamification, leeravontuur-security, leeravontuur-pdf. Hun regels zijn tijdens de bouw gevolgd; ze zijn bedoeld voor volgende sessies.

## Beschikbaar maar niet gebruikt (en waarom)
| Wat | Waarom niet |
|---|---|
| `security-review`, `code-review` (skills) | De `feature-dev:code-reviewer`-agent plus een handmatige checklist (leeravontuur-security) dekten dit |
| `simplify`, `feature-dev:feature-dev`, `feature-dev:code-architect`, `feature-dev:code-explorer`, Explore, Plan | Niet nodig; de code was al bekend |
| Figma, Canva (MCP) | Illustraties zijn eigen SVG in de code, zodat ze offline werken en geen externe diensten nodig zijn |
| Supabase (MCP) | Bewust niet: alle gegevens blijven lokaal (privacy) |
| Claude Docs, claude-artifacts | Documentatie hoort bij de code (Markdown in de ZIP) |
| claude-in-chrome, remote-devices (incl. Playwright-plugin op de pc van de gebruiker) | Tests liepen in de cloud met Chrome; de pc van de gebruiker is niet nodig gebleken |
| `anthropic-skills:docx/xlsx/pptx`, `ai-influencer-studio`, `claude-api`, overige | Niet van toepassing |

## Geen externe installaties
Er is niets extra geïnstalleerd buiten de npm-pakketten van het project. Firefox en WebKit voor Playwright zijn **niet** gedownload: daarvoor wordt eerst toestemming gevraagd.

## 7.0 (8 december 2026, fase 0–1–4)
| Skill / tool | Soort | Waarvoor |
|---|---|---|
| `leeravontuur-design` | projectskill | Regels voor de nieuwe kaart: knoppen ≥ 44–48 px, kleur nooit alleen, hoog contrast, screenshots echt bekeken |
| `leeravontuur-qa` | projectskill | Volgorde tsc → vitest → build → Playwright; enkel falende test opnieuw |
| `leeravontuur-inhoud` | projectskill | Toetsoefeningen: antwoorden berekend, geen nieuwe losse vragen zonder validatie |
| WebSearch / WebFetch | ingebouwd | Officiële Vlaamse schoolvakanties 2026–2027 en 2027–2028 (vlaanderen.be) |
| Playwright (Chromium) | testtool | Vaste klok 8/12/2026, overlapcontrole op 14 breedtes, screenshots `screenshots/7.0/` |
| memory, hearthbot | MCP | Projectgeheugen en communicatie |

Nieuwe projectskills uit de lijst van de spec zijn nog niet aangemaakt: ze komen per fase, enkel waar ze meerwaarde hebben (zie IMPLEMENTATION_STATUS.md).
