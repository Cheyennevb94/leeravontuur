# Gebruikte agents

## 8 december 2026 (7.0, fase 0–1–4)
Geen subagents gebruikt. Het werk raakte een klein aantal bestanden die van elkaar afhangen (kalender, kaart, startscherm, toetsvoorbereiding); één ontwikkelaar voorkomt conflicterende wijzigingen. Een onafhankelijke review (`code-review`-skill of `feature-dev:code-reviewer`-agent) staat gepland voor fase 2 (accounts en synchronisatie), waar het risico het grootst is.

## 8 december 2026 (7.0, fase 3, 6 en 9)
Drie `general-purpose`-agents tegelijk, elk met eigen bestanden (geen worktree: isolatie werd geweigerd):
- **Installatie** (skill leeravontuur-android): installatiecentrum, eigen QR-encoder, veilige updates, iOS/Windows-documentatie.
- **Stem en huiswerkcoach** (skills leeravontuur-voice-ai, leeravontuur-huiswerkcoach): uitspraaknormalisatie, stemkeuze, Stemstudio, stapsgewijze coach. Week bewust af: online stemmen niet automatisch (privacy).
- **Godsdiensten en Frans** (skills leeravontuur-arabisch, -inhoud, -pedagogiek): 7 levensbeschouwelijke vakken, 43 kaartjes, 134 Franse woorden.
De hoofdontwikkelaar deed de integratie (routes, ouderinstellingen, migratie v4, sync zonder levensbeschouwelijk vak) en de volledige tests.

## 8 december 2026 (7.0, fase 7 en 8)
Twee `general-purpose`-agents tegelijk op gescheiden bestanden:
- **Leerjaar 1–6** (skills leeravontuur-inhoud, -pedagogiek): nieuwe generatoren, hashtest die bewijst dat 2de/3de leerjaar ongewijzigd zijn, CURRICULUM_SOURCES.md.
- **Rapportanalyse** (skills leeravontuur-huiswerkcoach, -ai-security, dataviz): parser, analyse, nakijkscherm. Opslag in store `meta` (niet gesynchroniseerd).
Integratie (tab Rapporten), REPORT_ANALYSIS.md en e2e-tests door de hoofdontwikkelaar.

## 8 december 2026 (7.0, fase 11a)
- **feature-dev:code-reviewer**: onafhankelijke review van synchronisatie, ouderaccount, updates, rapportscanner, levensbeschouwing en kalender. 4 hoge en 9 middelgrote bevindingen, allemaal opgelost (zie CLOUD_SYNC.md › Na de code-review), behalve: Arabisch-voortgang gaat mee in de sync (nu duidelijk vermeld; beleidskeuze van de ouder).
