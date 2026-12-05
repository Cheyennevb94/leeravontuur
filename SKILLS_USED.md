# Skills, plugins, MCP-servers en agents – 3.1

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
