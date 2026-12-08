# Gebruikte agents

## 8 december 2026 (7.0, fase 0–1–4)
Geen subagents gebruikt. Het werk raakte een klein aantal bestanden die van elkaar afhangen (kalender, kaart, startscherm, toetsvoorbereiding); één ontwikkelaar voorkomt conflicterende wijzigingen. Een onafhankelijke review (`code-review`-skill of `feature-dev:code-reviewer`-agent) staat gepland voor fase 2 (accounts en synchronisatie), waar het risico het grootst is.

## 8 december 2026 (7.0, fase 3, 6 en 9)
Drie `general-purpose`-agents tegelijk, elk met eigen bestanden (geen worktree: isolatie werd geweigerd):
- **Installatie** (skill leeravontuur-android): installatiecentrum, eigen QR-encoder, veilige updates, iOS/Windows-documentatie.
- **Stem en huiswerkcoach** (skills leeravontuur-voice-ai, leeravontuur-huiswerkcoach): uitspraaknormalisatie, stemkeuze, Stemstudio, stapsgewijze coach. Week bewust af: online stemmen niet automatisch (privacy).
- **Godsdiensten en Frans** (skills leeravontuur-arabisch, -inhoud, -pedagogiek): 7 levensbeschouwelijke vakken, 43 kaartjes, 134 Franse woorden.
De hoofdontwikkelaar deed de integratie (routes, ouderinstellingen, migratie v4, sync zonder levensbeschouwelijk vak) en de volledige tests.
